import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { prComments, prReviews } from "../../src/lib/schema"
import { eq, and, desc } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { canAccessUserData } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

const commentSchema = z.object({
  reviewId: z.string().uuid(),
  file: z.string().optional(),
  line: z.number().optional(),
  side: z.enum(["left", "right"]).optional(),
  body: z.string().min(1),
})

router.get("/review/:reviewId", async (req, res) => {
  try {
    const comments = await db.select().from(prComments)
      .where(eq(prComments.reviewId, req.params.reviewId))
      .orderBy(desc(prComments.createdAt))
    res.json(comments)
  } catch (err) {
    console.error("List PR comments error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = commentSchema.parse(req.body)
    const [review] = await db.select().from(prReviews).where(eq(prReviews.id, body.reviewId))
    if (!review || !(await canAccessUserData(req.user!.userId, review.userId))) {
      return res.status(404).json({ error: "Review not found" })
    }
    const [comment] = await db.insert(prComments).values({
      userId: req.user!.userId,
      ...body,
    }).returning()
    res.status(201).json(comment)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create PR comment error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.patch("/:id/resolve", async (req, res) => {
  try {
    const [comment] = await db.select().from(prComments).where(eq(prComments.id, req.params.id))
    if (!comment) return res.status(404).json({ error: "Comment not found" })
    const [updated] = await db.update(prComments)
      .set({ resolved: true })
      .where(eq(prComments.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Resolve comment error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [comment] = await db.select().from(prComments).where(eq(prComments.id, req.params.id))
    if (!comment || !(await canAccessUserData(req.user!.userId, comment.userId))) {
      return res.status(404).json({ error: "Comment not found" })
    }
    await db.delete(prComments).where(eq(prComments.id, req.params.id))
    res.json({ message: "Comment deleted" })
  } catch (err) {
    console.error("Delete comment error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as prCommentsRouter }
