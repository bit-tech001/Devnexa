import { Router } from "express"
import { z } from "zod"
import bcrypt from "bcryptjs"
import jwt from "jsonwebtoken"
import { db } from "../../src/lib/db"
import { users, sessions } from "../../src/lib/schema"
import { eq } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { saveGithubToken } from "../lib/oauth-tokens"

const router = Router()
const JWT_SECRET = process.env.JWT_SECRET || "codepilot-x-secret-key-change-in-production"

const signupSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(6),
})

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

router.post("/signup", async (req, res) => {
  try {
    const body = signupSchema.parse(req.body)
    const existing = await db.select().from(users).where(eq(users.email, body.email))
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered" })
    }

    const passwordHash = await bcrypt.hash(body.password, 12)
    const [user] = await db.insert(users).values({
      name: body.name,
      email: body.email,
      passwordHash,
    }).returning()

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" })
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await db.insert(sessions).values({ userId: user.id, token, expiresAt })

    res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar },
      token,
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Signup error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/login", async (req, res) => {
  try {
    const body = loginSchema.parse(req.body)
    const [user] = await db.select().from(users).where(eq(users.email, body.email))
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    const valid = await bcrypt.compare(body.password, user.passwordHash)
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password" })
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" })
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await db.insert(sessions).values({ userId: user.id, token, expiresAt })

    res.json({
      user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar },
      token,
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Login error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/me", requireAuth, async (req, res) => {
  try {
    const [user] = await db.select().from(users).where(eq(users.id, req.user!.userId))
    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }
    res.json({ id: user.id, name: user.name, email: user.email, avatar: user.avatar })
  } catch (err) {
    console.error("Get me error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/logout", requireAuth, async (req, res) => {
  try {
    const token = req.headers.authorization?.slice(7)
    if (token) {
      await db.delete(sessions).where(eq(sessions.token, token))
    }
    res.json({ message: "Logged out" })
  } catch (err) {
    console.error("Logout error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

// ---- GitHub OAuth (additive — existing email/password routes untouched) ----

// NOTE: read env lazily (inside handlers) so restarting the server after
// editing .env is enough, and so values with quotes/spaces still work.
// Top-level `const X = process.env.X` would freeze empty values if the
// server started before the keys were added.
function cleanEnv(value: string | undefined): string {
  const v = (value || "").trim()
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1).trim()
  }
  return v
}

function getGithubClientId(): string {
  return cleanEnv(process.env.GITHUB_CLIENT_ID)
}

function getGithubClientSecret(): string {
  return cleanEnv(process.env.GITHUB_CLIENT_SECRET)
}

function getFrontendUrl(): string {
  return cleanEnv(process.env.NEXT_PUBLIC_APP_URL) || "http://localhost:3000"
}

function getGithubRedirectUri(req: { protocol: string; get: (h: string) => string | undefined }) {
  const explicit = cleanEnv(process.env.GITHUB_REDIRECT_URI)
  if (explicit) return explicit.replace(/\/+$/, "")
  const rawBase = cleanEnv(process.env.NEXT_PUBLIC_API_URL) || `${req.protocol}://${req.get("host")}`
  const apiBase = rawBase.replace(/\/+$/, "")
  return `${apiBase}/api/auth/github/callback`
}

// Step 1: redirect the browser to GitHub
router.get("/github", (req, res) => {
  const clientId = getGithubClientId()
  if (!clientId) {
    console.error("GitHub OAuth hit but GITHUB_CLIENT_ID is empty. Restart the API server after adding keys to .env")
    return res.status(500).json({ error: "GitHub OAuth not configured. Set GITHUB_CLIENT_ID in .env and restart the API server." })
  }
  const redirectUri = getGithubRedirectUri(req)
  console.log(`GitHub OAuth start -> redirect_uri=${redirectUri}`)
  const state = Math.random().toString(36).slice(2)
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user user:email",
    state,
  })
  res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`)
})

// Step 2: GitHub redirects back here with ?code=...
router.get("/github/callback", async (req, res) => {
  const FRONTEND_URL = getFrontendUrl()
  const GITHUB_CLIENT_ID = getGithubClientId()
  const GITHUB_CLIENT_SECRET = getGithubClientSecret()
  try {
    const code = req.query.code as string | undefined
    if (!code) {
      return res.redirect(`${FRONTEND_URL}/login?error=github_no_code`)
    }
    if (!GITHUB_CLIENT_ID || !GITHUB_CLIENT_SECRET) {
      return res.redirect(`${FRONTEND_URL}/login?error=github_not_configured`)
    }

    // Exchange code -> access token
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET,
        code,
        redirect_uri: getGithubRedirectUri(req),
      }),
    })
    const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string }
    const accessToken = tokenJson.access_token
    if (!accessToken) {
      console.error("GitHub token exchange failed:", tokenJson)
      return res.redirect(`${FRONTEND_URL}/login?error=github_token_exchange`)
    }

    // Fetch GitHub profile
    const profileRes = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json" },
    })
    if (!profileRes.ok) {
      return res.redirect(`${FRONTEND_URL}/login?error=github_profile`)
    }
    const profile = (await profileRes.json()) as {
      login: string
      name?: string | null
      email?: string | null
      avatar_url?: string | null
    }

    // Email is often private — fetch verified primary email
    let email = profile.email
    if (!email) {
      const emailsRes = await fetch("https://api.github.com/user/emails", {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/vnd.github+json" },
      })
      if (emailsRes.ok) {
        const emails = (await emailsRes.json()) as Array<{ email: string; primary: boolean; verified: boolean }>
        email = emails.find((e) => e.primary && e.verified)?.email
          ?? emails.find((e) => e.verified)?.email
          ?? emails[0]?.email
      }
    }
    if (!email) {
      return res.redirect(`${FRONTEND_URL}/login?error=github_no_email`)
    }

    const name = profile.name || profile.login || email.split("@")[0]
    const avatar = profile.avatar_url ?? undefined

    // Find-or-create: never duplicate an existing email account (links OAuth to it)
    let [user] = await db.select().from(users).where(eq(users.email, email))
    if (!user) {
      // No schema change needed: store an unusable random hash so the
      // existing NOT NULL passwordHash constraint still holds.
      const randomHash = await bcrypt.hash(`github-oauth-${Date.now()}-${Math.random()}`, 12)
      const inserted = await db.insert(users).values({
        name,
        email,
        passwordHash: randomHash,
        avatar,
      }).returning()
      user = inserted[0]
    } else if (avatar && !user.avatar) {
      await db.update(users).set({ avatar }).where(eq(users.id, user.id))
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" })
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await db.insert(sessions).values({ userId: user.id, token, expiresAt })

    // Store the OAuth token (encrypted) so git pull/push and repo sync
    // can act on the user's behalf. Failure here must not block sign-in.
    try {
      await saveGithubToken(user.id, accessToken, "read:user user:email")
    } catch (tokenErr) {
      console.error("Failed to store GitHub OAuth token:", tokenErr)
    }

    // Hand the JWT to the frontend via the callback page (stored in localStorage there)
    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}&provider=github`)
  } catch (err) {
    console.error("GitHub callback error:", err)
    res.redirect(`${FRONTEND_URL}/login?error=github_failed`)
  }
})

// ---- Google OAuth (same flow as GitHub: authorize -> callback -> JWT) ----

function getGoogleClientId(): string {
  return cleanEnv(process.env.GOOGLE_CLIENT_ID)
}

function getGoogleClientSecret(): string {
  return cleanEnv(process.env.GOOGLE_CLIENT_SECRET)
}

function getGoogleRedirectUri(req: { protocol: string; get: (h: string) => string | undefined }) {
  const explicit = cleanEnv(process.env.GOOGLE_REDIRECT_URI)
  if (explicit) return explicit.replace(/\/+$/, "")
  const rawBase = cleanEnv(process.env.NEXT_PUBLIC_API_URL) || `${req.protocol}://${req.get("host")}`
  const apiBase = rawBase.replace(/\/+$/, "")
  return `${apiBase}/api/auth/google/callback`
}

// Step 1: redirect the browser to Google's consent screen
router.get("/google", (req, res) => {
  const clientId = getGoogleClientId()
  if (!clientId) {
    console.error("Google OAuth hit but GOOGLE_CLIENT_ID is empty. Restart the API server after adding keys to .env")
    return res.status(500).json({ error: "Google OAuth not configured. Set GOOGLE_CLIENT_ID in .env and restart the API server." })
  }
  const redirectUri = getGoogleRedirectUri(req)
  console.log(`Google OAuth start -> redirect_uri=${redirectUri}`)
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
    state: Math.random().toString(36).slice(2),
  })
  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`)
})

// Step 2: Google redirects back here with ?code=...
router.get("/google/callback", async (req, res) => {
  const FRONTEND_URL = getFrontendUrl()
  const GOOGLE_CLIENT_ID = getGoogleClientId()
  const GOOGLE_CLIENT_SECRET = getGoogleClientSecret()
  try {
    const code = req.query.code as string | undefined
    if (!code) {
      return res.redirect(`${FRONTEND_URL}/login?error=google_no_code`)
    }
    if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
      return res.redirect(`${FRONTEND_URL}/login?error=google_not_configured`)
    }

    // Exchange code -> access token (Google expects form-encoded, not JSON)
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        code,
        grant_type: "authorization_code",
        redirect_uri: getGoogleRedirectUri(req),
      }).toString(),
    })
    const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string; error_description?: string }
    const accessToken = tokenJson.access_token
    if (!accessToken) {
      console.error("Google token exchange failed:", tokenJson)
      return res.redirect(`${FRONTEND_URL}/login?error=google_token_exchange`)
    }

    // Fetch the OpenID Connect profile
    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!profileRes.ok) {
      return res.redirect(`${FRONTEND_URL}/login?error=google_profile`)
    }
    const profile = (await profileRes.json()) as {
      sub: string
      email?: string
      email_verified?: boolean
      name?: string
      picture?: string
    }

    const email = profile.email
    if (!email || profile.email_verified === false) {
      return res.redirect(`${FRONTEND_URL}/login?error=google_no_email`)
    }

    const name = profile.name || email.split("@")[0]
    const avatar = profile.picture ?? undefined

    // Find-or-create: never duplicate an existing email account (links OAuth to it)
    let [user] = await db.select().from(users).where(eq(users.email, email))
    if (!user) {
      const randomHash = await bcrypt.hash(`google-oauth-${Date.now()}-${Math.random()}`, 12)
      const inserted = await db.insert(users).values({
        name,
        email,
        passwordHash: randomHash,
        avatar,
      }).returning()
      user = inserted[0]
    } else if (avatar && !user.avatar) {
      await db.update(users).set({ avatar }).where(eq(users.id, user.id))
    }

    const token = jwt.sign({ userId: user.id, email: user.email }, JWT_SECRET, { expiresIn: "7d" })
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await db.insert(sessions).values({ userId: user.id, token, expiresAt })

    res.redirect(`${FRONTEND_URL}/auth/callback?token=${token}&provider=google`)
  } catch (err) {
    console.error("Google callback error:", err)
    res.redirect(`${FRONTEND_URL}/login?error=google_failed`)
  }
})

export { router as authRouter }
