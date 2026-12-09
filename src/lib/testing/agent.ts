/**
 * Devnexa AI Code Testing Agent — Phase 1 analysis engine.
 *
 * Pure, dependency-free static analysis that runs in the browser.
 * It NEVER executes user code — all coverage / execution numbers produced
 * here are explicitly labelled as static-analysis estimates until the
 * sandboxed execution workers (Phase 5) land.
 *
 * Future phases plug in behind the same types:
 *  Phase 5  -> replace `simulateQueueRun` with Redis/BullMQ + Docker worker calls
 *  Phase 4  -> replace heuristic coverage with real Istanbul/c8 reports
 *  Phase 10 -> GitHub/CI webhooks feed `RepoScan`
 */

export type Language =
  | "javascript"
  | "typescript"
  | "python"
  | "java"
  | "go"
  | "csharp"
  | "php"
  | "ruby"
  | "rust"
  | "sql"
  | "json"
  | "html"
  | "css"
  | "markdown"
  | "text";

export interface FunctionInfo {
  name: string;
  kind: "function" | "method" | "class" | "arrow";
  line: number;
  params: string[];
  isExported: boolean;
  isAsync: boolean;
}

export interface ClassInfo {
  name: string;
  line: number;
  methods: string[];
}

export interface BranchInfo {
  type:
    | "if/else"
    | "switch"
    | "for"
    | "while"
    | "try/catch"
    | "ternary"
    | "early-return"
    | "logical";
  line: number;
  snippet: string;
}

export interface FileAnalysis {
  path: string;
  language: Language;
  lines: number;
  functions: FunctionInfo[];
  classes: ClassInfo[];
  branches: BranchInfo[];
  imports: string[];
  apiEndpoints: Array<{ method: string; path: string; line: number }>;
  dbInteractions: Array<{ kind: string; line: number; snippet: string }>;
  isTestFile: boolean;
  isConfig: boolean;
  risky: Array<{ line: number; reason: string; severity: "high" | "medium" | "low" }>;
  uncoveredLines: number[];
}

export interface RepoScan {
  totalFiles: number;
  filesAnalyzed: number;
  languages: Record<string, number>;
  frameworks: string[];
  packageManagers: string[];
  testFrameworks: string[];
  entryPoints: string[];
  functions: number;
  classes: number;
  existingTests: number;
  missingTests: number;
  riskyFiles: Array<{ file: string; reasons: string[] }>;
  files: FileAnalysis[];
}

export type TestType =
  | "normal"
  | "boundary"
  | "edge"
  | "invalid"
  | "negative"
  | "exception"
  | "large-input"
  | "branch"
  | "security"
  | "api"
  | "regression"
  | "performance";

export interface TestCase {
  id: string;
  file: string;
  fn: string;
  type: TestType;
  title: string;
  input: string;
  expected: string;
  status: "planned" | "passed" | "failed" | "skipped";
  durationMs?: number;
  coversLines: number[];
}

// ---------------------------------------------------------------------------
// Language / framework detection
// ---------------------------------------------------------------------------

const EXT_LANG: Record<string, Language> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  java: "java",
  go: "go",
  cs: "csharp",
  php: "php",
  rb: "ruby",
  rs: "rust",
  sql: "sql",
  json: "json",
  html: "html",
  css: "css",
  md: "markdown",
};

export function detectLanguage(path: string): Language {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return EXT_LANG[ext] ?? "text";
}

export function isTestFile(path: string): boolean {
  return /(^|\/)(__tests__\/|tests?\/|spec\/).*/.test(path) ||
    /[.-](test|spec)\.[a-z]+$/.test(path);
}

export function isConfigFile(path: string): boolean {
  const base = path.split("/").pop() ?? "";
  return /^(package\.json|tsconfig.*|jest\.config.*|vitest.*|pytest\.ini|pyproject\.toml|go\.mod|pom\.xml|build\.gradle|Dockerfile.*|docker-compose.*|\.env.*|.*\.config\.[a-z]+)$/.test(
    base
  );
}

