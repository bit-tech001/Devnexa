const ENV_OPENAI_KEY = process.env.OPENAI_API_KEY || ""
const ENV_OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"
const ENV_AI_MODEL = process.env.AI_MODEL || "gpt-4o-mini"

const FREE_BASE_URL = "https://text.pollinations.ai/openai"
const FREE_MODEL = "openai"

function hasValidOpenAIKey(): boolean {
  return !!ENV_OPENAI_KEY && ENV_OPENAI_KEY.length > 10 && !ENV_OPENAI_KEY.includes("your-key")
}

export interface ResolvedAIConfig {
  baseUrl: string
  model: string
  apiKey: string
  source: "user" | "server" | "free"
}

/**
 * Resolution order: the user's own key (Settings -> API Keys) first,
 * then the server .env key, then the free provider. Never throws —
 * falls back so a bad/missing user key can't break AI features.
 */
export async function resolveAIConfig(userId?: string): Promise<ResolvedAIConfig> {
  if (userId) {
    try {
      const { getCredential } = await import("./credentials")
      const cred = await getCredential<{ apiKey?: string; baseUrl?: string; model?: string }>(userId, "openai")
      const key = (cred?.apiKey || "").trim()
      if (key.length > 5) {
        return {
          baseUrl: (cred?.baseUrl || "").trim() || ENV_OPENAI_BASE_URL,
          model: (cred?.model || "").trim() || ENV_AI_MODEL,
          apiKey: key,
          source: "user",
        }
      }
    } catch {
      // fall through to server defaults
    }
  }
  if (hasValidOpenAIKey()) {
    return { baseUrl: ENV_OPENAI_BASE_URL, model: ENV_AI_MODEL, apiKey: ENV_OPENAI_KEY, source: "server" }
  }
  return { baseUrl: FREE_BASE_URL, model: FREE_MODEL, apiKey: "none", source: "free" }
}

export interface AIChatMessage {
  role: "system" | "user" | "assistant"
  content: string
}

async function callAI(messages: AIChatMessage[], options?: { maxTokens?: number; temperature?: number; userId?: string }): Promise<string> {
  const cfg = await resolveAIConfig(options?.userId)
  const baseUrl = cfg.baseUrl
  const model = cfg.model
  const apiKey = cfg.apiKey
  const useOpenAI = cfg.source !== "free"

  // Retry with backoff: the free provider is flaky and long generations
  // can be truncated or dropped. A clean error after retries beats a hang.
  let lastErr: unknown = null
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      return await callAIOnce(baseUrl, model, apiKey, useOpenAI, messages, options)
    } catch (err) {
      lastErr = err
      console.warn(`AI call attempt ${attempt}/3 failed:`, err instanceof Error ? err.message : err)
      if (attempt < 3) await new Promise((r) => setTimeout(r, 1000 * attempt))
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error("AI request failed after 3 attempts")
}

