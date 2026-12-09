import { Router } from "express"
import { db } from "../../src/lib/db"
import * as schema from "../../src/lib/schema"
import { eq, desc, inArray } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"

const router = Router()
router.use(requireAuth)

// Allow-listed tables for the in-app DB explorer (read-only).
// Every table is scoped to the logged-in user — you only ever see your own rows.
const TABLE_NAMES = [
  "users",
  "sessions",
  "oauth_tokens",
  "repositories",
  "ai_queries",
  "security_findings",
  "pr_reviews",
  "pr_comments",
  "pr_review_assignments",
  "test_runs",
  "notifications",
  "provider_credentials",
  "team_members",
  "team_invites",
  "settings",
  "auto_fixes",
  "pipelines",
  "pipeline_runs",
  "webhooks",
  "team_activity",
  "audit_logs",
  "sso_configs",
  "compliance_reports",
  "access_policies",
] as const

type TableName = (typeof TABLE_NAMES)[number]

function maskRow(table: string, row: any) {
  const masked = { ...row }
  if (table === "users" && masked.passwordHash) masked.passwordHash = "[hidden]"
  if (table === "sessions" && masked.token) masked.token = String(masked.token).slice(0, 12) + "…[hidden]"
  if (table === "oauth_tokens" && masked.accessToken) masked.accessToken = "[encrypted-hidden]"
  if (table === "provider_credentials" && masked.encrypted) masked.encrypted = "[encrypted-hidden]"
  if (table === "sso_configs" && masked.clientSecret) masked.clientSecret = "[hidden]"
  if (table === "webhooks" && masked.secret) masked.secret = "[hidden]"
  return masked
}

async function fetchUserRows(table: TableName, userId: string): Promise<any[]> {
  const s = schema as any
  switch (table) {
    case "users":
      return db.select().from(s.users).where(eq(s.users.id, userId))
    case "sessions":
      return db.select().from(s.sessions).where(eq(s.sessions.userId, userId)).orderBy(desc(s.sessions.createdAt)).limit(200)
    case "oauth_tokens":
      return db.select().from(s.oauthTokens).where(eq(s.oauthTokens.userId, userId))
    case "repositories":
      return db.select().from(s.repositories).where(eq(s.repositories.userId, userId)).orderBy(desc(s.repositories.createdAt)).limit(200)
    case "ai_queries":
      return db.select().from(s.aiQueries).where(eq(s.aiQueries.userId, userId)).orderBy(desc(s.aiQueries.createdAt)).limit(200)
    case "pr_reviews":
      return db.select().from(s.prReviews).where(eq(s.prReviews.userId, userId)).orderBy(desc(s.prReviews.createdAt)).limit(200)
    case "pr_comments":
      return db.select().from(s.prComments).where(eq(s.prComments.userId, userId)).orderBy(desc(s.prComments.createdAt)).limit(200)
    case "pr_review_assignments":
      return db.select().from(s.prReviewAssignments).where(eq(s.prReviewAssignments.userId, userId)).limit(200)
    case "test_runs": {
      const repos = await db.select({ id: s.repositories.id }).from(s.repositories).where(eq(s.repositories.userId, userId))
      const ids = repos.map((r: any) => r.id)
      if (ids.length === 0) return []
      return db.select().from(s.testRuns).where(inArray(s.testRuns.repositoryId, ids)).orderBy(desc(s.testRuns.createdAt)).limit(200)
    }
    case "security_findings": {
      const repos = await db.select({ id: s.repositories.id }).from(s.repositories).where(eq(s.repositories.userId, userId))
      const ids = repos.map((r: any) => r.id)
      if (ids.length === 0) return []
      return db.select().from(s.securityFindings).where(inArray(s.securityFindings.repositoryId, ids)).orderBy(desc(s.securityFindings.createdAt)).limit(200)
    }
    case "notifications":
      return db.select().from(s.notifications).where(eq(s.notifications.userId, userId)).orderBy(desc(s.notifications.createdAt)).limit(200)
    case "provider_credentials":
      return db.select().from(s.providerCredentials).where(eq(s.providerCredentials.userId, userId))
    case "team_members":
      return db.select().from(s.teamMembers).where(eq(s.teamMembers.userId, userId)).limit(200)
    case "team_invites":
      return db.select().from(s.teamInvites).where(eq(s.teamInvites.inviterUserId, userId)).orderBy(desc(s.teamInvites.createdAt)).limit(200)
    case "settings":
      return db.select().from(s.settings).where(eq(s.settings.userId, userId))
    case "auto_fixes":
      return db.select().from(s.autoFixes).where(eq(s.autoFixes.userId, userId)).orderBy(desc(s.autoFixes.createdAt)).limit(200)
    case "pipelines":
      return db.select().from(s.pipelines).where(eq(s.pipelines.userId, userId)).orderBy(desc(s.pipelines.createdAt)).limit(200)
    case "pipeline_runs": {
      const pipes = await db.select({ id: s.pipelines.id }).from(s.pipelines).where(eq(s.pipelines.userId, userId))
      const ids = pipes.map((p: any) => p.id)
      if (ids.length === 0) return []
      return db.select().from(s.pipelineRuns).where(inArray(s.pipelineRuns.pipelineId, ids)).orderBy(desc(s.pipelineRuns.startedAt)).limit(200)
    }
    case "webhooks":
      return db.select().from(s.webhooks).where(eq(s.webhooks.userId, userId)).limit(200)
    case "team_activity":
      return db.select().from(s.teamActivity).where(eq(s.teamActivity.userId, userId)).orderBy(desc(s.teamActivity.createdAt)).limit(200)
    case "audit_logs":
      return db.select().from(s.auditLogs).where(eq(s.auditLogs.userId, userId)).orderBy(desc(s.auditLogs.createdAt)).limit(200)
    case "sso_configs":
      return db.select().from(s.ssoConfigs).where(eq(s.ssoConfigs.userId, userId))
    case "compliance_reports":
      return db.select().from(s.complianceReports).where(eq(s.complianceReports.userId, userId)).orderBy(desc(s.complianceReports.createdAt)).limit(200)
    case "access_policies":
      return db.select().from(s.accessPolicies).where(eq(s.accessPolicies.userId, userId)).limit(200)
    default:
      return []
  }
}

