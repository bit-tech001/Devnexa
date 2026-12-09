import fs from "fs"
import path from "path"
import simpleGit from "simple-git"
import { redactSecrets } from "./crypto"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function getReposRoot(): string {
  return process.env.REPOS_ROOT || path.join(process.cwd(), "data", "repos")
}

/** Checkout dir for a user's repo. Throws on malformed ids (path traversal guard). */
export function checkoutDir(userId: string, repoId: string): string {
  if (!UUID_RE.test(userId) || !UUID_RE.test(repoId)) {
    throw new Error("Invalid user or repository id")
  }
  return path.join(getReposRoot(), userId, repoId)
}

/** Per-command auth header — token is never written to repo config or disk. */
export function gitAuthArgs(token: string | null): string[] {
  if (!token) return []
  const basic = Buffer.from(`x-access-token:${token}`).toString("base64")
  return ["-c", `http.extraHeader=AUTHORIZATION: Basic ${basic}`]
}

function scrubError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err)
  return redactSecrets(msg).slice(0, 2000)
}

/**
 * Ensure a persistent local checkout exists for this repo.
 * Clones on first use (full clone so push/pull work normally).
 */
export async function ensureCheckout(userId: string, repoId: string, url: string, token: string | null): Promise<string> {
  const dir = checkoutDir(userId, repoId)
  const gitDir = path.join(dir, ".git")
  if (fs.existsSync(gitDir)) return dir

  await fs.promises.mkdir(path.dirname(dir), { recursive: true })
  const git = simpleGit({ binary: "git", timeout: { block: 300000 } })
  const cloneArgs: string[] = []
  if (token) {
    const basic = Buffer.from(`x-access-token:${token}`).toString("base64")
    cloneArgs.push("--config", `http.extraHeader=AUTHORIZATION: Basic ${basic}`)
  }
  try {
    await git.clone(url, dir, cloneArgs)
  } catch (err) {
    // Remove partial clone so the next attempt retries cleanly
    try { await fs.promises.rm(dir, { recursive: true, force: true }) } catch {}
    throw new Error(`Clone failed: ${scrubError(err)}`)
  }
  return dir
}

export async function pullRepo(dir: string, token: string | null): Promise<string> {
  const git = simpleGit({ baseDir: dir, binary: "git", timeout: { block: 180000 } })
  try {
    const out = await git.raw([...gitAuthArgs(token), "pull", "--ff-only"])
    return redactSecrets(out).slice(0, 4000)
  } catch (err) {
    throw new Error(`Pull failed: ${scrubError(err)}`)
  }
}

export async function pushRepo(dir: string, token: string): Promise<string> {
  const git = simpleGit({ baseDir: dir, binary: "git", timeout: { block: 180000 } })
  try {
    const out = await git.raw([...gitAuthArgs(token), "push", "origin", "HEAD"])
    return redactSecrets(out).slice(0, 4000)
  } catch (err) {
    throw new Error(`Push failed: ${scrubError(err)}`)
  }
}
