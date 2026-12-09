import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { webhooks } from "../../src/lib/schema"
import { eq, desc } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import crypto from "crypto"

const router = Router()
router.use(requireAuth)

const webhookSchema = z.object({
  repositoryId: z.string().uuid().optional(),
  name: z.string().min(1),
  url: z.string().url(),
  events: z.array(z.string()).optional(),
})

router.get("/", async (req, res) => {
  try {
    const hooks = await db.select().from(webhooks)
      .where(eq(webhooks.userId, req.user!.userId))
      .orderBy(desc(webhooks.createdAt))
    res.json(hooks)
  } catch (err) {
    console.error("List webhooks error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = webhookSchema.parse(req.body)
    const secret = crypto.randomBytes(32).toString("hex")
    const [hook] = await db.insert(webhooks).values({
      userId: req.user!.userId,
      ...body,
      secret,
      events: body.events || ["push", "pull_request"],
    }).returning()
    res.status(201).json(hook)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create webhook error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.patch("/:id/toggle", async (req, res) => {
  try {
    const [hook] = await db.select().from(webhooks).where(eq(webhooks.id, req.params.id))
    if (!hook || hook.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Webhook not found" })
    }
    const [updated] = await db.update(webhooks)
      .set({ active: !hook.active })
      .where(eq(webhooks.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Toggle webhook error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [hook] = await db.select().from(webhooks).where(eq(webhooks.id, req.params.id))
    if (!hook || hook.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Webhook not found" })
    }
    await db.delete(webhooks).where(eq(webhooks.id, req.params.id))
    res.json({ message: "Webhook deleted" })
  } catch (err) {
    console.error("Delete webhook error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as webhooksRouter }
