/**
 * Deterministic static security scanner.
 *
 * Scans REAL repository file contents line-by-line against a rule set
 * covering injection, XSS, secrets, auth/crypto, transport and config
 * issues. Runs locally and synchronously — instant, real-time, and never
 * dependent on an AI provider.
 *
 * The AI layer (server/lib/ai.ts scanSecurity) is used only as a
 * best-effort enrichment on top of these findings.
 */

export type Severity = "critical" | "high" | "medium" | "low";

export interface StaticFinding {
  ruleId: string;
  category: string;
  severity: Severity;
  issue: string;
  file: string;
  line: number;
  snippet: string;
  remediation: string;
  fix: string;
}

interface Rule {
  id: string;
  category: string;
  severity: Severity;
  test: (line: string, file: string) => boolean;
  issue: string;
  remediation: string;
  fix: string;
}

const CREDENTIAL_VALUE = /["'][A-Za-z0-9_\-+/.=]{8,}["']/;

const RULES: Rule[] = [
  {
    id: "eval-call",
    category: "Code Injection",
    severity: "critical",
    test: (l) => /\beval\s*\(/.test(l),
    issue: "Use of eval() enables arbitrary code execution",
    remediation: "Never pass untrusted input to eval(). It executes any JavaScript with full privileges.",
    fix: "// Replace eval() with safe parsing:\nconst data = JSON.parse(untrustedString); // for data\n// …or an allowlist dispatch table for logic:\nconst handlers = { retry, cancel };\nhandlers[action]?.();",
  },
  {
    id: "new-function",
    category: "Code Injection",
    severity: "critical",
    test: (l) => /new\s+Function\s*\(/.test(l),
    issue: "Function constructor executes dynamic code like eval()",
    remediation: "Avoid new Function() with any dynamic string. Refactor to static functions or a safe expression evaluator.",
    fix: "// Replace:\n//   const fn = new Function('a', 'b', body);\n// With static code or an allowlisted operation map.",
  },
  {
    id: "committed-credential",
    category: "Secrets",
    severity: "critical",
    test: (l) =>
      /\bAKIA[0-9A-Z]{16}\b/.test(l) ||
      /\bsk-(live|test)-[A-Za-z0-9]{8,}/.test(l) ||
      /\bghp_[A-Za-z0-9]{20,}/.test(l) ||
      /\bxox[bap]-/.test(l) ||
      /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(l),
    issue: "Committed credential or private key material detected",
    remediation: "Revoke/rotate the credential immediately, remove it from git history, and move it to a secret manager or environment variable.",
    fix: '# Remove from history, then load from env:\n# git filter-repo or BFG, add the file to .gitignore\nAPI_KEY = os.environ["API_KEY"]',
  },
  {
    id: "sql-concat",
    category: "SQL Injection",
    severity: "high",
    test: (l) =>
      /\+\s*[^;]*req\.(query|body|params|headers|cookies)/.test(l) ||
      /req\.(query|body|params|headers|cookies)[^;]*\+/.test(l) ||
      /\bquery\s*\(\s*[`'"][^`'"]*(SELECT|INSERT|UPDATE|DELETE)/i.test(l) && /\+/.test(l),
    issue: "Possible SQL query built by string concatenation with request input",
    remediation: "Use parameterized queries / prepared statements so user input is never part of the SQL string.",
    fix: "// pg / postgres.js style:\nawait sql`SELECT * FROM users WHERE email = ${req.body.email}`;\n// or: db.query('SELECT * FROM users WHERE email = $1', [email]);",
  },
  {
    id: "sql-template",
    category: "SQL Injection",
    severity: "high",
    test: (l) => /\b(SELECT|INSERT|UPDATE|DELETE)\b[^;]*\$\{/.test(l),
    issue: "SQL statement interpolates variables via template literal",
    remediation: "Template interpolation is still string building. Switch to bound parameters.",
    fix: "// Replace `... WHERE id = ${id}` with a parameterized query:\ndb.query('SELECT * FROM orders WHERE id = $1', [id]);",
  },
  {
    id: "shell-exec",
    category: "Command Injection",
    severity: "high",
    test: (l) => /\b(exec|execSync|spawn|spawnSync)\s*\(/.test(l),
    issue: "Shell command execution — command injection risk if any argument is user-controlled",
    remediation: "Prefer execFile/spawn with an argument array (no shell), and validate arguments against an allowlist.",
    fix: "import { execFile } from 'child_process';\n// execFile('/usr/bin/convert', [safeArg]) — no shell, no interpolation",
  },
  {
    id: "hardcoded-secret",
    category: "Secrets",
    severity: "high",
    test: (l, f) => {
      if (isManifest(f) || /\.example$|\.sample$/.test(f)) return false;
      if (/process\.env|os\.environ|getenv|secrets\.get/.test(l)) return false;
      return (
        /\b(api[_-]?key|api[_-]?secret|secret[_-]?key|client[_-]?secret|auth[_-]?token|access[_-]?token|private[_-]?key)\b\s*[:=]\s*/i.test(
          l
        ) && CREDENTIAL_VALUE.test(l)
      );
    },
    issue: "Hardcoded secret in source code",
    remediation: "Move secrets to environment variables or a secret manager. Never commit real credentials.",
    fix: '// Replace:\n//   const API_KEY = "sk-live-abc123";\n// With:\nconst API_KEY = process.env.API_KEY;\nif (!API_KEY) throw new Error("API_KEY is not set");',
  },
  {
    id: "hardcoded-password",
    category: "Secrets",
    severity: "high",
    test: (l, f) => {
      if (isManifest(f) || /\.example$|\.sample$/.test(f)) return false;
      if (/process\.env|os\.environ|getenv/.test(l)) return false;
      return /\bpassword\s*[:=]\s*["'][^"']{4,}["']/i.test(l);
    },
    issue: "Hardcoded password in source code",
    remediation: "Load passwords from environment variables or a vault, and hash stored passwords with bcrypt/scrypt/argon2.",
    fix: "const password = process.env.DB_PASSWORD;\n// Store only hashes: await bcrypt.hash(password, 12);",
  },
  {
    id: "jwt-hardcoded-secret",
    category: "Authentication",
    severity: "high",
    test: (l) => /jwt\.sign\s*\([^,]+,\s*['"][^'"]+['"]/.test(l),
    issue: "JWT signed with a hardcoded secret",
    remediation: "Load the JWT secret from the environment with sufficient entropy, and set short expirations.",
    fix: 'const token = jwt.sign(payload, process.env.JWT_SECRET!, { expiresIn: "15m" });',
  },
  {
    id: "nosql-injection",
    category: "NoSQL Injection",
    severity: "high",
    test: (l) =>
      /\$where\s*:/.test(l) ||
      (/req\.(query|body|params)/.test(l) && /\$(ne|gt|gte|lt|lte|in|nin|regex|or|and)\b/.test(l)),
    issue: "Possible NoSQL operator injection from request input",
    remediation: "Validate/sanitize request input and never pass raw query objects to the database driver.",
    fix: '// Allowlist expected fields:\nconst { email } = req.body;\nif (typeof email !== "string") throw new Error("invalid email");\nawait users.findOne({ email });',
  },
  {
    id: "path-traversal",
    category: "Path Traversal",
    severity: "high",
    test: (l) =>
      /(readFileSync|readFile|createReadStream|sendFile|res\.download)\s*\([^)]*(req\.|\+)/.test(l),
    issue: "Filesystem access uses request input — path traversal risk",
    remediation: "Resolve the path and verify it stays inside the intended base directory.",
    fix: "import path from 'path';\nconst base = path.resolve('uploads');\nconst target = path.resolve(base, req.params.name);\nif (!target.startsWith(base + path.sep)) throw new Error('invalid path');",
  },
  {
    id: "open-redirect",
    category: "Open Redirect",
    severity: "medium",
    test: (l) => /res\.redirect\s*\([^)]*req\./.test(l) || /window\.location\s*=.*location\.search/.test(l),
    issue: "Redirect target derived from user input (open redirect)",
    remediation: "Redirect only to relative paths or an allowlist of trusted hosts.",
    fix: 'const to = req.query.next;\nif (typeof to !== "string" || !to.startsWith("/")) throw new Error("invalid redirect");\nres.redirect(to);',
  },
  {
    id: "xss-innerhtml",
    category: "XSS",
    severity: "medium",
    test: (l) => /dangerouslySetInnerHTML|\.innerHTML\s*=|\.outerHTML\s*=/.test(l),
    issue: "Raw HTML injection sink — stored/reflected XSS risk",
    remediation: "Render text with textContent / framework escaping, or sanitize with DOMPurify when HTML is required.",
    fix: "// React escapes by default — avoid dangerouslySetInnerHTML.\n// If HTML is required:\nimport DOMPurify from 'dompurify';\n<div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />",
  },
  {
    id: "xss-reflected",
    category: "XSS",
    severity: "medium",
    test: (l) => /res\.(send|write|end)\s*\([^)]*req\.(query|body|params)/.test(l),
    issue: "Request input reflected into the response without encoding",
    remediation: "HTML-encode output or return JSON with the correct content type instead of raw HTML.",
    fix: 'res.json({ name }); // prefer JSON over string-concatenated HTML',
  },
  {
    id: "ssrf",
    category: "SSRF",
    severity: "medium",
    test: (l) =>
      /(fetch|axios\.(get|post|put|delete)|got\s*\()\s*\([^)]*req\.(query|body|params)/.test(l),
    issue: "Server-side request URL derived from user input (SSRF risk)",
    remediation: "Validate the URL against an allowlist of hosts/schemes and block internal addresses.",
    fix: 'const { url } = req.body;\nconst parsed = new URL(url);\nif (!["https:"].includes(parsed.protocol) || !ALLOWLIST.has(parsed.hostname)) {\n  throw new Error("URL not allowed");\n}',
  },
  {
    id: "weak-hash",
    category: "Cryptography",
    severity: "medium",
    test: (l) => /createHash\s*\(\s*['"](md5|sha1)['"]\s*\)/.test(l),
    issue: "Weak hash (MD5/SHA-1) — unsuitable for passwords and integrity of secrets",
    remediation: "Use bcrypt, scrypt or argon2 for passwords; SHA-256+ for general hashing.",
    fix: 'import bcrypt from "bcryptjs";\nconst hash = await bcrypt.hash(password, 12);\nconst ok = await bcrypt.compare(password, hash);',
  },
  {
    id: "weak-random",
    category: "Cryptography",
    severity: "medium",
    test: (l) =>
      /Math\.random\s*\(\s*\)/.test(l) &&
      /token|otp|password|secret|session|reset|nonce|key|uuid/i.test(l),
    issue: "Math.random() used in a security-sensitive context — it is predictable",
    remediation: "Use crypto.randomBytes() / randomUUID() for tokens, OTPs and secrets.",
    fix: 'import crypto from "crypto";\nconst token = crypto.randomBytes(32).toString("hex"); // or crypto.randomUUID()',
  },
  {
    id: "cookie-insecure",
    category: "Session Security",
    severity: "medium",
    test: (l) => /res\.cookie\s*\(/.test(l) && !/httpOnly|secure/i.test(l),
    issue: "Cookie set without Secure/HttpOnly/SameSite flags",
    remediation: "Set httpOnly, secure (in production) and sameSite flags on session cookies.",
    fix: 'res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax", maxAge: 3600_000 });',
  },
  {
    id: "cors-open",
    category: "Configuration",
    severity: "low",
    test: (l) => /cors\s*\(\s*\)/.test(l) || /Access-Control-Allow-Origin["']?\s*[:=]\s*["']\*["']/.test(l) || /origin\s*:\s*['"]\*['"]/.test(l),
    issue: "Overly permissive CORS (allows any origin)",
    remediation: "Restrict CORS to the exact trusted origins your frontend uses.",
    fix: 'app.use(cors({ origin: ["https://app.example.com"], credentials: true }));',
  },
  {
    id: "http-url",
    category: "Transport Security",
    severity: "low",
    test: (l) =>
      /(fetch|axios|https?\.get|new URL|new WebSocket)\s*\([^)]*http:\/\/(?!localhost|127\.0\.0\.1)/.test(l),
    issue: "Plain-HTTP URL — traffic is unencrypted",
    remediation: "Use HTTPS endpoints everywhere except local development.",
    fix: '// Replace http:// with https:// for all non-localhost endpoints.',
  },
  {
    id: "error-leak",
    category: "Information Disclosure",
    severity: "low",
    test: (l) =>
      /res\.(send|json)\s*\(\s*(err|error)\b/.test(l) || /stack\s*:\s*err\.?stack/.test(l),
    issue: "Raw error/stack sent to the client — leaks internals",
    remediation: "Log the full error server-side and return a generic message to clients.",
    fix: 'console.error("request failed", err); // server log only\nres.status(500).json({ error: "Internal server error" });',
  },
  {
    id: "log-secret",
    category: "Information Disclosure",
    severity: "low",
    test: (l) =>
      /console\.(log|error|warn|info|debug)\s*\([^)]*(password|secret|api[_-]?key|token)/i.test(l),
    issue: "Potential secret written to logs",
    remediation: "Redact secrets before logging; log identifiers instead of credential values.",
    fix: '// Log that auth happened, not the credential:\nconsole.log("login attempt", { userId }); // never the password/token',
  },
  {
    id: "debug-enabled",
    category: "Configuration",
    severity: "low",
    test: (l) => /\bdebug\s*=\s*True\b/.test(l) || /app\.run\([^)]*debug\s*=\s*True/.test(l) || /morgan\(['"]dev['"]\)/.test(l),
    issue: "Verbose debug mode enabled",
    remediation: "Disable debug/verbose logging in production; gate it behind an environment flag.",
    fix: 'if (process.env.NODE_ENV !== "production") { app.use(morgan("dev")); }',
  },
];

function isManifest(file: string): boolean {
  return /(^|\/)package\.json$/.test(file) || /\.lock$/.test(file);
}

function isMinified(line: string): boolean {
  return line.length > 2000;
}

const SEVERITY_RANK: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };

export function normalizeSeverity(value: unknown): Severity {
  const v = String(value ?? "").toLowerCase();
  if (v === "critical" || v === "crit") return "critical";
  if (v === "high") return "high";
  if (v === "medium" || v === "moderate" || v === "med") return "medium";
  return "low";
}

export function scanRepositoryStatic(
  fileContents: Record<string, string>,
  maxFindings = 120
): StaticFinding[] {
  const out: StaticFinding[] = [];

  // Committed .env files (file-level rule)
  for (const file of Object.keys(fileContents)) {
    if (/(^|\/)\.env$/.test(file)) {
      out.push({
        ruleId: "env-committed",
        category: "Secrets",
        severity: "medium",
        issue: "Environment file (.env) appears to be committed to the repository",
        file,
        line: 1,
        snippet: file,
        remediation: "Remove secrets from version control, add .env to .gitignore, and rotate any exposed credentials.",
        fix: "# .gitignore\n.env\n.env.*\n!.env.example",
      });
    }
    if (/(^|\/)Dockerfile(\.|$)/.test(file)) {
      const content = fileContents[file] ?? "";
      if (!/^USER\s+\S+/m.test(content)) {
        out.push({
          ruleId: "docker-root",
          category: "Configuration",
          severity: "low",
          issue: "Dockerfile does not set a USER — container will run as root",
          file,
          line: 1,
          snippet: "FROM ... (no USER instruction)",
          remediation: "Add a non-root USER to the Dockerfile to limit container breakout impact.",
          fix: "RUN useradd -m appuser\nUSER appuser",
        });
      }
    }
  }

  for (const [file, content] of Object.entries(fileContents)) {
    if (typeof content !== "string" || content.length === 0) continue;
    if (isManifest(file)) continue;
    // Skip binaries/minified blobs
    if (/\.(png|jpg|jpeg|gif|ico|woff2?|ttf|eot|pdf|zip)$/i.test(file)) continue;
    const lines = content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line || isMinified(line)) continue;
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("*")) continue;
      for (const rule of RULES) {
        let hit = false;
        try {
          hit = rule.test(line, file);
        } catch {
          hit = false;
        }
        if (hit) {
          out.push({
            ruleId: rule.id,
            category: rule.category,
            severity: rule.severity,
            issue: rule.issue,
            file,
            line: i + 1,
            snippet: line.trim().slice(0, 220),
            remediation: rule.remediation,
            fix: rule.fix,
          });
        }
      }
    }
    if (out.length >= maxFindings * 2) break;
  }

  // Deduplicate identical rule hits, order by severity, cap.
  const seen = new Set<string>();
  const deduped = out.filter((f) => {
    const key = `${f.ruleId}||${f.file}||${f.line}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  deduped.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  return deduped.slice(0, maxFindings);
}
