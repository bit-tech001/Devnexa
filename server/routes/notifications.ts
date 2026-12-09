import { Router } from "express"
import { db } from "../../src/lib/db"
import { notifications } from "../../src/lib/schema"
import { eq, desc, and } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"

const router = Router()
router.use(requireAuth)

router.get("/", async (req, res) => {
  try {
    const notifs = await db.select().from(notifications)
      .where(eq(notifications.userId, req.user!.userId))
      .orderBy(desc(notifications.createdAt))
    res.json(notifs)
  } catch (err) {
    console.error("List notifications error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/unread-count", async (req, res) => {
  try {
    const notifs = await db.select().from(notifications)
      .where(and(eq(notifications.userId, req.user!.userId), eq(notifications.read, false)))
    res.json({ count: notifs.length })
  } catch (err) {
    console.error("Unread count error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.patch("/:id/read", async (req, res) => {
  try {
    const [notif] = await db.select().from(notifications).where(eq(notifications.id, req.params.id))
    if (!notif || notif.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Notification not found" })
    }
    const [updated] = await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Mark read error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.patch("/read-all", async (req, res) => {
  try {
    await db.update(notifications)
      .set({ read: true })
      .where(eq(notifications.userId, req.user!.userId))
    res.json({ message: "All notifications marked as read" })
  } catch (err) {
    console.error("Mark all read error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [notif] = await db.select().from(notifications).where(eq(notifications.id, req.params.id))
    if (!notif || notif.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Notification not found" })
    }
    await db.delete(notifications).where(eq(notifications.id, req.params.id))
    res.json({ message: "Notification deleted" })
  } catch (err) {
    console.error("Delete notification error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as notificationsRouter }