// GET /api/admin-db/overview -> [{ table, count }]
router.get("/overview", async (req, res) => {
  try {
    const userId = req.user!.userId
    const results: Array<{ table: string; count: number }> = []
    for (const t of TABLE_NAMES) {
      try {
        const rows = await fetchUserRows(t, userId)
        results.push({ table: t, count: rows.length })
      } catch (err) {
        console.error(`admin-db overview ${t} error:`, err)
        results.push({ table: t, count: 0 })
      }
    }
    res.json(results)
  } catch (err) {
    console.error("admin-db overview error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

// GET /api/admin-db/tables -> ["users", ...]
router.get("/tables", (_req, res) => {
  res.json([...TABLE_NAMES])
})

// GET /api/admin-db/:table?search=&limit=50&offset=0 -> { rows, total }
router.get("/:table", async (req, res) => {
  try {
    const table = req.params.table as TableName
    if (!(TABLE_NAMES as readonly string[]).includes(table)) {
      return res.status(404).json({ error: "Unknown table" })
    }
    const userId = req.user!.userId
    const search = String(req.query.search || "").toLowerCase().trim()
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || "50"), 10) || 50, 1), 200)
    const offset = Math.max(parseInt(String(req.query.offset || "0"), 10) || 0, 0)

    let rows = await fetchUserRows(table, userId)
    rows = rows.map((r) => maskRow(table, r))

    if (search) {
      rows = rows.filter((r) => JSON.stringify(r).toLowerCase().includes(search))
    }
    const total = rows.length
    const paged = rows.slice(offset, offset + limit)
    const columns = paged.length > 0 ? Object.keys(paged[0]) : []
    res.json({ table, total, limit, offset, columns, rows: paged })
  } catch (err) {
    console.error("admin-db table error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as adminDbRouter }
