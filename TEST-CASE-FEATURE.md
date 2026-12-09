# Test Case Feature – How It Works (Simple Guide)

This document explains the **Test Case / AI Testing Agent** feature in CodePilot-X in simple words.

Location in app: `/tests` page → `src/app/(app)/tests/page.tsx`

---

## 1. What is it?

When you connect a repository, the app automatically:

1. Scans your code (no execution)
2. Finds functions, branches, risks
3. Plans test cases for every function
4. Lets AI generate real test code
5. Shows a simulated run + coverage + failures
6. Creates regression guards for fixes

> Important: Steps 1-3 run **locally in browser**. Real execution in Docker sandbox is Phase 5 (future). Till then results are labelled `static plan / simulated`.

---

## 2. Simple Flow (5 steps)

```
1. Select Repo + File + Framework
        ↓
2. scanRepository() → RepoScan
   Finds: languages, frameworks, functions, classes,
   test files, risky patterns, entry points
        ↓
3. analyzeFile() + buildTestPlan() → Test Cases
   For each function creates 6-8 cases:
   normal, boundary, edge, invalid, negative,
   exception, branch, security
        ↓
4. Generate Tests (AI) OR Queue Static Plan
   A) Generate button → POST /api/tests/generate → AI → saved in DB
   B) Queue button → simulateQueueRun() → terminal-like output
        ↓
5. Coverage + Failure + Regression
   estimateCoverage() → % numbers
   analyzeFailure() → root cause + fix
   Apply Fix → creates Regression guard
```

---

## 3. Step-by-Step Explanation

### Step 1: Repository Scan
File: `src/lib/testing/agent.ts` → `scanRepository(fileContents)`

- Input: All files of repo `{ path: content }`
- For each file calls `analyzeFile()`
- Detects:
  - Language by extension: `detectLanguage()`
  - Is test file? `isTestFile()` → e.g. `*.test.js`, `__tests__/`
  - Is config? `isConfigFile()` → e.g. `package.json`
  - Frameworks by regex: React, Next.js, Express, Django, Flask, etc.
  - Test frameworks: Jest, Vitest, Mocha, pytest, JUnit
  - Package managers: npm, yarn, pip, go modules
  - Entry points: `index.js`, `main.py`, `app.py`, `server.ts`
- Output: `RepoScan { totalFiles, functions, classes, existingTests, missingTests, riskyFiles, files[] }`

Example:
```
totalFiles: 25, functions: 60, existingTests: 2, missingTests: 18
languages: { typescript: 20, javascript: 5 }
```

### Step 2: File Analysis
File: `src/lib/testing/agent.ts` → `analyzeFile(path, content)`

Uses regex (no real AST, fast + deterministic):

- **Functions:** `function foo()`, `const foo = () =>`, `def foo()`, `public void foo()`
- **Classes:** `class User`
- **Branches:** `if/else, switch, for, while, try/catch, ternary, &&, ||`
- **API endpoints:** `app.get('/users')`, `@Get('/users')`
- **DB calls:** `SELECT, prisma.user.findMany, db.query`
- **Risky:** `eval(), exec(), innerHTML, string-built SQL, TODO`
- **Imports, lines, uncoveredLines**

Shown in UI tab: `Files`

### Step 3: Test Plan (Black-box + White-box)
File: `src/lib/testing/agent.ts` → `buildTestPlan(file)` + `flattenTestCases(scan)`

For **every function**, it creates:

| Type | Meaning | Example |
|------|---------|---------|
| normal | Valid input | `login("john", "1234")` → success |
| boundary | 0, empty, min/max | `""`, `0`, `[]` |
| edge | Weird but valid | unicode, spaces |
| invalid | Wrong type | `null, undefined` |
| negative | Disallowed | out-of-range |
| exception | Error path | DB fails → throws |
| branch | Cover if/else | input forcing branch |
| security | Attack input | `' OR '1'='1`, `<script>` |

Each case:
```ts
{
  id: "TC-01N1",
  file: "src/auth.js",
  fn: "login",
  type: "normal",
  title: "Valid call to login",
  input: "login(user, pass)",
  expected: "Expected output",
  status: "planned" // planned | passed | failed | skipped
}
```

Shown in UI tab: `Test Cases` with search + filter (black-box, white-box, security, api, regression, performance).

### Step 4A: AI Generate Tests (Real code)
UI button: `Generate Tests`
File: `src/app/(app)/tests/page.tsx` → `generate()`

1. Calls backend: `POST /api/tests/generate { repositoryId, file, framework }`
2. Backend file: `server/routes/tests.ts` → finds file content from DB → calls `generateTests()` in `server/lib/ai.ts`
3. AI prompt: `Generate comprehensive jest tests... Return ONLY JSON { code, testCount, testNames }`
4. Saves to DB table `testRuns` → returns code
5. Frontend shows code in `CodeBlock` + adds to `Test Runs` history
6. If AI fails (502/truncated): falls back to local `stubTestCode()` template, never fake a pass.

