import { Router } from "express"
import { db } from "../../src/lib/db"
import { aiQueries, prReviews, testRuns, securityFindings, repositories } from "../../src/lib/schema"
import { eq, desc, count } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"

const router = Router()
router.use(requireAuth)

router.get("/", async (req, res) => {
  try {
    const userId = req.user!.userId

    const totalQueries = await db.select({ value: count() }).from(aiQueries)
      .where(eq(aiQueries.userId, userId))

    const totalPRs = await db.select({ value: count() }).from(prReviews)
      .where(eq(prReviews.userId, userId))

    const userRepos = await db.select({ id: repositories.id }).from(repositories)
      .where(eq(repositories.userId, userId))
    const repoIds = userRepos.map((r) => r.id)

    let totalTests = 0
    let totalPassed = 0
    let totalFailed = 0
    for (const rid of repoIds) {
      const runs = await db.select().from(testRuns).where(eq(testRuns.repositoryId, rid))
      for (const run of runs) {
        totalTests += run.totalTests || 0
        totalPassed += run.passed || 0
        totalFailed += run.failed || 0
      }
    }

    let totalFindings = 0
    let criticalFindings = 0
    let highFindings = 0
    let mediumFindings = 0
    let lowFindings = 0
    let resolvedFindings = 0
    for (const rid of repoIds) {
      const findings = await db.select().from(securityFindings)
        .where(eq(securityFindings.repositoryId, rid))
      for (const f of findings) {
        totalFindings++
        if (f.severity === "critical") criticalFindings++
        if (f.severity === "high") highFindings++
        if (f.severity === "medium") mediumFindings++
        if (f.severity === "low") lowFindings++
        if (f.status === "resolved") resolvedFindings++
      }
    }

    const recentQueries = await db.select().from(aiQueries)
      .where(eq(aiQueries.userId, userId))
      .orderBy(desc(aiQueries.createdAt))
      .limit(50)

    const weeklyActivity: Record<string, { queries: number; tests: number; prs: number }> = {}
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      weeklyActivity[days[d.getDay()]] = { queries: 0, tests: 0, prs: 0 }
    }
    for (const q of recentQueries) {
      const day = days[new Date(q.createdAt).getDay()]
      if (weeklyActivity[day]) weeklyActivity[day].queries++
    }

    const weeklyData = Object.entries(weeklyActivity).map(([day, data]) => ({ day, ...data }))

    res.json({
      totalQueries: totalQueries[0]?.value || 0,
      totalPRs: totalPRs[0]?.value || 0,
      totalTests,
      totalPassed,
      totalFailed,
      totalFindings,
      criticalFindings,
      highFindings,
      mediumFindings,
      lowFindings,
      resolvedFindings,
      weeklyData,
      reposCount: repoIds.length,
    })
  } catch (err) {
    console.error("Analytics error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as analyticsRouter }
