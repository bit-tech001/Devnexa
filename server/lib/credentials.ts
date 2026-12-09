import { db } from "../../src/lib/db"
import { providerCredentials } from "../../src/lib/schema"
import { eq, and } from "drizzle-orm"
import { encryptToken, decryptToken } from "./crypto"

/**
 * Per-user provider credentials (BYOK).
 *
 * Secrets are AES-256-GCM encrypted at rest (same mechanism as OAuth
 * tokens). Plaintext secrets NEVER leave this module except to the
 * provider client being constructed — list/status endpoints only expose
 * non-secret hints.
 */

export type Provider = "openai" | "smtp"
export const PROVIDERS: Provider[] = ["openai", "smtp"]

export interface OpenAICredential {
  apiKey: string
  baseUrl?: string
  model?: string
}

export interface SmtpCredential {
  host: string
  port: number
  secure: boolean
  user: string
  pass: string
  from: string
}

export async function getCredential<T>(userId: string, provider: Provider): Promise<T | null> {
  try {
    const [row] = await db
      .select()
      .from(providerCredentials)
      .where(and(eq(providerCredentials.userId, userId), eq(providerCredentials.provider, provider)))
    if (!row) return null
    return JSON.parse(decryptToken(row.encrypted)) as T
  } catch {
    // Corrupt row / rotated encryption key — treat as unconfigured rather
    // than breaking the request (server defaults still apply).
    return null
  }
}

export async function setCredential(userId: string, provider: Provider, value: unknown): Promise<void> {
  const encrypted = encryptToken(JSON.stringify(value))
  const [row] = await db
    .select({ id: providerCredentials.id })
    .from(providerCredentials)
    .where(and(eq(providerCredentials.userId, userId), eq(providerCredentials.provider, provider)))
  if (row) {
    await db.update(providerCredentials).set({ encrypted, updatedAt: new Date() }).where(eq(providerCredentials.id, row.id))
  } else {
    await db.insert(providerCredentials).values({ userId, provider, encrypted })
  }
}

export async function deleteCredential(userId: string, provider: Provider): Promise<void> {
  await db
    .delete(providerCredentials)
    .where(and(eq(providerCredentials.userId, userId), eq(providerCredentials.provider, provider)))
}

export async function hasCredential(userId: string, provider: Provider): Promise<boolean> {
  return (await getCredential(userId, provider)) !== null
}

/** Masked preview for display (last 4 chars only, never the secret). */
export function maskSecret(secret: string): string {
  const s = (secret || "").trim()
  if (s.length <= 8) return "••••••••"
  return `••••••••${s.slice(-4)}`
}
