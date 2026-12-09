import { Router } from "express"
import { z } from "zod"
import crypto from "crypto"
import { db } from "../../src/lib/db"
import { teamInvites, teamMembers, users } from "../../src/lib/schema"
import { eq, desc, and } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { sendInviteEmail } from "../lib/mailer"

const router = Router()

const INVITE_TTL_DAYS = 7

const inviteSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "member"]).optional(),
})

function frontendUrl(): string {
  const v = (process.env.NEXT_PUBLIC_APP_URL || "").trim() || "http://localhost:3000"
  return v.replace(/\/+$/, "")
}

/** Express 5 types params as string | string[] — normalize to a single value. */
function tokenOf(req: { params: { token?: string | string[] } }): string {
  const t = req.params.token
  return Array.isArray(t) ? t[0] ?? "" : t ?? ""
}

function isExpired(invite: { expiresAt: Date }): boolean {
  return new Date(invite.expiresAt).getTime() < Date.now()
}

function publicShape(inv: typeof teamInvites.$inferSelect, inviterName: string) {
  return {
    email: inv.email,
    name: inv.name,
    role: inv.role,
    status: inv.status,
    expired: inv.status === "pending" && isExpired(inv),
    inviterName,
  }
}

/** Send (or re-send) a real email invitation. */
router.post("/", requireAuth, async (req, res) => {
  try {
    const body = inviteSchema.parse(req.body)
    const email = body.email.trim().toLowerCase()
    const [me] = await db.select().from(users).where(eq(users.id, req.user!.userId))
    if (!me) return res.status(404).json({ error: "User not found" })
    if (email === me.email.trim().toLowerCase()) {
      return res.status(400).json({ error: "You can't invite yourself" })
    }

    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000)
    let invite: typeof teamInvites.$inferSelect | undefined

    const [pending] = await db
      .select()
      .from(teamInvites)
      .where(
        and(
          eq(teamInvites.inviterUserId, me.id),
          eq(teamInvites.email, email),
          eq(teamInvites.status, "pending")
        )
      )
    if (pending && !isExpired(pending)) {
      // Already invited and still valid — re-send the same link.
      invite = pending
    } else {
      if (pending) {
        await db.update(teamInvites).set({ status: "expired" }).where(eq(teamInvites.id, pending.id))
      }
      const [created] = await db
        .insert(teamInvites)
        .values({
          inviterUserId: me.id,
          email,
          name: body.name.trim(),
          role: body.role ?? "member",
          token: crypto.randomBytes(32).toString("hex"),
          status: "pending",
          expiresAt,
        })
        .returning()
      invite = created
    }

    // Keep the team roster in sync (invited state until accepted).
    const existingMembers = await db.select().from(teamMembers).where(eq(teamMembers.userId, me.id))
    if (!existingMembers.some((m) => m.email.trim().toLowerCase() === email)) {
      await db.insert(teamMembers).values({
        userId: me.id,
        name: invite.name,
        email,
        role: invite.role,
        status: "invited",
      })
    }

    const acceptUrl = `${frontendUrl()}/accept-invite?token=${invite.token}`
    const mail = await sendInviteEmail({
      to: email,
      inviterName: me.name,
      role: invite.role,
      acceptUrl,
      expiresInDays: INVITE_TTL_DAYS,
    }, me.id)

    res.status(201).json({
      invite: { ...publicShape(invite, me.name), id: invite.id },
      emailSent: mail.sent,
      emailVia: mail.via,
      ...(mail.sent ? {} : { devLink: process.env.NODE_ENV === "production" ? undefined : mail.devLink, mailError: mail.error }),
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      const first = err.errors[0]
      return res.status(400).json({ error: first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input" })
    }
    console.error("Create invite error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

/** Invites I sent (pending + history). */
router.get("/pending", requireAuth, async (req, res) => {
  try {
    const invites = await db
      .select()
      .from(teamInvites)
      .where(eq(teamInvites.inviterUserId, req.user!.userId))
      .orderBy(desc(teamInvites.createdAt))
    const [me] = await db.select().from(users).where(eq(users.id, req.user!.userId))
    res.json(
      invites.map((inv) => ({ ...publicShape(inv, me?.name ?? "A teammate"), id: inv.id, token: inv.token, createdAt: inv.createdAt }))
    )
  } catch (err) {
    console.error("List invites error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

/** Public invite preview for the accept page (minimal fields only). */
router.get("/:token", async (req, res) => {
  try {
    const [invite] = await db.select().from(teamInvites).where(eq(teamInvites.token, tokenOf(req)))
    if (!invite) return res.status(404).json({ error: "Invitation not found" })
    const [inviter] = await db.select().from(users).where(eq(users.id, invite.inviterUserId))
    res.json(publicShape(invite, inviter?.name ?? "A teammate"))
  } catch (err) {
    console.error("Get invite error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

/** Accept an invitation — must be signed in with the invited email. */
router.post("/:token/accept", requireAuth, async (req, res) => {
  try {
    const [invite] = await db.select().from(teamInvites).where(eq(teamInvites.token, tokenOf(req)))
    if (!invite) return res.status(404).json({ error: "Invitation not found" })
    if (invite.status === "accepted") {
      return res.status(409).json({ error: "Invitation already accepted" })
    }
    if (invite.status !== "pending") {
      return res.status(410).json({ error: "Invitation is no longer valid" })
    }
    if (isExpired(invite)) {
      await db.update(teamInvites).set({ status: "expired" }).where(eq(teamInvites.id, invite.id))
      return res.status(410).json({ error: "Invitation expired — ask the inviter to resend it" })
    }

    const [me] = await db.select().from(users).where(eq(users.id, req.user!.userId))
    if (!me) return res.status(404).json({ error: "User not found" })
    if (me.email.trim().toLowerCase() !== invite.email.trim().toLowerCase()) {
      return res.status(403).json({
        error: `This invitation was sent to ${invite.email} — please sign in with that email address`,
      })
    }

    await db
      .update(teamInvites)
      .set({ status: "accepted", acceptedUserId: me.id, acceptedAt: new Date() })
      .where(eq(teamInvites.id, invite.id))

    // Activate the roster row so the member shows as joined.
    const members = await db.select().from(teamMembers).where(eq(teamMembers.userId, invite.inviterUserId))
    const row = members.find((m) => m.email.trim().toLowerCase() === invite.email.trim().toLowerCase())
    if (row) {
      await db
        .update(teamMembers)
        .set({ status: "active", lastActiveAt: new Date(), name: me.name })
        .where(eq(teamMembers.id, row.id))
    } else {
      await db.insert(teamMembers).values({
        userId: invite.inviterUserId,
        name: me.name,
        email: invite.email,
        role: invite.role,
        status: "active",
        lastActiveAt: new Date(),
      })
    }

    const [inviter] = await db.select().from(users).where(eq(users.id, invite.inviterUserId))
    res.json({
      message: "Invitation accepted",
      role: invite.role,
      workspaceOwner: inviter ? { id: inviter.id, name: inviter.name } : null,
    })
  } catch (err) {
    console.error("Accept invite error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

/** Resend the email (inviter only). */
router.post("/:token/resend", requireAuth, async (req, res) => {
  try {
    const [invite] = await db.select().from(teamInvites).where(eq(teamInvites.token, tokenOf(req)))
    if (!invite || invite.inviterUserId !== req.user!.userId) {
      return res.status(404).json({ error: "Invitation not found" })
    }
    if (invite.status !== "pending") {
      return res.status(409).json({ error: `Cannot resend a ${invite.status} invitation` })
    }
    const [me] = await db.select().from(users).where(eq(users.id, req.user!.userId))
    const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000)
    await db.update(teamInvites).set({ expiresAt }).where(eq(teamInvites.id, invite.id))
    const mail = await sendInviteEmail({
      to: invite.email,
      inviterName: me?.name ?? "A teammate",
      role: invite.role,
      acceptUrl: `${frontendUrl()}/accept-invite?token=${invite.token}`,
      expiresInDays: INVITE_TTL_DAYS,
    }, req.user!.userId)
    res.json({ emailSent: mail.sent, ...(mail.sent ? {} : { devLink: process.env.NODE_ENV === "production" ? undefined : mail.devLink, mailError: mail.error }) })
  } catch (err) {
    console.error("Resend invite error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

/** Revoke an invitation (inviter only). */
router.delete("/:token", requireAuth, async (req, res) => {
  try {
    const [invite] = await db.select().from(teamInvites).where(eq(teamInvites.token, tokenOf(req)))
    if (!invite || invite.inviterUserId !== req.user!.userId) {
      return res.status(404).json({ error: "Invitation not found" })
    }
    if (invite.status !== "pending") {
      return res.status(409).json({ error: `Cannot revoke a ${invite.status} invitation` })
    }
    await db.update(teamInvites).set({ status: "revoked" }).where(eq(teamInvites.id, invite.id))
    res.json({ message: "Invitation revoked" })
  } catch (err) {
    console.error("Revoke invite error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as teamInvitesRouter }
