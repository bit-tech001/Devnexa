import { Router } from "express"
import { z } from "zod"
import simpleGit from "simple-git"
import fs from "fs"
import path from "path"
import os from "os"
import { db } from "../../src/lib/db"
import { repositories } from "../../src/lib/schema"
import { eq, desc, inArray } from "drizzle-orm"
import { requireAuth } from "../middleware/auth"
import { canAccessUserData, workspaceUserIds } from "../lib/team-access"
import { getGithubToken } from "../lib/oauth-tokens"
import { ensureCheckout, pullRepo, pushRepo } from "../lib/repo-checkout"
import { redactSecrets } from "../lib/crypto"

const router = Router()
router.use(requireAuth)

const IGNORED_DIRS = new Set([
  "node_modules", ".git", "dist", "build", "__pycache__", ".next",
  ".vscode", ".idea", "coverage", ".cache", "vendor", "target",
  ".tox", "eggs", ".sass-cache", "bower_components",
])

const IGNORED_FILES = new Set([
  ".DS_Store", "Thumbs.db", ".gitignore", ".gitattributes",
  "package-lock.json", "yarn.lock", "pnpm-lock.yaml",
  "composer.lock", "Gemfile.lock", "poetry.lock",
])

function shouldIgnore(name: string): boolean {
  if (IGNORED_FILES.has(name)) return true
  if (name.endsWith(".min.js") || name.endsWith(".min.css")) return true
  if (name.endsWith(".map")) return true
  return false
}

function getLanguage(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  const map: Record<string, string> = {
    ".js": "javascript", ".jsx": "javascript", ".mjs": "javascript", ".cjs": "javascript",
    ".ts": "typescript", ".tsx": "typescript",
    ".py": "python", ".pyw": "python",
    ".java": "java", ".kt": "kotlin", ".scala": "scala",
    ".go": "go", ".rs": "rust", ".rb": "ruby", ".php": "php",
    ".c": "c", ".cpp": "cpp", ".h": "c", ".hpp": "cpp",
    ".cs": "csharp", ".swift": "swift", ".dart": "dart",
    ".html": "html", ".htm": "html",
    ".css": "css", ".scss": "scss", ".less": "less",
    ".json": "json", ".jsonc": "json",
    ".yaml": "yaml", ".yml": "yaml",
    ".xml": "xml", ".md": "markdown", ".mdx": "markdown",
    ".sql": "sql", ".sh": "shell", ".bash": "shell", ".zsh": "shell",
    ".dockerfile": "dockerfile",
    ".env": "env", ".env.local": "env", ".env.example": "env",
    ".toml": "toml", ".ini": "ini", ".cfg": "config", ".conf": "config",
    ".txt": "text", ".r": "r", ".R": "r", ".lua": "lua",
    ".graphql": "graphql", ".gql": "graphql", ".proto": "protobuf",
    ".tf": "terraform", ".hcl": "hcl", ".vue": "vue", ".svelte": "svelte",
  }
  return map[ext] || "text"
}

function isBinaryFile(filePath: string): boolean {
  const ext = path.extname(filePath).toLowerCase()
  const binaryExts = new Set([
    ".png", ".jpg", ".jpeg", ".gif", ".bmp", ".ico", ".svg", ".webp",
    ".mp3", ".mp4", ".wav", ".avi", ".mov", ".mkv", ".flv",
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
    ".zip", ".tar", ".gz", ".bz2", ".7z", ".rar",
    ".exe", ".dll", ".so", ".dylib", ".bin",
    ".woff", ".woff2", ".ttf", ".eot", ".otf",
    ".sqlite", ".db",
  ])
  return binaryExts.has(ext)
}

interface FileTreeNode {
  name: string
  type: "file" | "folder"
  language?: string
  children?: FileTreeNode[]
  expanded?: boolean
}

async function walkDir(dirPath: string): Promise<FileTreeNode[]> {
  const entries = await fs.promises.readdir(dirPath, { withFileTypes: true })
  const nodes: FileTreeNode[] = []

  const sorted = entries.sort((a, b) => {
    if (a.isDirectory() && !b.isDirectory()) return -1
    if (!a.isDirectory() && b.isDirectory()) return 1
    return a.name.localeCompare(b.name)
  })

  for (const entry of sorted) {
    if (IGNORED_DIRS.has(entry.name)) continue
    if (shouldIgnore(entry.name)) continue

    const fullPath = path.join(dirPath, entry.name)

    if (entry.isDirectory()) {
      const children = await walkDir(fullPath)
      if (children.length > 0) {
        nodes.push({
          name: entry.name,
          type: "folder",
          children,
          expanded: false,
        })
      }
    } else if (entry.isFile()) {
      if (isBinaryFile(fullPath)) continue
      try {
        const stat = await fs.promises.stat(fullPath)
        if (stat.size > 500 * 1024) continue
        nodes.push({
          name: entry.name,
          type: "file",
          language: getLanguage(entry.name),
        })
      } catch {
        // skip
      }
    }
  }

  return nodes
}

