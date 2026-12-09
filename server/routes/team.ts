import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { teamMembers } from "../../src/lib/schema"
import { eq, desc } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"

const router = Router()
router.use(requireAuth)

const inviteSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "member"]).optional(),
})

router.get("/", async (req, res) => {
  try {
    const members = await db.select().from(teamMembers)
      .where(eq(teamMembers.userId, req.user!.userId))
      .orderBy(desc(teamMembers.invitedAt))
    res.json(members)
  } catch (err) {
    console.error("List team members error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = inviteSchema.parse(req.body)
    const email = body.email.trim().toLowerCase()

    // Dedup: one row per email per team (case-insensitive).
    const existing = await db.select().from(teamMembers)
      .where(eq(teamMembers.userId, req.user!.userId))
    if (existing.some((m) => m.email.trim().toLowerCase() === email)) {
      return res.status(409).json({ error: "This email has already been invited" })
    }

    const [member] = await db.insert(teamMembers).values({
      userId: req.user!.userId,
      name: body.name.trim(),
      email,
      role: body.role ?? "member",
    }).returning()
    res.status(201).json(member)
  } catch (err) {
    if (err instanceof z.ZodError) {
      const first = err.errors[0]
      const detail = first
        ? `${first.path.join(".") || "input"}: ${first.message}`
        : "Invalid input"
      return res.status(400).json({ error: detail, details: err.errors })
    }
    console.error("Invite team member error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.patch("/:id/role", async (req, res) => {
  try {
    const body = z.object({ role: z.enum(["admin", "member"]) }).parse(req.body)
    const [member] = await db.select().from(teamMembers).where(eq(teamMembers.id, req.params.id))
    if (!member || member.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Member not found" })
    }
    if (member.role === "owner") {
      return res.status(403).json({ error: "The team owner's role cannot be changed" })
    }
    const [updated] = await db.update(teamMembers)
      .set({ role: body.role })
      .where(eq(teamMembers.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Update role error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [member] = await db.select().from(teamMembers).where(eq(teamMembers.id, req.params.id))
    if (!member || member.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Member not found" })
    }
    if (member.role === "owner") {
      return res.status(403).json({ error: "The team owner cannot be removed" })
    }
    await db.delete(teamMembers).where(eq(teamMembers.id, req.params.id))
    res.json({ message: "Member removed" })
  } catch (err) {
    console.error("Remove member error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as teamRouter }
