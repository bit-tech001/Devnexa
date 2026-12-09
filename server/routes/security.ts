import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { securityFindings, repositories } from "../../src/lib/schema"
import { eq, desc, and, inArray } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { scanSecurity } from "../lib/ai"
import { scanRepositoryStatic, normalizeSeverity } from "../lib/security-scan"
import { canAccessUserData, workspaceUserIds } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

const findingSchema = z.object({
  repositoryId: z.string().uuid(),
  severity: z.enum(["critical", "high", "medium", "low"]),
  issue: z.string().min(1),
  file: z.string().min(1),
  line: z.number().optional(),
  remediation: z.string().optional(),
})

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("AI scan timed out")), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      }
    )
  })
}

/** Cap AI input: skip manifests/minified/huge files to stay within token limits. */
function aiScanSubset(fileContents: Record<string, string>): Record<string, string> {
  const entries = Object.entries(fileContents).filter(
    ([file, content]) =>
      typeof content === "string" &&
      content.length > 0 &&
      content.length <= 50 * 1024 &&
      !/(^|\/)package\.json$/.test(file) &&
      !/\.lock$/.test(file) &&
      !/\.min\.(js|css)$/.test(file) &&
      !/\.(png|jpg|jpeg|gif|ico|woff2?|ttf|eot|pdf|zip)$/i.test(file)
  )
  const subset: Record<string, string> = {}
  let budget = 120 * 1024
  // Small, high-signal files first (routes, auth, controllers, config)
  entries.sort((a, b) => {
    const score = (f: string) =>
      /(auth|route|controller|middleware|security|config|login|user)/i.test(f) ? 0 : 1
    return score(a[0]) - score(b[0]) || a[1].length - b[1].length
  })
  for (const [file, content] of entries) {
    if (content.length > budget) break
    subset[file] = content
    budget -= content.length
    if (Object.keys(subset).length >= 40) break
  }
  return subset
}

