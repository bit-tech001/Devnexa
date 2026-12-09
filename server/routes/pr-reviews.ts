import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { prReviews, repositories } from "../../src/lib/schema"
import { eq, desc, inArray } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { analyzePR } from "../lib/ai"
import { canAccessUserData, workspaceUserIds } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

const prReviewSchema = z.object({
  repositoryId: z.string().uuid().optional(),
  prUrl: z.string().url(),
  title: z.string().optional(),
  findings: z.any().optional(),
  status: z.string().optional(),
})

router.get("/", async (req, res) => {
  try {
    const reviews = await db.select().from(prReviews)
      .where(inArray(prReviews.userId, await workspaceUserIds(req.user!.userId)))
      .orderBy(desc(prReviews.createdAt))
    res.json(reviews)
  } catch (err) {
    console.error("List PR reviews error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [review] = await db.select().from(prReviews).where(eq(prReviews.id, req.params.id))
    if (!review || !(await canAccessUserData(req.user!.userId, review.userId))) {
      return res.status(404).json({ error: "PR review not found" })
    }
    res.json(review)
  } catch (err) {
    console.error("Get PR review error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = prReviewSchema.parse(req.body)
    if (body.repositoryId) {
      const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
        if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
        return res.status(404).json({ error: "Repository not found" })
      }
    }

    const analysis = await analyzePR(body.prUrl, undefined, req.user!.userId)

    const [review] = await db.insert(prReviews).values({
      userId: req.user!.userId,
      ...body,
      findings: analysis,
      title: body.title || `PR Review for ${body.prUrl}`,
      status: "completed",
    }).returning()
    res.status(201).json(review)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create PR review error:", err)
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [review] = await db.select().from(prReviews).where(eq(prReviews.id, req.params.id))
    if (!review || !(await canAccessUserData(req.user!.userId, review.userId))) {
      return res.status(404).json({ error: "PR review not found" })
    }
    await db.delete(prReviews).where(eq(prReviews.id, req.params.id))
    res.json({ message: "PR review deleted" })
  } catch (err) {
    console.error("Delete PR review error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as prReviewsRouter }
