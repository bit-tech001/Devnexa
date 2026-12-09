import { Router } from "express"
import { db } from "../../src/lib/db"
import { teamActivity, teamMembers, repositories, aiQueries, securityFindings } from "../../src/lib/schema"
import { eq, desc, count, sql } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"

const router = Router()
router.use(requireAuth)

router.get("/activity", async (req, res) => {
  try {
    const activities = await db.select().from(teamActivity)
      .orderBy(desc(teamActivity.createdAt))
      .limit(50)
    res.json(activities)
  } catch (err) {
    console.error("List team activity error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/stats", async (req, res) => {
  try {
    const userId = req.user!.userId

    const memberCount = await db.select({ value: count() }).from(teamMembers)
      .where(eq(teamMembers.userId, userId))

    const repoCount = await db.select({ value: count() }).from(repositories)
      .where(eq(repositories.userId, userId))

    const queryCount = await db.select({ value: count() }).from(aiQueries)
      .where(eq(aiQueries.userId, userId))

    const findingCount = await db.select({ value: count() }).from(securityFindings)
      .innerJoin(repositories, eq(securityFindings.repositoryId, repositories.id))
      .where(eq(repositories.userId, userId))

    const memberActivity = await db.select({
      name: teamMembers.name,
      email: teamMembers.email,
      role: teamMembers.role,
      lastActiveAt: teamMembers.lastActiveAt,
    }).from(teamMembers)
      .where(eq(teamMembers.userId, userId))
      .orderBy(desc(teamMembers.lastActiveAt))

    res.json({
      members: memberCount[0]?.value || 0,
      repositories: repoCount[0]?.value || 0,
      aiQueries: queryCount[0]?.value || 0,
      securityFindings: findingCount[0]?.value || 0,
      memberActivity,
    })
  } catch (err) {
    console.error("Team stats error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/contributions", async (req, res) => {
  try {
    const activities = await db.select().from(teamActivity)
      .orderBy(desc(teamActivity.createdAt))
      .limit(200)

    const contributions: Record<string, { actions: number; repos: Set<string>; lastActive: Date }> = {}
    for (const act of activities) {
      if (!contributions[act.userId]) {
        contributions[act.userId] = { actions: 0, repos: new Set(), lastActive: act.createdAt }
      }
      contributions[act.userId].actions++
      if (act.entityId) contributions[act.userId].repos.add(act.entityId)
      if (act.createdAt > contributions[act.userId].lastActive) {
        contributions[act.userId].lastActive = act.createdAt
      }
    }

    const result = Object.entries(contributions).map(([userId, data]) => ({
      userId,
      actions: data.actions,
      reposCount: data.repos.size,
      lastActive: data.lastActive,
    })).sort((a, b) => b.actions - a.actions)

    res.json(result)
  } catch (err) {
    console.error("Contributions error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as teamDashboardRouter }