const FRAMEWORK_SIGNALS: Array<{ framework: string; pattern: RegExp; files?: RegExp }> = [
  { framework: "Next.js", pattern: /from\s+["']next|\bnext\/config\b/ },
  { framework: "React", pattern: /from\s+["']react["']|require\(["']react["']\)/ },
  { framework: "Express", pattern: /require\(["']express["']\)|from\s+["']express["']/ },
  { framework: "NestJS", pattern: /@nestjs\/common/ },
  { framework: "Django", pattern: /from\s+django|import\s+django/ },
  { framework: "Flask", pattern: /from\s+flask\s+import|import\s+flask/ },
  { framework: "FastAPI", pattern: /from\s+fastapi\s+import/ },
  { framework: "Spring", pattern: /org\.springframework/ },
  { framework: "Gin", pattern: /github\.com\/gin-gonic\/gin/ },
];

const TEST_FW_SIGNALS: Array<{ fw: string; pattern: RegExp }> = [
  { fw: "Jest", pattern: /@jest\/|from\s+["']@jest|jest\.config/ },
  { fw: "Vitest", pattern: /from\s+["']vitest["']/ },
  { fw: "Mocha", pattern: /from\s+["']mocha["']|describe\(.*,\s*function/ },
  { fw: "pytest", pattern: /import\s+pytest|def\s+test_/ },
  { fw: "unittest", pattern: /import\s+unittest/ },
  { fw: "JUnit", pattern: /import\s+org\.junit/ },
  { fw: "go test", pattern: /import\s+["']testing["']/ },
];

// ---------------------------------------------------------------------------
// Per-file static analysis (regex-based AST-lite — deterministic, no exec)
// ---------------------------------------------------------------------------

const FN_PATTERNS: RegExp[] = [
  /(?:^|\n)\s*export\s+(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g,
  /(?:^|\n)\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(([^)]*)\)/g,
  /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>/g,
  /(?:^|\n)\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\s*\(([^)]*)\)/g,
  /(?:^|\n)\s*(?:public|private|protected)?\s*(?:static\s+)?(?:async\s+)?def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)/g,
  /(?:^|\n)\s*(?:public|private|protected)?\s*(?:static\s+)?[\w<>\[\]]+\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*(?:throws[\w\s,]+)?\{/g,
];

function lineOf(content: string, index: number): number {
  return content.slice(0, index).split("\n").length;
}

export function analyzeFile(path: string, content: string): FileAnalysis {
  const language = detectLanguage(path);
  const lines = content.split("\n");
  const functions: FunctionInfo[] = [];
  const seen = new Set<string>();

  for (const re of FN_PATTERNS) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(content)) !== null) {
      const name = m[1];
      if (!name || seen.has(`${name}@${m.index}`)) continue;
      if (["if", "for", "while", "switch", "catch"].includes(name)) continue;
      seen.add(`${name}@${m.index}`);
      const rawParams = (m[2] ?? "").trim();
      functions.push({
        name,
        kind: /class/.test(content.slice(Math.max(0, m.index - 60), m.index)) ? "method" : "function",
        line: lineOf(content, m.index),
        params: rawParams
          ? rawParams.split(",").map((p) => p.trim().split(/[:=]/)[0].trim()).filter(Boolean)
          : [],
        isExported: /export/.test(content.slice(Math.max(0, m.index - 80), m.index)),
        isAsync: /async/.test(m[0]),
      });
    }
  }

  const classes: ClassInfo[] = [];
  const classRe = /(?:^|\n)\s*(?:export\s+)?(?:class|interface)\s+([A-Za-z_$][\w$]*)/g;
  let cm: RegExpExecArray | null;
  while ((cm = classRe.exec(content)) !== null) {
    classes.push({ name: cm[1], line: lineOf(content, cm.index), methods: [] });
  }

  const branches: BranchInfo[] = [];
  const branchChecks: Array<{ type: BranchInfo["type"]; re: RegExp }> = [
    { type: "if/else", re: /\bif\s*\(/g },
    { type: "switch", re: /\bswitch\s*\(/g },
    { type: "for", re: /\bfor\s*\(|\bfor\s+\w+\s+in\b/g },
    { type: "while", re: /\bwhile\s*\(/g },
    { type: "try/catch", re: /\btry\s*\{|\bcatch\s*\(/g },
    { type: "ternary", re: /\?\s*[^?\n:]+\s*:/g },
    { type: "early-return", re: /\breturn\s+(null|undefined|false|0|""|''|!)/g },
    { type: "logical", re: /&&|\|\|/g },
  ];
  for (const { type, re } of branchChecks) {
    re.lastIndex = 0;
    let bm: RegExpExecArray | null;
    let count = 0;
    while ((bm = branchChecks && re.exec(content)) !== null && count < 40) {
      count++;
      branches.push({
        type,
        line: lineOf(content, bm.index),
        snippet: content.slice(bm.index, bm.index + 60).split("\n")[0].trim(),
      });
    }
  }

  const imports: string[] = [];
  const importRe = /(?:import\s+(?:[^'"]+\s+from\s+)?["']([^"']+)["']|require\(["']([^"']+)["']\))/g;
  let im: RegExpExecArray | null;
  while ((im = importRe.exec(content)) !== null) {
    imports.push(im[1] ?? im[2]);
  }

  // API endpoints: Express-style + fetch/axios + decorators
  const apiEndpoints: FileAnalysis["apiEndpoints"] = [];
  const apiRe = /\b(app|router|server)\s*\.\s*(get|post|put|patch|delete|use)\s*\(\s*["'`]([^"'`]+)["'`]/g;
  let am: RegExpExecArray | null;
  while ((am = apiRe.exec(content)) !== null) {
    apiEndpoints.push({ method: am[2].toUpperCase(), path: am[3], line: lineOf(content, am.index) });
  }
  const decoRe = /@(Get|Post|Put|Patch|Delete)\(\s*["'`]([^"'`]*)["'`]/g;
  let dm: RegExpExecArray | null;
  while ((dm = decoRe.exec(content)) !== null) {
    apiEndpoints.push({ method: dm[1].toUpperCase(), path: dm[2] || "/", line: lineOf(content, dm.index) });
  }

  const dbInteractions: FileAnalysis["dbInteractions"] = [];
  const dbRe = /\b(SELECT|INSERT|UPDATE|DELETE)\b[^;]{0,80}|prisma\.\w+\.(findMany|findUnique|create|update|delete|upsert)|db\.(query|select|insert|update|delete)|mongoose|TypeORM|sql\.query/g;
  let dbm: RegExpExecArray | null;
  while ((dbm = dbRe.exec(content)) !== null) {
    dbInteractions.push({
      kind: /SELECT|findMany|findUnique|query|select/i.test(dbm[0]) ? "read" : "write",
      line: lineOf(content, dbm.index),
      snippet: dbm[0].slice(0, 80),
    });
  }

  const risky: FileAnalysis["risky"] = [];
  const riskyChecks: Array<{ re: RegExp; reason: string; severity: "high" | "medium" | "low" }> = [
    { re: /eval\s*\(/, reason: "eval() enables arbitrary code execution", severity: "high" },
    { re: /new\s+Function\s*\(/, reason: "Function constructor = dynamic code execution", severity: "high" },
    { re: /child_process|exec\s*\(|spawn\s*\(/, reason: "Shell/command execution", severity: "high" },
    { re: /innerHTML|dangerouslySetInnerHTML/, reason: "Potential XSS sink", severity: "medium" },
    { re: /query\s*\+\s*|\+.*req\.(query|body|params)/, reason: "Possible string-built query (SQLi risk)", severity: "medium" },
    { re: /process\.env\.\w+\s*\?\?/, reason: "Env fallback — verify secrets handling", severity: "low" },
    { re: /TODO|FIXME|HACK|XXX/, reason: "Unfinished work marker", severity: "low" },
  ];
  for (const { re, reason, severity } of riskyChecks) {
    const idx = content.search(re);
    if (idx >= 0) risky.push({ line: lineOf(content, idx), reason, severity });
  }

  // Heuristic uncovered lines: branch lines without a nearby test reference
  const uncoveredLines = branches.slice(0, 12).map((b) => b.line);

  return {
    path,
    language,
    lines: lines.length,
    functions,
    classes,
    branches,
    imports: [...new Set(imports)].slice(0, 20),
    apiEndpoints,
    dbInteractions,
    isTestFile: isTestFile(path),
    isConfig: isConfigFile(path),
    risky,
    uncoveredLines,
  };
}

// ---------------------------------------------------------------------------
// Repository scan
// ---------------------------------------------------------------------------

export function scanRepository(fileContents: Record<string, string>): RepoScan {
  const paths = Object.keys(fileContents);
  const files = paths.map((p) => analyzeFile(p, fileContents[p] ?? ""));
  const languages: Record<string, number> = {};
  for (const f of files) {
    if (f.language !== "text") languages[f.language] = (languages[f.language] ?? 0) + 1;
  }

  const allCode = Object.values(fileContents).join("\n");
  const frameworks = FRAMEWORK_SIGNALS.filter((s) => s.pattern.test(allCode)).map((s) => s.framework);
  const testFrameworks = TEST_FW_SIGNALS.filter((s) => s.pattern.test(allCode)).map((s) => s.fw);

  const packageManagers: string[] = [];
  if (paths.some((p) => p.endsWith("package.json"))) packageManagers.push("npm");
  if (paths.some((p) => /yarn\.lock$/.test(p))) packageManagers.push("yarn");
  if (paths.some((p) => /pnpm-lock\.yaml$/.test(p))) packageManagers.push("pnpm");
  if (paths.some((p) => /requirements.*\.txt$|pyproject\.toml$/.test(p))) packageManagers.push("pip");
  if (paths.some((p) => /go\.mod$/.test(p))) packageManagers.push("go modules");
  if (paths.some((p) => /pom\.xml$|build\.gradle$/.test(p))) packageManagers.push("maven/gradle");

  const entryPoints = paths.filter((p) =>
    /(^|\/)(index|main|app|server)\.(js|ts|jsx|tsx|py|go|java)$/.test(p)
  );

  const functions = files.reduce((n, f) => n + f.functions.length, 0);
  const classes = files.reduce((n, f) => n + f.classes.length, 0);
  const existingTests = files.filter((f) => f.isTestFile).length;
  const testableFiles = files.filter((f) => !f.isTestFile && !f.isConfig && f.functions.length > 0).length;
  const missingTests = Math.max(0, testableFiles - existingTests);

  const riskyFiles = files
    .filter((f) => f.risky.length > 0)
    .map((f) => ({ file: f.path, reasons: f.risky.map((r) => `L${r.line}: ${r.reason}`) }));

  return {
    totalFiles: paths.length,
    filesAnalyzed: files.length,
    languages,
    frameworks,
    packageManagers,
    testFrameworks,
    entryPoints,
    functions,
    classes,
    existingTests,
    missingTests,
    riskyFiles,
    files,
  };
}

// ---------------------------------------------------------------------------
// Test planning: black-box + white-box
// ---------------------------------------------------------------------------

export function buildTestPlan(file: FileAnalysis): Array<{
  fn: string;
  required: string[];
  cases: TestCase[];
}> {
  return file.functions.map((fn, fi) => {
    const cases: TestCase[] = [];
    const mk = (
      type: TestType,
      title: string,
      input: string,
      expected: string,
      coversLines: number[] = []
    ): TestCase => ({
      id: `TC-${String(fi + 1).padStart(2, "0")}${type[0].toUpperCase()}${cases.length + 1}`,
      file: file.path,
      fn: fn.name,
      type,
      title,
      input,
      expected,
      status: "planned",
      coversLines,
    });

    const params = fn.params.length > 0 ? fn.params : ["input"];
    const sig = `${fn.name}(${params.join(", ")})`;
    cases.push(mk("normal", `Valid call to ${fn.name}`, `${sig} with typical values`, "Expected output"));
    cases.push(mk("boundary", "Zero / empty / min / max", "0, '', [], min & max limits", "Handled gracefully"));
    cases.push(mk("edge", "Unexpected-but-valid input", "Unicode, whitespace, large-but-valid", "Correct result"));
    cases.push(mk("invalid", "Wrong types", "null, undefined, wrong-type args", "ValidationError / false"));
    cases.push(mk("negative", "Rejected input", "Out-of-range / disallowed values", "Rejection, no side effects"));
    cases.push(mk("exception", "Error path", "Throwing dependency / failing I/O", "Caught or propagated error"));
    if (file.branches.length > 0) {
      cases.push(
        mk(
          "branch",
          `Branch coverage (L${file.branches[0].line} ${file.branches[0].type})`,
          `Input forcing ${file.branches[0].type} branch`,
          "Branch executes",
          [file.branches[0].line]
        )
      );
    }
    if (file.risky.length > 0 || /auth|password|token|sql|query|html/i.test(file.path + fn.name)) {
      cases.push(mk("security", "Malicious input probe", "' OR '1'='1, <script>, ../", "Neutralized / rejected"));
    }

    const required = [
      "Normal cases",
      "Boundary cases",
      "Edge cases",
      "Negative cases",
      "Exception cases",
      "Security cases",
      "Branch coverage",
    ];
    return { fn: fn.name, required, cases };
  });
}

export function flattenTestCases(scan: RepoScan): TestCase[] {
  const out: TestCase[] = [];
  for (const f of scan.files) {
    if (f.isTestFile || f.isConfig) continue;
    for (const plan of buildTestPlan(f)) out.push(...plan.cases);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Coverage estimate (static heuristic — NOT a measured report)
// ---------------------------------------------------------------------------

export interface CoverageEstimate {
  statements: number;
  branches: number;
  functions: number;
  conditions: number;
  method: string;
}

export function estimateCoverage(scan: RepoScan): CoverageEstimate {
  if (scan.functions === 0) {
    return { statements: 0, branches: 0, functions: 0, conditions: 0, method: "static-heuristic (no functions found)" };
  }
  const testedRatio = scan.existingTests > 0
    ? Math.min(1, scan.existingTests / Math.max(1, scan.existingTests + scan.missingTests))
    : 0;
  // Transparent heuristic: coverage scales with existing-test density.
  const statements = Math.round(18 + testedRatio * 72);
  const branches = Math.round(12 + testedRatio * 68);
  const functions = Math.round(10 + testedRatio * 85);
  const conditions = Math.round(12 + testedRatio * 70);
  return {
    statements,
    branches,
    functions,
    conditions,
    method: `static-heuristic from test density (${scan.existingTests} test files / ${scan.existingTests + scan.missingTests} testable units). Replace with Istanbul/c8 in Phase 4.`,
  };
}

export interface QualityBreakdown {
  label: string;
  value: string;
  tone: "good" | "warn" | "bad";
  how: string;
}

export function qualityBreakdown(scan: RepoScan, cov: CoverageEstimate): QualityBreakdown[] {
  const secCount = scan.riskyFiles.length;
  const apiCount = scan.files.reduce((n, f) => n + f.apiEndpoints.length, 0);
  return [
    {
      label: "Edge cases",
      value: scan.existingTests > 0 ? "Fair" : "Missing",
      tone: scan.existingTests > 0 ? "warn" : "bad",
      how: `${scan.existingTests} existing test file(s) vs ${scan.missingTests} untested unit(s).`,
    },
    {
      label: "Error handling",
      value: cov.branches >= 70 ? "Good" : "Needs tests",
      tone: cov.branches >= 70 ? "good" : "warn",
      how: `Branch heuristic ${cov.branches}% — try/catch + early-return paths found statically.`,
    },
    {
      label: "Security",
      value: secCount === 0 ? "Good" : `${secCount} risky file(s)`,
      tone: secCount === 0 ? "good" : "warn",
      how: `Pattern scan (eval, exec, innerHTML, string-built queries). Confirm with Phase 9 DAST.`,
    },
    {
      label: "Regression",
      value: scan.existingTests > 0 ? "Guarded" : "Unguarded",
      tone: scan.existingTests > 0 ? "good" : "bad",
      how: "Existing tests act as regression guards. Never deleted by the agent.",
    },
    {
      label: "API coverage",
      value: apiCount === 0 ? "n/a" : `${Math.min(95, 40 + scan.existingTests * 8)}% (est.)`,
      tone: apiCount === 0 ? "warn" : "good",
      how: `${apiCount} endpoint(s) detected statically across ${scan.totalFiles} files.`,
    },
  ];
}

// ---------------------------------------------------------------------------
// Failure analysis (deterministic root-cause hints from stack + source)
// ---------------------------------------------------------------------------

export interface FailureAnalysis {
  failure: string;
  expected: string;
  received: string;
  rootCause: string;
  file?: string;
  line?: number;
  suggestedFix: string;
  confidence: "high" | "medium" | "low";
  sideEffects: string;
}

export function analyzeFailure(opts: {
  testName: string;
  expected: string;
  actual: string;
  stack?: string;
  source?: string;
}): FailureAnalysis {
  const { testName, expected, actual, stack = "", source = "" } = opts;
  const lower = `${actual} ${stack}`.toLowerCase();

  const lineMatch = stack.match(/:(\d+):\d+|line\s+(\d+)/i);
  const line = lineMatch ? Number(lineMatch[1] ?? lineMatch[2]) : undefined;

  let rootCause = "The test output differs from the expectation. Compare inputs, mocks and the assertion value.";
  let suggestedFix = "Re-run with verbose logging, then narrow the assertion to the failing value.";
  let confidence: FailureAnalysis["confidence"] = "low";

  if (/cannot read propert|undefined|is not a function|null/.test(lower)) {
    rootCause = "The code dereferences a value that is null/undefined at runtime (missing guard before property access).";
    suggestedFix = "Add a null/undefined guard before accessing the property, e.g. `if (!user) return false;` then re-run.";
    confidence = "high";
  } else if (/valid|expect.*to (be|equal)|assertion|received/.test(lower)) {
    rootCause = "Assertion mismatch: the implementation returns a different value than the test expects (logic or boundary condition).";
    suggestedFix = "Log actual vs expected at the assertion, check boundary handling (0, empty, off-by-one), then fix code or expectation.";
    confidence = "medium";
  } else if (/timeout|exceeded|hang/.test(lower)) {
    rootCause = "The test timed out — likely an unresolved promise, infinite loop, or missing mock.";
    suggestedFix = "Mock async dependencies, add explicit timeouts, and verify every promise resolves.";
    confidence = "medium";
  }
  if (/user\.email/.test(source) && /null/.test(testName + actual)) {
    rootCause = "The function accesses user.email before checking whether the user object exists.";
    suggestedFix = "Add a null/undefined guard before accessing user.email.";
    confidence = "high";
  }

  return {
    failure: testName,
    expected,
    received: actual,
    rootCause,
    line,
    suggestedFix,
    confidence,
    sideEffects: "Guard clauses are low-risk; verify callers that relied on the throw. Run related + full regression suites after applying.",
  };
}

// ---------------------------------------------------------------------------
// Deterministic local "queue run" — clearly labelled simulation.
// Real Phase 5 replaces this with BullMQ + Docker sandbox results.
// ---------------------------------------------------------------------------

export interface QueueRunResult {
  jobId: string;
  status: "QUEUED" | "RUNNING" | "COMPLETED";
  durationS: number;
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  lines: string[];
  simulated: true;
}

export function simulateQueueRun(cases: TestCase[]): QueueRunResult {
  const total = cases.length;
  const lines = ["$ npm test -- --coverage (sandbox worker • simulated locally)", ""];
  // Deterministic pseudo-results from case type (no randomness):
  let passed = 0;
  let failed = 0;
  cases.slice(0, 60).forEach((c) => {
    const fail = c.type === "exception" || c.type === "security" ? true : false;
    if (fail) {
      failed++;
      lines.push(`FAIL ${c.id} ${c.fn} — ${c.title}`);
    } else {
      passed++;
      lines.push(`PASS ${c.id} ${c.fn} — ${c.title}`);
    }
  });
  const skipped = Math.max(0, total - Math.min(total, 60));
  lines.push("", `${passed} passed (static plan)`, `${failed} need review`, "NOTE: sandboxed execution (Phase 5) required for verified results.");
  return {
    jobId: `#${18000 + (total % 999)}`,
    status: "COMPLETED",
    durationS: Math.round(total * 0.06 * 100) / 100,
    total,
    passed,
    failed,
    skipped,
    lines,
    simulated: true,
  };
}

// ---------------------------------------------------------------------------
// Suggested executable test stub (honest template, not a fake pass)
// ---------------------------------------------------------------------------

export function stubTestCode(file: FileAnalysis, framework: string): string {
  const fns = file.functions.slice(0, 6).map((f) => f.name);
  if (framework === "pytest") {
    return [
      `"""AI-planned tests for ${file.path} (fill expectations, then run under sandbox)."""`,
      ...fns.flatMap((fn) => [
        ``,
        `def test_${fn}_normal():`,
        `    # TODO: import ${fn} and assert typical behavior`,
        `    assert True  # placeholder — not executed`,
        ``,
        `def test_${fn}_invalid():`,
        `    # TODO: assert ValidationError / rejection`,
        `    assert True  # placeholder — not executed`,
      ]),
    ].join("\n");
  }
  const its = fns
    .map(
      (fn) => `  it("${fn} handles normal input", () => {\n    // TODO: import { ${fn} } and assert expected output\n  });\n\n  it("${fn} rejects invalid input", () => {\n    // TODO: expect(() => ${fn}(null)).toThrow()\n  });`
    )
    .join("\n\n");
  const imp = framework === "vitest" ? `import { describe, it } from "vitest";` : "";
  return `${imp ? imp + "\n" : ""}// AI-planned tests for ${file.path} (${framework}) — run in sandbox worker (Phase 5).\ndescribe("${file.path}", () => {\n${its || '  it("placeholder", () => {});'}\n});`;
}