Supported frameworks: `jest, vitest, mocha, pytest`

Stub example (jest):
```js
// AI-planned tests for src/auth.js (jest) — run in sandbox worker (Phase 5).
describe("src/auth.js", () => {
  it("login handles normal input", () => {
    // TODO: import { login } and assert expected output
  });
});
```

### Step 4B: Queue Static Plan (Simulated Run)
UI button: `Queue Static Plan` / `Run Plan`
File: `src/lib/testing/agent.ts` → `simulateQueueRun(cases)`

- Takes up to 60 planned cases
- Deterministic rule (no random):
  - `exception` or `security` type → `FAIL / need review`
  - all others → `PASS (static plan)`
- Shows terminal lines:
```
$ npm test -- --coverage (sandbox worker • simulated locally)
PASS TC-01N1 login — Valid call
FAIL TC-01E6 login — Error path
2 passed (static plan), 1 need review
NOTE: sandboxed execution (Phase 5) required for verified results.
```
- Failed ones auto-go to `Failures` tab for analysis.

### Step 5: Coverage, Failures, Regression

**Coverage:** `estimateCoverage(scan)`
- Not measured, estimated from test density:
```
testedRatio = existingTests / (existingTests + missingTests)
statements = 18 + testedRatio*72
branches = 12 + testedRatio*68
```
- UI tab: `Coverage` + `qualityBreakdown()` (Edge, Error, Security, Regression, API).

**Failure Analyzer:** `analyzeFailure({ testName, expected, actual, stack, source })`
- Pattern match:
  - `undefined / null / not a function` → missing null guard → High confidence
  - `assertion / received` → boundary bug → Medium
  - `timeout / hang` → unresolved promise → Medium
- Returns: `{ failure, expected, received, rootCause, suggestedFix, confidence, sideEffects }`
- UI tab: `Failures` → buttons: `Review Fix`, `Apply Fix → Regression`, `Ignore`

**Regression Guards:**
- Every accepted fix creates `TC-R092, TC-R093...` with `status: passing`
- Never auto-deleted, never auto-applied to prod code.
- UI tab: `Regression`
- Settings tab gates: `branch coverage %` + `block merges on regression failures`.

Other tabs:
- `Overview`: files, functions, languages, frameworks
- `Security`: risky files (`eval, exec, innerHTML`) + persisted findings from `GET /security`
- `Performance`: only static hints (loops, DB calls) — real numbers Phase 11
- `AI Chat`: asks AI with scan context: `Repo X: 25 files, 60 functions...`
- `Settings`: saves `branchGate`, `genLimit` to localStorage

---

## 4. Key Files

```
src/lib/testing/agent.ts        → All static logic: scan, analyze, plan, coverage, failure, simulate, stub
src/app/(app)/tests/page.tsx    → Full UI: 11 tabs, generate, queue, chat, settings
server/routes/tests.ts          → API: GET runs, POST /generate (AI), POST /, DELETE /:id
server/lib/ai.ts → generateTests() → Calls LLM, parses JSON, salvages code, throws honest error if truncated
src/lib/schema.ts → testRuns table → id, repositoryId, file, framework, totalTests, passed, failed, generatedCode
```

API endpoints:
```
GET  /api/tests/repository/:repositoryId → list runs
GET  /api/tests/:id                      → single run
POST /api/tests/generate { repositoryId, file, framework } → AI generate + save
POST /api/tests/                         → manual save run
DELETE /api/tests/:id                    → delete run
```

---

## 5. Example: From Code to Test Case

Input file `src/math.js`:
```js
export function add(a, b) {
  if (!a || !b) return 0;
  return a + b;
}
```

Scan finds:
- functions: [`add(a,b)`], branches: [`if/else L2`]

Plan creates:
- TC-01N1 normal: `add(2,3)` → `5`
- TC-01B2 boundary: `add(0,0)` → `Handled gracefully`
- TC-01I4 invalid: `add(null, undefined)` → `ValidationError`
- TC-01B7 branch: `Branch L2 if/else` → `Branch executes`

Generate → AI returns `describe("src/math.js"...)` code → saved.

Queue → terminal shows PASS/FAIL → coverage ~ e.g. `statements 32%` → failure analysis if any.

---

## 6. What is NOT real yet (honest limits)

- No code is executed now — all PASS/FAIL are `simulated`.
- Coverage is `static-heuristic`, not Istanbul/c8 (Phase 4).
- Sandbox Docker + BullMQ queue = Phase 5.
- DAST security = Phase 9, load perf = Phase 11, CI webhooks = Phase 10.
- Fixes are staged for review, never auto-push to prod.

This honesty is intentional — UI always says `simulated locally — sandbox worker required`.