async function callAIOnce(
  baseUrl: string,
  model: string,
  apiKey: string,
  useOpenAI: boolean,
  messages: AIChatMessage[],
  options?: { maxTokens?: number; temperature?: number }
): Promise<string> {

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: options?.maxTokens || 4096,
      temperature: options?.temperature ?? 0.3,
    }),
    // Fail fast instead of hanging forever on a stalled provider.
    signal: AbortSignal.timeout(90000),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    const errMsg = err?.error?.message || res.statusText

    if (useOpenAI && res.status === 429) {
      console.log("OpenAI quota exhausted, falling back to free provider...")
      return callAIFallback(messages, options)
    }

    throw new Error(`AI API error: ${res.status} ${errMsg}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content || ""
}

async function callAIFallback(messages: AIChatMessage[], options?: { maxTokens?: number; temperature?: number }): Promise<string> {
  const res = await fetch(`${FREE_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer none",
    },
    body: JSON.stringify({
      model: FREE_MODEL,
      messages,
      max_tokens: options?.maxTokens || 4096,
      temperature: options?.temperature ?? 0.3,
    }),
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(`AI API error: ${res.status} ${err?.error?.message || res.statusText}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content || ""
}

export async function generateCode(prompt: string, language: string, userId?: string): Promise<string> {
  return callAI([
    {
      role: "system",
      content: `You are an expert software engineer. Generate clean, production-ready code. Output ONLY the code in a single code block with no explanation before or after. Use the ${language} language.`,
    },
    { role: "user", content: prompt },
  ], { maxTokens: 4096, temperature: 0.2, userId })
}

export async function analyzeDebugError(errorTrace: string, fileContents?: string, userId?: string): Promise<{
  rootCause: string
  affectedFiles: Array<{ file: string; impact: string }>
  suggestedFix: string
}> {
  const contextParts = ["Analyze this error and provide:"]
  contextParts.push("1. Root cause explanation")
  contextParts.push("2. List of affected files with their impact")
  contextParts.push("3. Suggested fix code")
  contextParts.push("")
  contextParts.push("Error trace:")
  contextParts.push(errorTrace)
  if (fileContents) {
    contextParts.push("")
    contextParts.push("Relevant source code:")
    contextParts.push(fileContents)
  }

  const response = await callAI([
    {
      role: "system",
      content: `You are an expert debugger. Analyze error traces and provide detailed diagnosis.
Respond in JSON format with this exact structure:
{
  "rootCause": "Detailed explanation of the root cause",
  "affectedFiles": [
    { "file": "path/to/file.js", "impact": "Description of impact" }
  ],
  "suggestedFix": "The complete corrected code"
}
Return ONLY valid JSON, no markdown.`,
    },
    { role: "user", content: contextParts.join("\n") },
  ], { maxTokens: 4096, temperature: 0.2, userId })

  try {
    const cleaned = response.replace(/```json\n?|\n?```/g, "").trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      rootCause: response,
      affectedFiles: [{ file: "unknown", impact: "Could not parse structured response" }],
      suggestedFix: "Could not generate fix code",
    }
  }
}

export async function generateTests(
  fileContent: string,
  fileName: string,
  framework: string,
  language: string,
  userId?: string
): Promise<{ code: string; testCount: number; testNames: string[] }> {
  // Cap input: huge files blow past the provider's output budget, which is
  // what produces truncated JSON. The model still sees the head of the file
  // (imports + first functions), enough for useful unit tests.
  const MAX_INPUT = 12000
  const trimmed =
    fileContent.length > MAX_INPUT
      ? fileContent.slice(0, MAX_INPUT) + `\n\n// ... (${fileContent.length - MAX_INPUT} more characters truncated for generation)`
      : fileContent
  const response = await callAI([
    {
      role: "system",
      content: `You are an expert test engineer. Generate comprehensive ${framework} tests for the given code.
Respond in JSON format:
{
  "code": "The complete test file code as a string",
  "testCount": 10,
  "testNames": ["test name 1", "test name 2"]
}
Return ONLY valid JSON, no markdown.`,
    },
    {
      role: "user",
      content: `Generate ${framework} tests for this ${language} file named "${fileName}":\n\n${trimmed}`,
    },
  ], { maxTokens: 4096, temperature: 0.2, userId })

  // Lenient parse: providers often truncate long JSON. Prefer the structured
  // result, else salvage the code block and derive names from it().
  try {
    const cleaned = response.replace(/```json\n?|\n?```/g, "").trim()
    const parsed = JSON.parse(cleaned)
    if (typeof parsed?.code === "string" && parsed.code.length > 50) return parsed
  } catch {
    // fall through to salvage
  }
  const salvaged = salvageTestCode(response, framework)
  if (salvaged) return salvaged
  // Honest failure: never save truncated garbage as a "successful" run.
  throw new Error("AI returned no usable tests (truncated response). Try a smaller file or add your own API key in Settings → API Keys.")
}

/** Extract test code + names from a non-JSON (e.g. truncated) AI response. */
function salvageTestCode(
  response: string,
  framework: string
): { code: string; testCount: number; testNames: string[] } | null {
  const fence = response.match(/```(?:\w+)?\n([\s\S]*?)```/)
  const code = (fence ? fence[1] : response).trim()
  if (code.length < 50) return null
  const names: string[] = []
  const itRe = /\b(?:it|test)\s*\(\s*["'`]([^"'`]{1,120})["'`]/g
  const defRe = /def\s+(test_\w+)/g
  let m: RegExpExecArray | null
  while ((m = itRe.exec(code)) !== null && names.length < 60) names.push(m[1])
  if (framework === "pytest") {
    while ((m = defRe.exec(code)) !== null && names.length < 60) names.push(m[1])
  }
  if (names.length === 0) return null
  return { code, testCount: names.length, testNames: names }
}

export async function analyzePR(prUrl: string, prDiff?: string, userId?: string): Promise<{
  potentialBugs: number
  securityIssues: number
  performanceIssues: number
  suggestions: number
  details: Array<{ type: string; file: string; line: number; message: string; severity: string }>
}> {
  const contextParts = ["Analyze this pull request for issues:"]
  contextParts.push(`PR URL: ${prUrl}`)
  if (prDiff) {
    contextParts.push("")
    contextParts.push("PR Diff:")
    contextParts.push(prDiff)
  }

  const response = await callAI([
    {
      role: "system",
      content: `You are an expert code reviewer. Analyze pull requests for bugs, security issues, performance problems, and improvements.
Respond in JSON format:
{
  "potentialBugs": 2,
  "securityIssues": 1,
  "performanceIssues": 1,
  "suggestions": 3,
  "details": [
    { "type": "bug", "file": "file.js", "line": 42, "message": "Description", "severity": "high" }
  ]
}
Return ONLY valid JSON, no markdown.`,
    },
    { role: "user", content: contextParts.join("\n") },
  ], { maxTokens: 4096, temperature: 0.2, userId })

  try {
    const cleaned = response.replace(/```json\n?|\n?```/g, "").trim()
    return JSON.parse(cleaned)
  } catch {
    return {
      potentialBugs: 0,
      securityIssues: 0,
      performanceIssues: 0,
      suggestions: 0,
      details: [],
    }
  }
}

export async function scanSecurity(fileContents: Record<string, string>, userId?: string): Promise<Array<{
  severity: string
  issue: string
  file: string
  line: number
  remediation: string
}>> {
  const fileEntries = Object.entries(fileContents)
    .map(([name, content]) => `--- ${name} ---\n${content}`)
    .join("\n\n")

  const response = await callAI([
    {
      role: "system",
      content: `You are a security expert. Scan the code for security vulnerabilities.
Respond in JSON format with an array:
[
  { "severity": "critical|high|medium|low", "issue": "Description", "file": "filename.js", "line": 42, "remediation": "How to fix" }
]
Return ONLY valid JSON, no markdown.`,
    },
    {
      role: "user",
      content: `Scan these files for security vulnerabilities:\n\n${fileEntries}`,
    },
  ], { maxTokens: 4096, temperature: 0.1, userId })

  try {
    const cleaned = response.replace(/```json\n?|\n?```/g, "").trim()
    return JSON.parse(cleaned)
  } catch {
    return []
  }
}

export async function analyzeArchitecture(fileTree: unknown, sampleFiles?: Record<string, string>, userId?: string): Promise<{
  nodes: Array<{ id: string; label: string; type: string; x: number; y: number }>
  edges: Array<{ from: string; to: string }>
  description: string
}> {
  const treeStr = JSON.stringify(fileTree, null, 2)
  const filesStr = sampleFiles
    ? Object.entries(sampleFiles).map(([k, v]) => `${k}:\n${v.slice(0, 500)}`).join("\n\n")
    : ""

  const response = await callAI([
    {
      role: "system",
      content: `You are a software architect. Analyze the codebase structure and generate an architecture diagram.
Respond in JSON format:
{
  "nodes": [
    { "id": "unique-id", "label": "Component Name", "type": "frontend|service|database|cache|external|gateway", "x": 400, "y": 200 }
  ],
  "edges": [
    { "from": "source-id", "to": "target-id" }
  ],
  "description": "Brief architecture description"
}
Position nodes logically: frontend at top, services in middle, data at bottom.
Return ONLY valid JSON, no markdown.`,
    },
    {
      role: "user",
      content: `Analyze this codebase structure:\n\nFile tree:\n${treeStr}\n\n${filesStr ? `\nSample files:\n${filesStr}` : ""}`,
    },
  ], { maxTokens: 4096, temperature: 0.3, userId })

  try {
    const cleaned = response.replace(/```json\n?|\n?```/g, "").trim()
    return JSON.parse(cleaned)
  } catch {
    return { nodes: [], edges: [], description: "Could not generate architecture" }
  }
}

export async function chat(messages: AIChatMessage[], repositoryContext?: string, userId?: string): Promise<string> {
  const systemMsg: AIChatMessage = {
    role: "system",
    content: `You are CodePilot X, an expert AI coding assistant. You help developers write, debug, and understand code.
${repositoryContext ? `\nRepository context:\n${repositoryContext}` : ""}
Be concise, accurate, and helpful. Format code in markdown code blocks.`,
  }
  return callAI([systemMsg, ...messages], { maxTokens: 4096, temperature: 0.3, userId })
}
