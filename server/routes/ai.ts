import { Router } from "express"
import { z } from "zod"
import { db } from "../../src/lib/db"
import { aiQueries, repositories } from "../../src/lib/schema"
import { eq, and, desc } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { chat, generateCode, type AIChatMessage } from "../lib/ai"

const router = Router()
router.use(requireAuth)

const querySchema = z.object({
  repositoryId: z.string().uuid().optional(),
  prompt: z.string().min(1),
  type: z.string().min(1),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).optional(),
})

router.get("/", async (req, res) => {
  try {
    const queries = await db.select().from(aiQueries)
      .where(eq(aiQueries.userId, req.user!.userId))
      .orderBy(desc(aiQueries.createdAt))
    res.json(queries)
  } catch (err) {
    console.error("List AI queries error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [query] = await db.select().from(aiQueries).where(eq(aiQueries.id, req.params.id))
    if (!query || query.userId !== req.user!.userId) {
      return res.status(404).json({ error: "Query not found" })
    }
    res.json(query)
  } catch (err) {
    console.error("Get AI query error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = querySchema.parse(req.body)

    // Repo-aware context: load the user's repo and summarize it for the model.
    let repositoryContext: string | undefined
    if (body.repositoryId) {
      const [repo] = await db.select().from(repositories)
        .where(and(eq(repositories.id, body.repositoryId), eq(repositories.userId, req.user!.userId)))
      if (repo) {
        const tree = Array.isArray(repo.fileTree) ? (repo.fileTree as Array<{ path?: string; name?: string }>) : []
        const treeNames = tree.map((n) => n.path || n.name || "").filter(Boolean)
        repositoryContext = [
          `Repository: ${repo.name} (${repo.language || "unknown language"})`,
          repo.description ? `Description: ${repo.description}` : "",
          treeNames.length > 0 ? `Files:\n${treeNames.slice(0, 60).join("\n")}` : "",
        ].filter(Boolean).join("\n").slice(0, 6000)
      }
    }

    let response: string
    if (body.type === "chat" && body.messages) {
      const chatMessages: AIChatMessage[] = body.messages.map((m) => ({
        role: m.role,
        content: m.content,
      }))
      response = await chat(chatMessages, repositoryContext, req.user!.userId)
    } else if (body.type === "code-generation") {
      response = await generateCode(body.prompt, "the requested language", req.user!.userId)
    } else {
      response = await chat([{ role: "user", content: body.prompt }], repositoryContext, req.user!.userId)
    }

    const [query] = await db.insert(aiQueries).values({
      userId: req.user!.userId,
      ...body,
      response,
    }).returning()
    res.status(201).json(query)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create AI query error:", err)
    res.status(500).json({ error: err instanceof Error ? err.message : "Internal server error" })
  }
})

export { router as aiRouter }
