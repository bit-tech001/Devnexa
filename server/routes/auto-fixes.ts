import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { autoFixes, repositories } from "../../src/lib/schema"
import { eq, desc, inArray } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { generateCode } from "../lib/ai"
import { canAccessUserData, workspaceUserIds } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

const fixSchema = z.object({
  repositoryId: z.string().uuid(),
  file: z.string().min(1),
  description: z.string().min(1),
  originalCode: z.string(),
})

router.get("/", async (req, res) => {
  try {
    const fixes = await db.select().from(autoFixes)
      .where(inArray(autoFixes.userId, await workspaceUserIds(req.user!.userId)))
      .orderBy(desc(autoFixes.createdAt))
    res.json(fixes)
  } catch (err) {
    console.error("List auto-fixes error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [fix] = await db.select().from(autoFixes).where(eq(autoFixes.id, req.params.id))
    if (!fix || !(await canAccessUserData(req.user!.userId, fix.userId))) {
      return res.status(404).json({ error: "Fix not found" })
    }
    res.json(fix)
  } catch (err) {
    console.error("Get auto-fix error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/generate", async (req, res) => {
  try {
    const body = fixSchema.parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const fixedCode = await generateCode(
      `Fix the following code issue: ${body.description}\n\nOriginal code:\n${body.originalCode}\n\nProvide the fixed code only.`,
      repo.language || "javascript",
      req.user!.userId
    )

    const cleaned = fixedCode.replace(/```\w*\n?/g, "").trim()

    const [fix] = await db.insert(autoFixes).values({
      userId: req.user!.userId,
      repositoryId: body.repositoryId,
      file: body.file,
      description: body.description,
      originalCode: body.originalCode,
      fixedCode: cleaned,
      status: "pending",
    }).returning()
    res.status(201).json(fix)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Generate auto-fix error:", err)
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal server error" })
  }
})

router.patch("/:id/apply", async (req, res) => {
  try {
    const [fix] = await db.select().from(autoFixes).where(eq(autoFixes.id, req.params.id))
    if (!fix || !(await canAccessUserData(req.user!.userId, fix.userId))) {
      return res.status(404).json({ error: "Fix not found" })
    }
    const [updated] = await db.update(autoFixes)
      .set({ status: "applied", appliedAt: new Date() })
      .where(eq(autoFixes.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Apply auto-fix error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.patch("/:id/revert", async (req, res) => {
  try {
    const [fix] = await db.select().from(autoFixes).where(eq(autoFixes.id, req.params.id))
    if (!fix || !(await canAccessUserData(req.user!.userId, fix.userId))) {
      return res.status(404).json({ error: "Fix not found" })
    }
    const [updated] = await db.update(autoFixes)
      .set({ status: "reverted", revertedAt: new Date() })
      .where(eq(autoFixes.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Revert auto-fix error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [fix] = await db.select().from(autoFixes).where(eq(autoFixes.id, req.params.id))
    if (!fix || !(await canAccessUserData(req.user!.userId, fix.userId))) {
      return res.status(404).json({ error: "Fix not found" })
    }
    await db.delete(autoFixes).where(eq(autoFixes.id, req.params.id))
    res.json({ message: "Fix deleted" })
  } catch (err) {
    console.error("Delete auto-fix error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as autoFixesRouter }
