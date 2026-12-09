import "dotenv/config"
import express from "express"
import cors from "cors"
import http from "http"
import fs from "fs"
import { authRouter } from "./routes/auth"
import { repositoriesRouter } from "./routes/repositories"
import { aiRouter } from "./routes/ai"
import { securityRouter } from "./routes/security"
import { testsRouter } from "./routes/tests"
import { prReviewsRouter } from "./routes/pr-reviews"
import { prCommentsRouter } from "./routes/pr-comments"
import { notificationsRouter } from "./routes/notifications"
import { settingsRouter } from "./routes/settings"
import { teamRouter } from "./routes/team"
import { teamInvitesRouter } from "./routes/team-invites"
import { credentialsRouter } from "./routes/credentials"
import { analyticsRouter } from "./routes/analytics"
import { architectureRouter } from "./routes/architecture"
import { autoFixesRouter } from "./routes/auto-fixes"
import { pipelinesRouter } from "./routes/pipelines"
import { webhooksRouter } from "./routes/webhooks"
import { teamDashboardRouter } from "./routes/team-dashboard"
import { enterpriseRouter } from "./routes/enterprise"
import { adminDbRouter } from "./routes/admin-db"
import { attachTerminal } from "./lib/terminal"
import { ensureOAuthTokensTable } from "./lib/oauth-tokens"
import { getReposRoot } from "./lib/repo-checkout"

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors({ origin: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000", credentials: true }))
app.use(express.json({ limit: "10mb" }))

app.use("/api/auth", authRouter)
app.use("/api/repositories", repositoriesRouter)
app.use("/api/ai", aiRouter)
app.use("/api/security", securityRouter)
app.use("/api/tests", testsRouter)
app.use("/api/pr-reviews", prReviewsRouter)
app.use("/api/pr-comments", prCommentsRouter)
app.use("/api/notifications", notificationsRouter)
app.use("/api/settings", settingsRouter)
app.use("/api/team", teamRouter)
app.use("/api/team-invites", teamInvitesRouter)
app.use("/api/credentials", credentialsRouter)
app.use("/api/analytics", analyticsRouter)
app.use("/api/architecture", architectureRouter)
app.use("/api/auto-fixes", autoFixesRouter)
app.use("/api/pipelines", pipelinesRouter)
app.use("/api/webhooks", webhooksRouter)
app.use("/api/team-dashboard", teamDashboardRouter)
app.use("/api/enterprise", enterpriseRouter)
app.use("/api/admin-db", adminDbRouter)

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() })
})

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("Unhandled error:", err)
  res.status(500).json({ error: "Internal server error" })
})

const httpServer = http.createServer(app)
attachTerminal(httpServer)

httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
  const ghId = (process.env.GITHUB_CLIENT_ID || "").trim()
  console.log(`GitHub OAuth: ${ghId ? `configured (client id ...${ghId.slice(-4)})` : "NOT configured — set GITHUB_CLIENT_ID in .env and restart"}`)
  const cb = (process.env.GITHUB_REDIRECT_URI || "").trim().replace(/\/+$/, "")
    || `${((process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "")) || `http://localhost:${PORT}`}/api/auth/github/callback`
  console.log(`GitHub callback URL (must match GitHub OAuth App exactly): ${cb}`)
  // Self-healing boot: oauth token table + persistent checkout root
  ensureOAuthTokensTable()
    .then(() => console.log("OAuth token store ready"))
    .catch((err) => console.error("OAuth token store init failed:", err))
  try {
    fs.mkdirSync(getReposRoot(), { recursive: true })
    console.log(`Repo checkouts: ${getReposRoot()}`)
  } catch (err) {
    console.error("Failed to create repos root:", err)
  }
})
