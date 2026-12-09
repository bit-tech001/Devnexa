import type { Server as HttpServer } from "http"
import { Server, type Socket } from "socket.io"
import jwt from "jsonwebtoken"
import * as pty from "node-pty"
import { db } from "../../src/lib/db"
import { repositories } from "../../src/lib/schema"
import { eq } from "drizzle-orm"
import { getGithubToken } from "./oauth-tokens"
import { ensureCheckout } from "./repo-checkout"
import { redactSecrets } from "./crypto"

const JWT_SECRET = process.env.JWT_SECRET || "codepilot-x-secret-key-change-in-production"

function isEnabled(): boolean {
  return (process.env.TERMINAL_ENABLED || "true").toLowerCase() !== "false"
}

function maxSessionsPerUser(): number {
  const n = parseInt(process.env.TERMINAL_MAX_SESSIONS_PER_USER || "3", 10)
  return Number.isFinite(n) && n > 0 ? n : 3
}

function idleTimeoutMs(): number {
  const n = parseInt(process.env.TERMINAL_IDLE_TIMEOUT_MS || String(15 * 60 * 1000), 10)
  return Number.isFinite(n) && n > 0 ? n : 15 * 60 * 1000
}

interface Session {
  socketId: string
  userId: string
  repoId: string
  pty: pty.IPty
  idleTimer: NodeJS.Timeout
}

const sessions = new Map<string, Session>()

function userSessionCount(userId: string): number {
  let n = 0
  for (const s of sessions.values()) if (s.userId === userId) n++
  return n
}

function killSession(socketId: string, reason?: string) {
  const s = sessions.get(socketId)
  if (!s) return
  sessions.delete(socketId)
  clearTimeout(s.idleTimer)
  try { s.pty.kill() } catch {}
  console.log(`Terminal session ended user=${s.userId} repo=${s.repoId} reason=${reason || "closed"}`)
}

function refreshIdle(socket: Socket, socketId: string) {
  const s = sessions.get(socketId)
  if (!s) return
  clearTimeout(s.idleTimer)
  s.idleTimer = setTimeout(() => {
    socket.emit("terminal:data", "\r\n\x1b[33mSession closed: idle timeout.\x1b[0m\r\n")
    socket.emit("terminal:exit", { code: -1, reason: "idle-timeout" })
    killSession(socketId, "idle-timeout")
  }, idleTimeoutMs())
  // Don't keep the process alive for idle sessions
  s.idleTimer.unref?.()
}

export function attachTerminal(httpServer: HttpServer) {
  const frontendUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  const io = new Server(httpServer, {
    path: "/socket.io/",
    cors: { origin: frontendUrl, credentials: true },
    maxHttpBufferSize: 1_000_000,
  })

  io.use((socket, next) => {
    try {
      const token = (socket.handshake.auth?.token as string | undefined) || ""
      if (!token) return next(new Error("Missing auth token"))
      const payload = jwt.verify(token, JWT_SECRET) as { userId: string; email: string }
      if (!payload?.userId) return next(new Error("Invalid token"))
      socket.data.userId = payload.userId
      next()
    } catch {
      next(new Error("Invalid or expired token"))
    }
  })

  io.on("connection", (socket: Socket) => {
    const userId = socket.data.userId as string

    socket.on("terminal:start", async (payload: { repositoryId?: string; cols?: number; rows?: number }) => {
      const socketId = socket.id
      try {
        if (!isEnabled()) {
          socket.emit("terminal:error", { message: "Realtime terminal is disabled on this server." })
          return
        }
        if (sessions.has(socketId)) {
          socket.emit("terminal:error", { message: "Terminal already running on this connection." })
          return
        }
        if (userSessionCount(userId) >= maxSessionsPerUser()) {
          socket.emit("terminal:error", { message: `Session limit reached (${maxSessionsPerUser()} per user). Close another terminal first.` })
          return
        }

        const repositoryId = payload?.repositoryId
        if (!repositoryId || typeof repositoryId !== "string") {
          socket.emit("terminal:error", { message: "repositoryId is required." })
          return
        }

        const [repo] = await db.select().from(repositories).where(eq(repositories.id, repositoryId))
        if (!repo || repo.userId !== userId) {
          socket.emit("terminal:error", { message: "Repository not found." })
          return
        }
        if (!repo.url) {
          socket.emit("terminal:error", { message: "Repository has no remote URL. Add one first." })
          return
        }

        socket.emit("terminal:status", { message: "Preparing workspace checkout..." })
        const token = await getGithubToken(userId)
        let cwd: string
        try {
          cwd = await ensureCheckout(userId, repo.id, repo.url, token)
        } catch (err) {
          socket.emit("terminal:error", { message: err instanceof Error ? err.message : "Checkout failed" })
          return
        }

        const cols = Math.min(Math.max(payload?.cols || 80, 20), 240)
        const rows = Math.min(Math.max(payload?.rows || 24, 5), 80)
        const isWin = process.platform === "win32"
        const shell = isWin ? "powershell.exe" : process.env.SHELL || "bash"
        const args = isWin ? ["-NoLogo"] : []

        const proc = pty.spawn(shell, args, {
          name: "xterm-256color",
          cols,
          rows,
          cwd,
          env: { ...process.env, TERM: "xterm-256color" } as Record<string, string>,
        })

        const idleTimer = setTimeout(() => {}, 0)
        clearTimeout(idleTimer)
        const session: Session = { socketId, userId, repoId: repo.id, pty: proc, idleTimer: idleTimer as unknown as NodeJS.Timeout }
        sessions.set(socketId, session)
        refreshIdle(socket, socketId)

        console.log(`Terminal session started user=${userId} repo=${repo.id} shell=${shell} cwd=<repos>/${userId}/${repo.id}`)

        proc.onData((data: string) => {
          socket.emit("terminal:data", data)
          refreshIdle(socket, socketId)
        })
        proc.onExit(({ exitCode, signal }) => {
          socket.emit("terminal:exit", { code: exitCode, signal })
          killSession(socketId, "pty-exit")
        })

        socket.emit("terminal:ready", { cols, rows })
      } catch (err) {
        console.error("terminal:start error:", redactSecrets(err instanceof Error ? err.message : String(err)))
        socket.emit("terminal:error", { message: "Failed to start terminal." })
      }
    })

    socket.on("terminal:input", (data: string) => {
      const s = sessions.get(socket.id)
      if (!s || typeof data !== "string") return
      if (data.length > 100_000) return
      try {
        s.pty.write(data)
        refreshIdle(socket, socket.id)
      } catch {}
    })

    socket.on("terminal:resize", (size: { cols?: number; rows?: number }) => {
      const s = sessions.get(socket.id)
      if (!s) return
      const cols = Math.min(Math.max(size?.cols || 80, 20), 240)
      const rows = Math.min(Math.max(size?.rows || 24, 5), 80)
      try { s.pty.resize(cols, rows) } catch {}
    })

    socket.on("terminal:kill", () => {
      socket.emit("terminal:exit", { code: -1, reason: "client-kill" })
      killSession(socket.id, "client-kill")
    })

    socket.on("disconnect", () => killSession(socket.id, "disconnect"))
  })

  return io
}
