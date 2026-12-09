import { Router } from "express"
import { z } from "zod"
import nodemailer from "nodemailer"
import { db } from "../../src/lib/db"
import { users } from "../../src/lib/schema"
import { eq } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import {
  getCredential,
  setCredential,
  deleteCredential,
  maskSecret,
  type Provider,
  type OpenAICredential,
  type SmtpCredential,
} from "../lib/credentials"
import { resolveAIConfig } from "../lib/ai"
import { resolveSmtp } from "../lib/mailer"

const router = Router()
router.use(requireAuth)

const PROVIDERS: Provider[] = ["openai", "smtp"]

const openaiSchema = z.object({
  apiKey: z.string().min(1, "API key is required"),
  baseUrl: z.string().url("Base URL must be a valid URL").optional().or(z.literal("")),
  model: z.string().max(100).optional().or(z.literal("")),
})

const smtpSchema = z.object({
  host: z.string().min(1, "SMTP host is required"),
  port: z.coerce.number().int().min(1).max(65535).default(587),
  secure: z.boolean().optional().default(false),
  user: z.string().min(1, "SMTP username is required"),
  pass: z.string().min(1, "SMTP password is required"),
  from: z.string().max(255).optional().or(z.literal("")),
})

function validProvider(p: string): p is Provider {
  return (PROVIDERS as string[]).includes(p)
}

/** Status of every provider — secrets are never returned, only hints. */
router.get("/", async (req, res) => {
  try {
    const userId = req.user!.userId
    const [openaiCred, smtpCred] = await Promise.all([
      getCredential<OpenAICredential>(userId, "openai"),
      getCredential<SmtpCredential>(userId, "smtp"),
    ])
    const ai = await resolveAIConfig(userId)
    const smtp = await resolveSmtp(userId)
    res.json([
      {
        provider: "openai",
        configured: !!openaiCred,
        source: ai.source,
        hint: openaiCred
          ? `${maskSecret(openaiCred.apiKey)}${openaiCred.model ? ` · ${openaiCred.model}` : ""}`
          : ai.source === "server"
            ? "Server default key"
            : "Free built-in provider",
      },
      {
        provider: "smtp",
        configured: !!smtpCred,
        source: smtp ? smtp.source : "none",
        hint: smtpCred
          ? `${smtpCred.user}@${smtpCred.host}`
          : smtp
            ? "Server default SMTP"
            : "Not configured",
      },
    ])
  } catch (err) {
    console.error("List credentials error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.put("/:provider", async (req, res) => {
  try {
    const provider = req.params.provider
    if (!validProvider(provider)) {
      return res.status(400).json({ error: "Unknown provider. Use 'openai' or 'smtp'." })
    }
    const userId = req.user!.userId
    if (provider === "openai") {
      const body = openaiSchema.parse(req.body)
      const key = body.apiKey.trim()
      if (key.length < 5) return res.status(400).json({ error: "That API key looks too short" })
      await setCredential(userId, provider, {
        apiKey: key,
        baseUrl: (body.baseUrl || "").trim() || undefined,
        model: (body.model || "").trim() || undefined,
      } satisfies OpenAICredential)
    } else {
      const body = smtpSchema.parse(req.body)
      await setCredential(userId, provider, {
        host: body.host.trim(),
        port: body.port,
        secure: body.secure ?? body.port === 465,
        user: body.user.trim(),
        pass: body.pass,
        from: (body.from || "").trim() || body.user.trim(),
      } satisfies SmtpCredential)
    }
    res.json({ provider, configured: true })
  } catch (err) {
    if (err instanceof z.ZodError) {
      const first = err.errors[0]
      return res.status(400).json({ error: first ? `${first.path.join(".") || "input"}: ${first.message}` : "Invalid input" })
    }
    console.error("Save credential error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:provider", async (req, res) => {
  try {
    const provider = req.params.provider
    if (!validProvider(provider)) {
      return res.status(400).json({ error: "Unknown provider. Use 'openai' or 'smtp'." })
    }
    await deleteCredential(req.user!.userId, provider)
    res.json({ provider, configured: false })
  } catch (err) {
    console.error("Delete credential error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

/** Live-test a provider with the effective (user -> server) configuration. */
router.post("/:provider/test", async (req, res) => {
  try {
    const provider = req.params.provider
    if (!validProvider(provider)) {
      return res.status(400).json({ error: "Unknown provider. Use 'openai' or 'smtp'." })
    }
    const userId = req.user!.userId

    if (provider === "openai") {
      const cfg = await resolveAIConfig(userId)
      if (cfg.source === "free") {
        return res.status(400).json({ error: "No API key to test — save your key first" })
      }
      const resp = await fetch(`${cfg.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.apiKey}` },
        body: JSON.stringify({ model: cfg.model, messages: [{ role: "user", content: "Reply with: ok" }], max_tokens: 5 }),
      })
      if (!resp.ok) {
        const body = await resp.json().catch(() => ({}))
        const msg = (body as { error?: { message?: string } })?.error?.message || resp.statusText
        return res.status(400).json({ error: `Key rejected (${resp.status}): ${msg}` })
      }
      return res.json({ ok: true, via: cfg.source, model: cfg.model })
    }

    const smtp = await resolveSmtp(userId)
    if (!smtp) {
      return res.status(400).json({ error: "No SMTP settings to test — save them first" })
    }
    const [me] = await db.select().from(users).where(eq(users.id, userId))
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
    })
    await transporter.verify()
    await transporter.sendMail({
      from: smtp.from,
      to: me?.email ?? smtp.user,
      subject: "Devnexa — email connection works",
      text: "This test email confirms your SMTP settings in Devnexa are correct. Team invitations will be delivered from this address.",
    })
    return res.json({ ok: true, via: smtp.source, to: me?.email ?? smtp.user })
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error("Test credential error:", message)
    return res.status(400).json({ error: `Connection failed: ${message}` })
  }
})

export { router as credentialsRouter }