async function readFileContents(dirPath: string, nodes: FileTreeNode[]): Promise<Record<string, string>> {
  const contents: Record<string, string> = {}

  for (const node of nodes) {
    if (node.type === "file") {
      const fullPath = path.join(dirPath, node.name)
      try {
        const content = await fs.promises.readFile(fullPath, "utf-8")
        contents[node.name] = content
      } catch {
        // skip
      }
    } else if (node.type === "folder" && node.children) {
      const subContents = await readFileContents(path.join(dirPath, node.name), node.children)
      for (const [key, value] of Object.entries(subContents)) {
        contents[`${node.name}/${key}`] = value
      }
    }
  }

  return contents
}

function countFiles(nodes: FileTreeNode[]): number {
  let count = 0
  for (const n of nodes) {
    if (n.type === "file") count++
    else if (n.children) count += countFiles(n.children)
  }
  return count
}

function detectLanguage(nodes: FileTreeNode[]): string | null {
  const counts: Record<string, number> = {}
  const walk = (items: FileTreeNode[]) => {
    for (const n of items) {
      if (n.type === "file" && n.language && n.language !== "text") {
        counts[n.language] = (counts[n.language] || 0) + 1
      } else if (n.children) walk(n.children)
    }
  }
  walk(nodes)
  let maxLang = null
  let maxCount = 0
  for (const [lang, c] of Object.entries(counts)) {
    if (c > maxCount) {
      maxCount = c
      maxLang = lang
    }
  }
  return maxLang
}

const languageColors: Record<string, string> = {
  javascript: "#f1e05a", typescript: "#3178c6", python: "#3572A5",
  java: "#b07219", go: "#00ADD8", rust: "#dea584", ruby: "#701516",
  php: "#4F5D95", c: "#555555", cpp: "#f34b7d", csharp: "#178600",
  swift: "#F05138", dart: "#00B4AB", html: "#e34c26", css: "#563d7c",
  scss: "#c6538c", shell: "#89e051", markdown: "#083fa1", json: "#292929",
  yaml: "#cb171e", xml: "#0060ac", sql: "#e38c00", graphql: "#e10098",
  vue: "#41b883", svelte: "#ff3e00", lua: "#000080", r: "#198CE7",
  kotlin: "#A97BFF", scala: "#c22d40",
}

const createRepoSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  owner: z.string().min(1),
  url: z.string().url().optional(),
  language: z.string().optional(),
  languageColor: z.string().optional(),
})

