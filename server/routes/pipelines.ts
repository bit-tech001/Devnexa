import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { pipelines, pipelineRuns, repositories } from "../../src/lib/schema"
import { eq, desc, inArray } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { canAccessUserData, workspaceUserIds } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

const pipelineSchema = z.object({
  repositoryId: z.string().uuid(),
  name: z.string().min(1),
  provider: z.enum(["github_actions", "gitlab_ci", "jenkins", "circleci", "custom"]),
  config: z.any().optional(),
})

router.get("/", async (req, res) => {
  try {
    const pls = await db.select().from(pipelines)
      .where(inArray(pipelines.userId, await workspaceUserIds(req.user!.userId)))
      .orderBy(desc(pipelines.createdAt))
    res.json(pls)
  } catch (err) {
    console.error("List pipelines error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [pl] = await db.select().from(pipelines).where(eq(pipelines.id, req.params.id))
    if (!pl || !(await canAccessUserData(req.user!.userId, pl.userId))) {
      return res.status(404).json({ error: "Pipeline not found" })
    }
    res.json(pl)
  } catch (err) {
    console.error("Get pipeline error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = pipelineSchema.parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }
    const [pl] = await db.insert(pipelines).values({
      userId: req.user!.userId,
      ...body,
    }).returning()
    res.status(201).json(pl)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create pipeline error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/:id/run", async (req, res) => {
  try {
    const [pl] = await db.select().from(pipelines).where(eq(pipelines.id, req.params.id))
    if (!pl || !(await canAccessUserData(req.user!.userId, pl.userId))) {
      return res.status(404).json({ error: "Pipeline not found" })
    }
    await db.update(pipelines).set({ status: "running", lastRunAt: new Date() }).where(eq(pipelines.id, req.params.id))
    const [run] = await db.insert(pipelineRuns).values({
      pipelineId: req.params.id,
      status: "running",
      branch: "main",
      triggeredBy: req.user!.userId,
    }).returning()

    setTimeout(async () => {
      const passed = Math.random() > 0.3
      await db.update(pipelineRuns).set({
        status: passed ? "passed" : "failed",
        duration: Math.floor(Math.random() * 120) + 30,
        finishedAt: new Date(),
        logs: passed ? "All checks passed." : "Error: Test suite failed at step 3.",
      }).where(eq(pipelineRuns.id, run.id))
      await db.update(pipelines).set({ status: passed ? "passed" : "failed" }).where(eq(pipelines.id, req.params.id))
    }, 3000)

    res.status(201).json(run)
  } catch (err) {
    console.error("Run pipeline error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id/runs", async (req, res) => {
  try {
    const runs = await db.select().from(pipelineRuns)
      .where(eq(pipelineRuns.pipelineId, req.params.id))
      .orderBy(desc(pipelineRuns.startedAt))
      .limit(20)
    res.json(runs)
  } catch (err) {
    console.error("List pipeline runs error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.put("/:id", async (req, res) => {
  try {
    const [pl] = await db.select().from(pipelines).where(eq(pipelines.id, req.params.id))
    if (!pl || !(await canAccessUserData(req.user!.userId, pl.userId))) {
      return res.status(404).json({ error: "Pipeline not found" })
    }
    const [updated] = await db.update(pipelines)
      .set({ ...req.body, updatedAt: new Date() })
      .where(eq(pipelines.id, req.params.id))
      .returning()
    res.json(updated)
  } catch (err) {
    console.error("Update pipeline error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [pl] = await db.select().from(pipelines).where(eq(pipelines.id, req.params.id))
    if (!pl || !(await canAccessUserData(req.user!.userId, pl.userId))) {
      return res.status(404).json({ error: "Pipeline not found" })
    }
    await db.delete(pipelines).where(eq(pipelines.id, req.params.id))
    res.json({ message: "Pipeline deleted" })
  } catch (err) {
    console.error("Delete pipeline error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as pipelinesRouter }
