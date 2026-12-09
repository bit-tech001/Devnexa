import { sql } from "drizzle-orm"
import { eq } from "drizzle-orm"
import { db } from "../../src/lib/db"
import { oauthTokens } from "../../src/lib/schema"
import { encryptToken, decryptToken } from "./crypto"

/** Self-healing table creation so no manual migration step is required. */
export async function ensureOAuthTokensTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS oauth_tokens (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(50) NOT NULL DEFAULT 'github',
      access_token TEXT NOT NULL,
      scope VARCHAR(255),
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `)
}

export async function saveGithubToken(userId: string, accessToken: string, scope?: string): Promise<void> {
  const encrypted = encryptToken(accessToken)
  const existing = await db.select().from(oauthTokens).where(eq(oauthTokens.userId, userId))
  if (existing.length > 0) {
    await db.update(oauthTokens)
      .set({ accessToken: encrypted, scope: scope ?? existing[0].scope, updatedAt: new Date() })
      .where(eq(oauthTokens.userId, userId))
  } else {
    await db.insert(oauthTokens).values({ userId, provider: "github", accessToken: encrypted, scope })
  }
}

/** Returns the decrypted GitHub OAuth token, or null if never connected. */
export async function getGithubToken(userId: string): Promise<string | null> {
  try {
    const [row] = await db.select().from(oauthTokens).where(eq(oauthTokens.userId, userId))
    if (!row) return null
    return decryptToken(row.accessToken)
  } catch (err) {
    console.error("getGithubToken error:", err)
    return null
  }
}
