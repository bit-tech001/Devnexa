import crypto from "crypto"

const JWT_SECRET = process.env.JWT_SECRET || "codepilot-x-secret-key-change-in-production"

function getKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY
  if (raw && raw.trim().length > 0) {
    const cleaned = raw.trim()
    // Accept 64-char hex (32 bytes) or fall back to scrypt derivation
    if (/^[0-9a-fA-F]{64}$/.test(cleaned)) return Buffer.from(cleaned, "hex")
    return crypto.scryptSync(cleaned, "codepilot-x-oauth", 32)
  }
  return crypto.scryptSync(JWT_SECRET, "codepilot-x-oauth", 32)
}

// AES-256-GCM. Format: base64(iv):base64(tag):base64(ciphertext)
export function encryptToken(plaintext: string): string {
  const key = getKey()
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`
}

export function decryptToken(payload: string): string {
  const key = getKey()
  const [ivB64, tagB64, dataB64] = payload.split(":")
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Malformed encrypted token")
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"))
  decipher.setAuthTag(Buffer.from(tagB64, "base64"))
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8")
}

/** Redact tokens from logs / error output. */
export function redactSecrets(text: string): string {
  return text
    .replace(/x-access-token:[^@\s]+@/g, "x-access-token:[REDACTED]@")
    .replace(/AUTHORIZATION:\s*Basic\s+\S+/gi, "AUTHORIZATION: Basic [REDACTED]")
    .replace(/AUTHORIZATION:\s*\S+/gi, "AUTHORIZATION: [REDACTED]")
    .replace(/gh[pousr]_[A-Za-z0-9_]+/g, "[REDACTED]")
    .replace(/github_pat_[A-Za-z0-9_]+/g, "[REDACTED]")
}