router.get("/", async (req, res) => {
  try {
    const repos = await db.select().from(repositories)
      .where(inArray(repositories.userId, await workspaceUserIds(req.user!.userId)))
      .orderBy(desc(repositories.createdAt))
    // Never ship fileContents in the list response: a single indexed repo
    // can carry megabytes of source, which stalls every page that renders
    // a repository picker (architecture, security, tests, ...). Detail
    // endpoints (/files, /content, /:id) still serve file data on demand.
    res.json(repos.map(({ fileContents, ...rest }) => rest))
  } catch (err) {
    console.error("List repos error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id", async (req, res) => {
  try {
    const [repo] = await db.select().from(repositories)
      .where(eq(repositories.id, req.params.id))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }
    res.json(repo)
  } catch (err) {
    console.error("Get repo error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id/files", async (req, res) => {
  try {
    const [repo] = await db.select().from(repositories)
      .where(eq(repositories.id, req.params.id))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }
    res.json({ fileTree: repo.fileTree || [] })
  } catch (err) {
    console.error("Get files error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.get("/:id/content", async (req, res) => {
  try {
    const file = req.query.file as string
    if (!file) {
      return res.status(400).json({ error: "File parameter is required" })
    }
    const [repo] = await db.select().from(repositories)
      .where(eq(repositories.id, req.params.id))
    if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }
    const contents = repo.fileContents as Record<string, string> | null
    const content = contents?.[file] || null
    res.json({ content })
  } catch (err) {
    console.error("Get content error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.post("/", async (req, res) => {
  try {
    const body = createRepoSchema.parse(req.body)
    const [repo] = await db.insert(repositories).values({
      userId: req.user!.userId,
      ...body,
    }).returning()
    res.status(201).json(repo)
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Create repo error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.put("/:id", async (req, res) => {
  try {
    const [existing] = await db.select().from(repositories).where(eq(repositories.id, req.params.id))
    if (!existing || !(await canAccessUserData(req.user!.userId, existing.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }

    const body = req.body

    if (body.status === "processing" && existing.url) {
      const tmpDir = path.join(os.tmpdir(), `codepilot-${existing.id}-${Date.now()}`)
      try {
        const git = simpleGit({ binary: "git" })
        console.log(`Cloning ${existing.url} into ${tmpDir}...`)
        await git.clone(existing.url, tmpDir)

        const fileTree = await walkDir(tmpDir)
        const fileContents = await readFileContents(tmpDir, fileTree)
        const fileCount = countFiles(fileTree)
        const lang = detectLanguage(fileTree)

        const [updated] = await db.update(repositories)
          .set({
            status: "indexed",
            filesCount: fileCount,
            language: lang || existing.language,
            languageColor: lang ? (languageColors[lang] || existing.languageColor) : existing.languageColor,
            fileTree,
            fileContents,
            lastIndexedAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(repositories.id, req.params.id))
          .returning()

        try {
          await fs.promises.rm(tmpDir, { recursive: true, force: true })
        } catch {}

        res.json(updated)
      } catch (cloneErr) {
        console.error("Clone/index error:", cloneErr)
        const [updated] = await db.update(repositories)
          .set({ status: "failed", updatedAt: new Date() })
          .where(eq(repositories.id, req.params.id))
          .returning()

        try {
          await fs.promises.rm(tmpDir, { recursive: true, force: true })
        } catch {}

        res.json(updated)
      }
    } else {
      const partial = createRepoSchema.partial().parse(body)
      const [updated] = await db.update(repositories)
        .set({ ...partial, updatedAt: new Date() })
        .where(eq(repositories.id, req.params.id))
        .returning()
      res.json(updated)
    }
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Invalid input", details: err.errors })
    }
    console.error("Update repo error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

router.delete("/:id", async (req, res) => {
  try {
    const [existing] = await db.select().from(repositories).where(eq(repositories.id, req.params.id))
    if (!existing || !(await canAccessUserData(req.user!.userId, existing.userId))) {
      return res.status(404).json({ error: "Repository not found" })
    }
    await db.delete(repositories).where(eq(repositories.id, req.params.id))
    // Best-effort cleanup of the persistent checkout (terminal/git working copy)
    try {
      const { checkoutDir } = await import("../lib/repo-checkout")
      await fs.promises.rm(checkoutDir(req.user!.userId, req.params.id), { recursive: true, force: true })
    } catch {}
    res.json({ message: "Repository deleted" })
  } catch (err) {
    console.error("Delete repo error:", err)
    res.status(500).json({ error: "Internal server error" })
  }
})

async function reindexCheckout(repoId: string, dir: string, existing: any) {
  const fileTree = await walkDir(dir)
  const fileContents = await readFileContents(dir, fileTree)
  const fileCount = countFiles(fileTree)
  const lang = detectLanguage(fileTree)
  const [updated] = await db.update(repositories)
    .set({
      status: "indexed",
      filesCount: fileCount,
      language: lang || existing.language,
      languageColor: lang ? (languageColors[lang] || existing.languageColor) : existing.languageColor,
      fileTree,
      fileContents,
      lastIndexedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(repositories.id, repoId))
    .returning()
  return updated
}

async function loadOwnedRepo(req: any) {
  const [repo] = await db.select().from(repositories).where(eq(repositories.id, req.params.id))
  if (!repo || !(await canAccessUserData(req.user!.userId, repo.userId))) return null
  return repo
}

router.post("/:id/pull", async (req, res) => {
  try {
    const repo = await loadOwnedRepo(req)
    if (!repo) return res.status(404).json({ error: "Repository not found" })
    if (!repo.url) return res.status(400).json({ error: "Repository has no remote URL configured" })
    const token = await getGithubToken(req.user!.userId)
    const dir = await ensureCheckout(req.user!.userId, repo.id, repo.url, token)
    const output = await pullRepo(dir, token)
    const updated = await reindexCheckout(repo.id, dir, repo)
    res.json({ output, filesCount: updated.filesCount, status: updated.status })
  } catch (err) {
    console.error("Pull error:", redactSecrets(err instanceof Error ? err.message : String(err)))
    res.status(500).json({ error: redactSecrets(err instanceof Error ? err.message : "Pull failed") })
  }
})

router.post("/:id/push", async (req, res) => {
  try {
    const repo = await loadOwnedRepo(req)
    if (!repo) return res.status(404).json({ error: "Repository not found" })
    if (!repo.url) return res.status(400).json({ error: "Repository has no remote URL configured" })
    const token = await getGithubToken(req.user!.userId)
    if (!token) {
      return res.status(400).json({ error: "GitHub not connected. Sign in with GitHub again to enable push." })
    }
    const dir = await ensureCheckout(req.user!.userId, repo.id, repo.url, token)
    const output = await pushRepo(dir, token)
    res.json({ output })
  } catch (err) {
    console.error("Push error:", redactSecrets(err instanceof Error ? err.message : String(err)))
    res.status(500).json({ error: redactSecrets(err instanceof Error ? err.message : "Push failed") })
  }
})

export { router as repositoriesRouter }
