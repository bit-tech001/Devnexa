import nodemailer from "nodemailer"

/**
 * Real-time invitation email delivery over SMTP.
 *
 * Configure in .env:
 *   SMTP_HOST, SMTP_PORT (default 587), SMTP_SECURE ("true" for 465),
 *   SMTP_USER, SMTP_PASS, SMTP_FROM ("Devnexa <no-reply@example.com>")
 *
 * Works with Gmail (app password), Outlook, SendGrid, Mailgun, etc.
 * If SMTP is not configured, the invite link is logged to the server
 * console and returned as `devLink` (never in production responses).
 */

function cleanEnv(value: string | undefined): string {
  const v = (value || "").trim()
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).trim()
  }
  return v
}

export function isSmtpConfigured(): boolean {
  return !!cleanEnv(process.env.SMTP_HOST) && !!cleanEnv(process.env.SMTP_USER)
}

export interface ResolvedSmtp {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
  source: "user" | "server"
}

/**
 * Resolution order: the user's own SMTP settings (Settings -> API Keys)
 * first, then the server .env. Returns null when neither is configured —
 * callers fall back to the dev-link flow instead of breaking.
 */
export async function resolveSmtp(userId?: string): Promise<ResolvedSmtp | null> {
  if (userId) {
    try {
      const { getCredential } = await import("./credentials")
      const cred = await getCredential<{
        host?: string
        port?: number
        secure?: boolean
        user?: string
        pass?: string
        from?: string
      }>(userId, "smtp")
      const host = (cred?.host || "").trim()
      const user = (cred?.user || "").trim()
      const pass = (cred?.pass || "").trim()
      if (host && user && pass) {
        const portRaw = Number(cred?.port)
        const port = portRaw > 0 ? portRaw : 587
        return {
          host,
          port,
          secure: cred?.secure === true || port === 465,
          user,
          pass,
          from: (cred?.from || "").trim() || user,
          source: "user",
        }
      }
    } catch {
      // fall through to server defaults
    }
  }
  if (isSmtpConfigured()) {
    const port = Number(cleanEnv(process.env.SMTP_PORT) || "587")
    return {
      host: cleanEnv(process.env.SMTP_HOST),
      port,
      secure: cleanEnv(process.env.SMTP_SECURE).toLowerCase() === "true" || port === 465,
      user: cleanEnv(process.env.SMTP_USER),
      pass: cleanEnv(process.env.SMTP_PASS),
      from: cleanEnv(process.env.SMTP_FROM) || cleanEnv(process.env.SMTP_USER),
      source: "server",
    }
  }
  return null
}

function transporterFor(cfg: ResolvedSmtp) {
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: { user: cfg.user, pass: cfg.pass },
  })
}

export interface InviteEmail {
  to: string
  inviterName: string
  role: string
  acceptUrl: string
  expiresInDays: number
}

export async function sendInviteEmail(email: InviteEmail, userId?: string): Promise<{ sent: boolean; devLink?: string; error?: string; via?: "user" | "server" }> {
  const subject = `${email.inviterName} invited you to join their team on Devnexa`
  const text =
    `Hi,\n\n${email.inviterName} invited you to join their team on Devnexa as ${email.role}.\n\n` +
    `Accept the invitation (expires in ${email.expiresInDays} days):\n${email.acceptUrl}\n\n` +
    `After signing in with this email address, you'll get access to the team's repositories and data.\n\n` +
    `If you weren't expecting this, you can safely ignore it.`
  const html =
    `<p>Hi,</p>` +
    `<p><strong>${escapeHtml(email.inviterName)}</strong> invited you to join their team on Devnexa as <strong>${escapeHtml(email.role)}</strong>.</p>` +
    `<p><a href="${email.acceptUrl}" style="display:inline-block;padding:10px 20px;background:#2563eb;color:#fff;text-decoration:none;border-radius:6px;">Accept invitation</a></p>` +
    `<p style="color:#666;font-size:12px;">Or paste this link: ${email.acceptUrl}<br/>Expires in ${email.expiresInDays} days. Sign in with <strong>${escapeHtml(email.to)}</strong> to get access to the team's repositories and data.</p>`

  const cfg = await resolveSmtp(userId)
  if (!cfg) {
    console.log(`[mailer] SMTP not configured — invite link for ${email.to}: ${email.acceptUrl}`)
    return { sent: false, devLink: email.acceptUrl }
  }

  try {
    await transporterFor(cfg).sendMail({
      from: cfg.from,
      to: email.to,
      subject,
      text,
      html,
    })
    return { sent: true, via: cfg.source }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err)
    console.error(`[mailer] Failed to send invite to ${email.to}:`, message)
    return { sent: false, error: message }
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!))
}
