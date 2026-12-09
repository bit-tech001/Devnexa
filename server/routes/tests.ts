import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { testRuns, repositories } from "../../src/lib/schema"
import { eq, desc } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { generateTests } from "../lib/ai"
import { canAccessUserData } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

const testRunSchema = z.object({
  repositoryId: z.string().uuid(),
  file: z.string().optional(),
  framework: z.string().optional(),
  totalTests: z.number().optional(),
  passed: z.number().optional(),
  failed: z.number().optional(),
  duration: z.string().optional(),
  generatedCode: z.string().optional(),
})

const generateSchema = z.object({
  repositoryId: z.string().uuid(),
  file: z.string(),
  framework: z.string().default("jest"),
})

router.get("/repository/:repositoryId", async (req, res) => {
  try {
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, req.params.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const runs = await db.select().from(testRuns)
      .where(eq(testRuns.repositoryId, req.params.repositoryId))
      .orderBy(desc(testRuns.createdAt))
    res.json(runs)
  } catch (err) {
    console.error("List test runs error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [run] = await db.select().from(testRuns).where(eq(testRuns.id, req.params.id))
    if (!run) {
      return res.status(404).json({ error: "Test run not found" })
    }
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, run.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Test run not found" })
    }
    res.json(run)
  } catch (err) {
    console.error("Get test run error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/generate", async (req, res) => {
  try {
    const body = generateSchema.parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const fileContents = (repo.fileContents as Record<string, string>) || {}
    const fileContent = fileContents[body.file]
    if (!fileContent) {
      return res.status(400).json({ error: "File not found in repository contents" })
    }

    const lang = repo.language || "javascript"
    const result = await generateTests(fileContent, body.file, body.framework, lang, req.user!.userId)

    const [run] = await db.insert(testRuns).values({
      repositoryId: body.repositoryId,
      file: body.file,
      framework: body.framework,
      totalTests: result.testCount,
      passed: result.testCount,
      failed: 0,
      generatedCode: result.code,
    }).returning()

    res.status(201).json({ ...run, testNames: result.testNames })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Generate tests error:", err)
    const msg = err instanceof Error ? err.message : "Internal server error"
    // Upstream AI failure (provider down/truncated) is a 502 with an
    // actionable message — the frontend falls back to the local plan stub.
    const status = /AI|truncated|timed out|attempts/i.test(msg) ? 502 : 500
    res.status(status).json({ error: msg })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = testRunSchema.parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const [run] = await db.insert(testRuns).values(body).returning()
    res.status(201).json(run)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create test run error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [run] = await db.select().from(testRuns).where(eq(testRuns.id, req.params.id))
    if (!run) {
      return res.status(404).json({ error: "Test run not found" })
    }
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, run.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Test run not found" })
    }
    await db.delete(testRuns).where(eq(testRuns.id, req.params.id))
    res.json({ message: "Test run deleted" })
  } catch (err) {
    console.error("Delete test run error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

export { router as testsRouter }
