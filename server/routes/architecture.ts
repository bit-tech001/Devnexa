import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { repositories } from "../../src/lib/schema"
import { eq } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { analyzeArchitecture } from "../lib/ai"
import { buildArchitecture } from "../lib/architecture"
import { canAccessUserData } from "../lib/team-access"

const router = Router()
router.use(requireAuth)

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("AI enrichment timed out")), ms)
    promise.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      }
    )
  })
}

router.post("/analyze", async (req, res) => {
  try {
    const body = z.object({ repositoryId: z.string().uuid() }).parse(req.body)
    const [repo] = await db.select().from(repositories).where(eq(repositories.id, body.repositoryId))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    // Source of truth: deterministic static analysis of the REAL indexed
    // file tree + imports. Instant, real-time, never depends on an AI provider.
    const staticResult = buildArchitecture(
      repo.fileTree as Array<{ name: string; type: "file" | "folder"; children?: Array<{ name: string; type: "file" | "folder" }> }> | null,
      repo.fileContents as Record<string, string> | null
    )

    // Best-effort AI enrichment of the description only — never blocks or
    // overrides the real graph. Falls back to the static description.
    // Short timeout: the static result is the source of truth, so a slow
    // or down AI provider must not stall the diagram.
    let description = staticResult.description
    if (staticResult.meta.indexed) {
      try {
        const ai = await withTimeout(
          analyzeArchitecture(repo.fileTree, repo.fileContents as Record<string, string> | undefined, req.user!.userId),
          8000
        )
        if (ai?.description && ai.description !== "Could not generate architecture") {
          description = ai.description
        }
      } catch (err) {
        console.warn("Architecture AI enrichment skipped:", err instanceof Error ? err.message : err)
      }
    }

    res.json({ ...staticResult, description })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Architecture analysis error:", err)
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal server error" })
  }
})

export { router as architectureRouter }
