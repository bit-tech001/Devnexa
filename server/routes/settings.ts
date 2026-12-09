import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { settings } from "../../src/lib/schema"
import { eq } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"

const router = Router()
router.use(requireAuth)

const settingsSchema = z.object({
  aiModel: z.string().optional(),
  temperature: z.string().optional(),
  responseStyle: z.string().optional(),
  twoFactorEnabled: z.boolean().optional(),
})

router.get("/", async (req, res) => {
  try {
    const [userSettings] = await db.select().from(settings)
      .where(eq(settings.userId, req.user!.userId))
    if (!userSettings) {
      const [created] = await db.insert(settings)
        .values({ userId: req.user!.userId })
        .returning()
      return res.json(created)
    }
    res.json(userSettings)
  } catch (err) {
    console.error("Get settings error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.put("/", async (req, res) => {
  try {
    const body = settingsSchema.parse(req.body)
    const [existing] = await db.select().from(settings)
      .where(eq(settings.userId, req.user!.userId))

    if (!existing) {
      const [created] = await db.insert(settings)
        .values({ userId: req.user!.userId, ...body })
        .returning()
      return res.json(created)
    }

    const [updated] = await db.update(settings)
      .set({ ...body, updatedAt: new Date() })
      .where(eq(settings.userId, req.user!.userId))
      .returning()
    res.json(updated)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Update settings error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as settingsRouter }