router.get("/repository/:repositoryId", async (req, res) => {
  try {
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, req.params.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const findings = await db.select().from(securityFindings)
      .where(eq(securityFindings.repositoryId, req.params.repositoryId))
      .orderBy(desc(securityFindings.createdAt))
    res.json(findings)
  } catch (err) {
    console.error("List security findings error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/all", async (req, res) => {
  try {
    const userRepos = await db.select({ id: repositories.id }).from(repositories)
      .where(inArray(repositories.userId, await workspaceUserIds(req.user!.userId)))
    const repoIds = userRepos.map((r) => r.id)

    const allFindings = []
    for (const rid of repoIds) {
      const findings = await db.select().from(securityFindings)
        .where(eq(securityFindings.repositoryId, rid))
        .orderBy(desc(securityFindings.createdAt))
      allFindings.push(...findings)
    }
    res.json(allFindings)
  } catch (err) {
    console.error("List all security findings error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [finding] = await db.select().from(securityFindings).where(eq(securityFindings.id, req.params.id))
    if (!finding) {
      return res.status(404).json({ error: "Finding not found" })
    }
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, finding.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Finding not found" })
    }
    res.json(finding)
  } catch (err) {
    console.error("Get finding error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = findingSchema.parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const [finding] = await db.insert(securityFindings).values(body).returning()
    res.status(201).json(finding)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create finding error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/scan", async (req, res) => {
  try {
    const body = z.object({ repositoryId: z.string().uuid() }).parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const fileContents = (repo.fileContents as Record<string, string>) || {}
    if (Object.keys(fileContents).length === 0) {
      return res.status(400).json({
        error: "No file contents available for scanning — reindex the repository first",
      })
    }

    // 1. Static scan over the REAL code — always runs, instant, no AI dependency.
    const staticFindings = scanRepositoryStatic(fileContents)

    // 2. Best-effort AI enrichment on a capped subset (20s timeout).
    //    AI items are validated: known severity, file must exist in the repo,
    //    line clamped to the file length — hallucinations are dropped.
    let aiEnriched = false
    const aiFindings: typeof staticFindings = []
    try {
      const subset = aiScanSubset(fileContents)
      if (Object.keys(subset).length > 0) {
        const raw = await withTimeout(scanSecurity(subset, req.user!.userId), 20000)
        if (Array.isArray(raw)) {
          for (const r of raw.slice(0, 40)) {
            const file = typeof r?.file === "string" ? r.file : ""
            if (!file || !fileContents[file]) continue
            const lineCount = fileContents[file].split("\n").length
            const line = Math.min(Math.max(Number(r?.line) || 1, 1), lineCount)
            if (typeof r?.issue !== "string" || !r.issue.trim()) continue
            aiFindings.push({
              ruleId: "ai",
              category: "AI review",
              severity: normalizeSeverity(r?.severity),
              issue: r.issue.trim().slice(0, 500),
              file,
              line,
              snippet: "",
              remediation:
                typeof r?.remediation === "string" && r.remediation.trim()
                  ? r.remediation.trim().slice(0, 2000)
                  : "Review the flagged code and apply security best practices.",
              fix: "",
            })
          }
          aiEnriched = true
        }
      }
    } catch (err) {
      console.warn("Security AI enrichment skipped:", err instanceof Error ? err.message : err)
    }

    // 3. Dedup: never re-insert an identical OPEN finding (issue+file+line).
    const existing = await db
      .select()
      .from(securityFindings)
      .where(
        and(
          eq(securityFindings.repositoryId, body.repositoryId),
          eq(securityFindings.status, "open")
        )
      )
    const openKeys = new Set(
      existing.map((f) => `${f.issue}||${f.file}||${f.line ?? 1}`)
    )
    const fresh = [...staticFindings, ...aiFindings].filter(
      (f) => !openKeys.has(`${f.issue}||${f.file}||${f.line}`)
    )
    for (const f of fresh) openKeys.add(`${f.issue}||${f.file}||${f.line}`)

    // 4. Insert one-by-one so a single bad row can't fail the whole batch.
    const createdFindings = []
    for (const f of fresh) {
      try {
        const [finding] = await db
          .insert(securityFindings)
          .values({
            repositoryId: body.repositoryId,
            severity: f.severity,
            issue: `[${f.category}] ${f.issue}`,
            file: f.file,
            line: f.line,
            remediation: [f.remediation, f.fix ? `Suggested fix:\n${f.fix}` : ""]
              .filter(Boolean)
              .join("\n\n")
              .slice(0, 4000),
          })
          .returning()
        createdFindings.push(finding)
      } catch (err) {
        console.warn("Skipping uninsertable finding:", err instanceof Error ? err.message : err)
      }
    }

    res.json({
      findings: createdFindings,
      count: createdFindings.length,
      staticCount: staticFindings.length,
      aiCount: aiFindings.length,
      aiEnriched,
      skippedDuplicates: staticFindings.length + aiFindings.length - fresh.length,
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Scan security error:", err)
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal server error" })
  }
})

router.patch("/:id/resolve", async (req, res) => {
  try {
    const [finding] = await db.select().from(securityFindings).where(eq(securityFindings.id, req.params.id))
    if (!finding) {
      return res.status(404).json({ error: "Finding not found" })
    }
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, finding.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Finding not found" })
    }

    const [updated] = await db.update(securityFindings)
      .set({ status: "resolved" })
      .where(eq(securityFindings.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Resolve finding error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [finding] = await db.select().from(securityFindings).where(eq(securityFindings.id, req.params.id))
    if (!finding) {
      return res.status(404).json({ error: "Finding not found" })
    }
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, finding.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Finding not found" })
    }
    await db.delete(securityFindings).where(eq(securityFindings.id, req.params.id))
    res.json({ message: "Finding deleted" })
  } catch (err) {
    console.error("Delete finding error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as securityRouter }
