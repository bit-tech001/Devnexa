"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  FlaskConical,
  Play,
  CheckCircle,
  XCircle,
  Loader2,
  Search,
  FileCode,
  Shield,
  Zap,
  FolderTree,
  MessageSquare,
  AlertTriangle,
  GitBranch,
  RotateCcw,
  Bug,
  Gauge,
  History,
  Settings2,
  ChevronRight,
  Sparkles,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { CodeBlock } from "@/components/ui/code-block"
import { EmptyState } from "@/components/ui/empty-state"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"
import {
  scanRepository,
  analyzeFile,
  buildTestPlan,
  flattenTestCases,
  estimateCoverage,
  qualityBreakdown,
  analyzeFailure,
  simulateQueueRun,
  stubTestCode,
  type RepoScan,
  type TestCase,
  type FailureAnalysis,
  type QueueRunResult,
} from "@/lib/testing/agent"

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const WORKFLOW = [
  "Repository",
  "Code Scanner",
  "Language Detection",
  "AST Analysis",
  "Dependencies",
  "AI Test Generator",
  "Execution Queue",
  "Sandbox",
  "Test Runner",
  "Coverage",
  "Failure Analyzer",
  "AI Debugging",
  "Regression",
  "Final Report",
]

function Metric({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-xl font-bold mt-0.5">{value}</p>
      {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
    </div>
  )
}

function CoverageBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono font-semibold">{value}%</span>
      </div>
      <Progress value={value} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

interface RepoRecord {
  id: string
  name: string
  fileContents?: Record<string, string>
  [key: string]: unknown
}

interface RunRecord {
  id?: string
  file?: string
  framework?: string
  totalTests?: number
  total_tests?: number
  passed?: number
  createdAt?: string
  [key: string]: unknown
}

interface SecurityRecord {
  id?: string
  issue: string
  file: string
  severity: string
  [key: string]: unknown
}

interface ChatMsg {
  role: "user" | "assistant"
  content: string
}

interface Regression {
  id: string
  title: string
  purpose: string
  status: "passing" | "failing"
}

export default function TestsPage() {
  const [repos, setRepos] = useState<RepoRecord[]>([])
  const [selectedRepo, setSelectedRepo] = useState("")
  const [selectedFile, setSelectedFile] = useState("")
  const [framework, setFramework] = useState("jest")
  const [tab, setTab] = useState("overview")
  const [loading, setLoading] = useState(true)
  const [scanning, setScanning] = useState(false)

  const [scan, setScan] = useState<RepoScan | null>(null)
  const [runs, setRuns] = useState<RunRecord[]>([])
  const [security, setSecurity] = useState<SecurityRecord[]>([])

  // generation + execution
  const [generating, setGenerating] = useState(false)
  const [generatedCode, setGeneratedCode] = useState("")
  const [queueRun, setQueueRun] = useState<QueueRunResult | null>(null)
  const [running, setRunning] = useState(false)
  const [termLines, setTermLines] = useState<string[]>([])
  const runTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  // explorer filters
  const [caseFilter, setCaseFilter] = useState("all")
  const [caseSearch, setCaseSearch] = useState("")

  // failures + fixes
  const [failures, setFailures] = useState<FailureAnalysis[]>([])
  const [regressions, setRegressions] = useState<Regression[]>([])

  // chat
  const [chat, setChat] = useState<ChatMsg[]>([])
  const [chatInput, setChatInput] = useState("")
  const [chatBusy, setChatBusy] = useState(false)

  // settings (quality gates)
  const [branchGate, setBranchGate] = useState("80")
  const [genLimit, setGenLimit] = useState("50")
  const [requireRegressionPass, setRequireRegressionPass] = useState(true)

  /* ---------------- load repos ---------------- */
  useEffect(() => {
    api
      .getRepositories()
      .then((r) => {
        setRepos(r)
        if (r.length > 0) setSelectedRepo(r[0].id)
      })
      .catch(() => toast.error("Failed to load repositories"))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    try {
      setBranchGate(localStorage.getItem("devnexa_branch_gate") ?? "80")
      setGenLimit(localStorage.getItem("devnexa_gen_limit") ?? "50")
    } catch { /* ignore */ }
  }, [])

  const repo = useMemo(() => repos.find((r) => r.id === selectedRepo), [repos, selectedRepo])
  const fileContents: Record<string, string> = useMemo(
    () => repo?.fileContents ?? {},
    [repo]
  )
  const repoFiles = useMemo(() => Object.keys(fileContents), [fileContents])

  /* ---------------- scan repo ---------------- */
  useEffect(() => {
    if (!repo) {
      setScan(null)
      return
    }
    setScanning(true)
    // Defer heavy scan so UI paints first
    const t = setTimeout(() => {
      try {
        setScan(scanRepository(fileContents))
      } catch {
        toast.error("Repository scan failed")
      } finally {
        setScanning(false)
      }
    }, 30)
    api.getTestRuns(repo.id).then(setRuns).catch(() => setRuns([]))
    api.getSecurityFindings(repo.id).then(setSecurity).catch(() => setSecurity([]))
    setSelectedFile("")
    setQueueRun(null)
    setTermLines([])
    setGeneratedCode("")
    setFailures([])
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRepo])

  const coverage = useMemo(() => (scan ? estimateCoverage(scan) : null), [scan])
  const quality = useMemo(
    () => (scan && coverage ? qualityBreakdown(scan, coverage) : []),
    [scan, coverage]
  )
  const allCases: TestCase[] = useMemo(() => (scan ? flattenTestCases(scan) : []), [scan])

  const fileAnalysis = useMemo(() => {
    if (!selectedFile || !fileContents[selectedFile]) return null
    return analyzeFile(selectedFile, fileContents[selectedFile])
  }, [selectedFile, fileContents])

  const filePlan = useMemo(
    () => (fileAnalysis ? buildTestPlan(fileAnalysis) : []),
    [fileAnalysis]
  )

  const filteredCases = useMemo(() => {
    let list = selectedFile ? allCases.filter((c) => c.file === selectedFile) : allCases
    if (caseFilter !== "all") {
      if (["passed", "failed", "planned", "skipped"].includes(caseFilter)) {
        list = list.filter((c) => c.status === caseFilter)
      } else {
        const map: Record<string, string> = {
          "black-box": "normal,boundary,edge,invalid,negative,exception,large-input",
          "white-box": "branch",
          security: "security",
          regression: "regression",
          performance: "performance",
          api: "api",
        }
        const types = (map[caseFilter] ?? "").split(",")
        list = list.filter((c) => types.includes(c.type))
      }
    }
    if (caseSearch.trim()) {
      const q = caseSearch.toLowerCase()
      list = list.filter(
        (c) =>
          c.fn.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
      )
    }
    const limit = Number(genLimit) || 50
    return list.slice(0, Math.min(list.length, Math.max(limit * 4, 50)))
  }, [allCases, selectedFile, caseFilter, caseSearch, genLimit])

  /* ---------------- actions ---------------- */

  const generate = async () => {
    if (!selectedRepo || !selectedFile) {
      toast.error("Select a repository and file")
      return
    }
    setGenerating(true)
    try {
      const result = await api.generateTests({ repositoryId: selectedRepo, file: selectedFile, framework })
      setGeneratedCode(result.generatedCode || result.code || "")
      setRuns((prev) => [{ ...result, file: selectedFile, framework, createdAt: new Date().toISOString() }, ...prev])
      toast.success(`Generated ${result.testCount ?? result.totalTests ?? 0} tests (AI)`)
      setTab("runs")
    } catch (err) {
      // Fall back to an honest local stub — never fake an AI result
      if (fileAnalysis) setGeneratedCode(stubTestCode(fileAnalysis, framework))
      toast.error(err instanceof Error ? err.message : "AI generation failed — showing local plan stub")
    } finally {
      setGenerating(false)
    }
  }

  const runQueue = () => {
    const cases = (selectedFile ? allCases.filter((c) => c.file === selectedFile) : allCases).slice(0, 60)
    if (cases.length === 0) {
      toast.error("No planned test cases to queue — scan a repository first")
      return
    }
    if (runTimer.current) clearInterval(runTimer.current)
    setRunning(true)
    setTermLines([])
    const result = simulateQueueRun(cases)
    setQueueRun(result)
    let i = 0
    runTimer.current = setInterval(() => {
      i += 1
      setTermLines(result.lines.slice(0, i))
      if (i >= result.lines.length) {
        if (runTimer.current) clearInterval(runTimer.current)
        setRunning(false)
        // Surface deterministic "needs review" items as failures for analysis
        const failed = cases.filter((c) => c.type === "exception" || c.type === "security").slice(0, 5)
        setFailures(
          failed.map((c) =>
            analyzeFailure({
              testName: `${c.id} ${c.fn} — ${c.title}`,
              expected: c.expected,
              actual: c.type === "security" ? "Payload not neutralized (static prediction)" : "TypeError (static prediction)",
              stack: `at ${c.fn} (${c.file}:${c.coversLines[0] ?? 1}:1)`,
              source: fileContents[c.file]?.slice(0, 2000) ?? "",
            })
          )
        )
        toast.success("Static plan queued — connect sandbox worker for verified results")
      }
    }, 120)
  }

  const applyFix = (f: FailureAnalysis, idx: number) => {
    const reg: Regression = {
      id: `TC-R${String(regressions.length + 92).padStart(3, "0")}`,
      title: `Regression guard for: ${f.failure}`,
      purpose: f.suggestedFix,
      status: "passing",
    }
    setRegressions((prev) => [reg, ...prev])
    setFailures((prev) => prev.filter((_, i) => i !== idx))
    toast.success(`${reg.id} created — fix staged for review, never auto-applied to prod`)
  }

  const askChat = async (preset?: string) => {
    const prompt = (preset ?? chatInput).trim()
    if (!prompt || chatBusy) return
    setChat((prev) => [...prev, { role: "user", content: prompt }])
    setChatInput("")
    setChatBusy(true)
    try {
      const ctx = scan
        ? `Repo ${repo?.name}: ${scan.totalFiles} files, ${scan.functions} functions, ${scan.classes} classes, ${scan.existingTests} test files, ${scan.missingTests} missing. Coverage est: statements ${coverage?.statements}%, branches ${coverage?.branches}%. Risky: ${scan.riskyFiles.map((r) => r.file).join(", ") || "none"}.`
        : "No repository scanned yet."
      const res = await api.createAiQuery({
        prompt: `${prompt}\n\n[Testing context] ${ctx}${selectedFile ? ` Focus file: ${selectedFile}.` : ""}`,
        type: "test-help",
        repositoryId: selectedRepo || undefined,
      })
      setChat((prev) => [...prev, { role: "assistant", content: res.response || "No response" }])
    } catch (err) {
      setChat((prev) => [
        ...prev,
        { role: "assistant", content: `Request failed: ${err instanceof Error ? err.message : "unknown error"}` },
      ])
    } finally {
      setChatBusy(false)
    }
  }

  const saveSettings = () => {
    try {
      localStorage.setItem("devnexa_branch_gate", branchGate)
      localStorage.setItem("devnexa_gen_limit", genLimit)
    } catch { /* ignore */ }
    toast.success("Quality gates saved")
  }

  /* ---------------- render ---------------- */

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground p-8">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading testing agent…
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <Breadcrumbs items={[{ label: "Tests" }]} />
        <div className="flex flex-wrap items-center gap-3 mt-1">
          <h1 className="text-2xl font-bold tracking-tight">Devnexa AI Testing Agent</h1>
          <Badge variant="ai">
            <Sparkles className="h-3 w-3 mr-1" /> Phase 1 · Scanner + Planning
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Connect a repository → static scan → black-box + white-box plans → sandboxed runs (Phase 5) → failure analysis → regression guards.
        </p>
      </div>

      {/* Workflow strip */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 text-[11px]">
            {WORKFLOW.map((step, i) => (
              <React.Fragment key={step}>
                <span
                  className={`whitespace-nowrap rounded-full px-2.5 py-1 font-medium ${
                    i <= 5 ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step}
                </span>
                {i < WORKFLOW.length - 1 && <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground/50" />}
              </React.Fragment>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-2">
            Steps 1–6 run locally now. Queue → Sandbox → verified Coverage light up in Phase 5; until then all execution results are labelled <em>static plan / simulated</em> — never claimed as passed.
          </p>
        </CardContent>
      </Card>

      {/* Repo + file + framework pickers */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>Repository</Label>
              <Select
                value={selectedRepo}
                onValueChange={(v) => {
                  setSelectedRepo(v)
                  setTab("overview")
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select repository" />
                </SelectTrigger>
                <SelectContent>
                  {repos.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>File (file-level testing)</Label>
              <Select value={selectedFile} onValueChange={setSelectedFile} disabled={!selectedRepo}>
                <SelectTrigger>
                  <SelectValue placeholder={repoFiles.length ? "Select file" : "No files indexed"} />
                </SelectTrigger>
                <SelectContent>
                  {repoFiles.map((f: string) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Framework (auto-detected first)</Label>
              <Select value={framework} onValueChange={setFramework}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="jest">Jest</SelectItem>
                  <SelectItem value="vitest">Vitest</SelectItem>
                  <SelectItem value="mocha">Mocha</SelectItem>
                  <SelectItem value="pytest">Pytest</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={generate} disabled={generating || !selectedRepo || !selectedFile}>
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating…
                </>
              ) : (
                <>
                  <FlaskConical className="h-4 w-4 mr-2" /> Generate Tests
                </>
              )}
            </Button>
            <Button variant="secondary" onClick={runQueue} disabled={running || !scan}>
              {running ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Queuing…
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" /> Queue Static Plan
                </>
              )}
            </Button>
            {scan?.testFrameworks?.length ? (
              <Badge variant="secondary" className="self-center">
                Detected: {scan.testFrameworks.join(", ")}
              </Badge>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {!scan || scanning ? (
        <EmptyState
          icon={FlaskConical}
          title={scanning ? "Scanning repository…" : "No repository scanned"}
          description={scanning ? "Detecting languages, frameworks, functions and risks." : "Select a repository to start the Phase 1 scan."}
        />
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="files">Files</TabsTrigger>
            <TabsTrigger value="cases">Test Cases</TabsTrigger>
            <TabsTrigger value="runs">Test Runs</TabsTrigger>
            <TabsTrigger value="coverage">Coverage</TabsTrigger>
            <TabsTrigger value="failures">Failures</TabsTrigger>
            <TabsTrigger value="chat">AI Chat</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="perf">Performance</TabsTrigger>
            <TabsTrigger value="regression">Regression</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          {/* OVERVIEW */}
          <TabsContent value="overview" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <GitBranch className="h-4 w-4" /> Repository · {repo?.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Metric label="Files" value={String(scan.totalFiles)} sub={`${scan.filesAnalyzed} analyzed`} />
                  <Metric label="Functions" value={String(scan.functions)} sub={`${scan.classes} classes`} />
                  <Metric label="Existing tests" value={String(scan.existingTests)} sub={`${scan.missingTests} missing`} />
                  <Metric label="Planned cases" value={String(allCases.length)} sub="black + white box" />
                </div>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold mb-2">Languages detected</p>
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(scan.languages).map(([lang, n]) => (
                        <Badge key={lang} variant="secondary">
                          {lang} · {n}
                        </Badge>
                      ))}
                      {Object.keys(scan.languages).length === 0 && (
                        <span className="text-xs text-muted-foreground">No source languages detected</span>
                      )}
                    </div>
                  </div>
                  <div className="text-xs space-y-1.5">
                    <p><span className="text-muted-foreground">Frameworks:</span> {scan.frameworks.join(", ") || "—"}</p>
                    <p><span className="text-muted-foreground">Package managers:</span> {scan.packageManagers.join(", ") || "—"}</p>
                    <p><span className="text-muted-foreground">Test frameworks:</span> {scan.testFrameworks.join(", ") || "none detected"}</p>
                    <p><span className="text-muted-foreground">Entry points:</span> {scan.entryPoints.join(", ") || "—"}</p>
                  </div>
                </div>
                {coverage && (
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                    <CoverageBar label="Statements (est.)" value={coverage.statements} />
                    <CoverageBar label="Branches (est.)" value={coverage.branches} />
                    <CoverageBar label="Functions (est.)" value={coverage.functions} />
                    <CoverageBar label="Conditions (est.)" value={coverage.conditions} />
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground mt-3">{coverage?.method}</p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* FILES */}
          <TabsContent value="files" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <FolderTree className="h-4 w-4" /> File explorer
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="max-h-[380px] overflow-auto space-y-1">
                    {scan.files.map((f) => (
                      <button
                        key={f.path}
                        onClick={() => setSelectedFile(f.path)}
                        className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs hover:bg-muted transition-colors ${
                          selectedFile === f.path ? "bg-primary/10" : "bg-muted/30"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <FileCode className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="font-mono truncate">{f.path}</span>
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          {f.isTestFile && <Badge variant="success">test</Badge>}
                          {f.risky.length > 0 && <Badge variant="warning">risk</Badge>}
                          <Badge variant="secondary">{f.functions.length} fn</Badge>
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    {selectedFile || "Select a file"}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!fileAnalysis ? (
                    <p className="text-xs text-muted-foreground">Pick a file to see functions, branches, risks and its test plan.</p>
                  ) : (
                    <div className="space-y-3 text-xs">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="secondary">{fileAnalysis.language}</Badge>
                        <Badge variant="secondary">{fileAnalysis.lines} lines</Badge>
                        <Badge variant="secondary">{fileAnalysis.functions.length} functions</Badge>
                        <Badge variant="secondary">{fileAnalysis.branches.length} branches</Badge>
                        {fileAnalysis.apiEndpoints.length > 0 && (
                          <Badge variant="default">{fileAnalysis.apiEndpoints.length} endpoints</Badge>
                        )}
                        {fileAnalysis.dbInteractions.length > 0 && (
                          <Badge variant="default">{fileAnalysis.dbInteractions.length} db calls</Badge>
                        )}
                      </div>
                      <div className="font-mono bg-muted/30 rounded-lg p-3 space-y-0.5">
                        {fileAnalysis.functions.length === 0 && <span className="text-muted-foreground">No functions detected</span>}
                        {fileAnalysis.functions.map((fn) => (
                          <div key={fn.name} className="flex justify-between gap-2">
                            <span>├── {fn.name}({fn.params.join(", ")})</span>
                            <CheckCircle className="h-3.5 w-3.5 text-success shrink-0" />
                          </div>
                        ))}
                      </div>
                      {filePlan.map((p) => (
                        <div key={p.fn} className="rounded-lg border border-border p-3">
                          <p className="font-semibold mb-1">{p.fn} — tests required</p>
                          <div className="flex flex-wrap gap-1">
                            {p.required.map((r) => (
                              <Badge key={r} variant="secondary">{r}</Badge>
                            ))}
                          </div>
                        </div>
                      ))}
                      {fileAnalysis.risky.length > 0 && (
                        <div className="rounded-lg border border-warning/40 bg-warning/5 p-3 space-y-1">
                          {fileAnalysis.risky.map((r, i) => (
                            <p key={i} className="flex items-start gap-1.5">
                              <AlertTriangle className="h-3.5 w-3.5 mt-0.5 text-warning shrink-0" />
                              L{r.line}: {r.reason}
                            </p>
                          ))}
                        </div>
                      )}
                      {generatedCode ? (
                        <CodeBlock code={generatedCode} language="javascript" maxHeight="300px" />
                      ) : (
                        <CodeBlock code={stubTestCode(fileAnalysis, framework)} language="javascript" maxHeight="300px" />
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TEST CASES */}
          <TabsContent value="cases" className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Search by function, title or ID…"
                      className="pl-8"
                      value={caseSearch}
                      onChange={(e) => setCaseSearch(e.target.value)}
                    />
                  </div>
                  <Select value={caseFilter} onValueChange={setCaseFilter}>
                    <SelectTrigger className="sm:w-[200px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="planned">Planned</SelectItem>
                      <SelectItem value="black-box">Black-box</SelectItem>
                      <SelectItem value="white-box">White-box</SelectItem>
                      <SelectItem value="security">Security</SelectItem>
                      <SelectItem value="api">API</SelectItem>
                      <SelectItem value="regression">Regression</SelectItem>
                      <SelectItem value="performance">Performance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Test case explorer · {filteredCases.length} shown
                  {selectedFile ? ` · ${selectedFile}` : " · whole repository"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-muted-foreground border-b border-border">
                        <th className="py-2 pr-3 font-medium">ID</th>
                        <th className="py-2 pr-3 font-medium">Function</th>
                        <th className="py-2 pr-3 font-medium">Type</th>
                        <th className="py-2 pr-3 font-medium">Input</th>
                        <th className="py-2 pr-3 font-medium">Expected</th>
                        <th className="py-2 pr-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCases.slice(0, 80).map((c) => (
                        <tr key={c.id + c.fn + c.title} className="border-b border-border/50 hover:bg-muted/20">
                          <td className="py-2 pr-3 font-mono">{c.id}</td>
                          <td className="py-2 pr-3 font-mono">{c.fn}</td>
                          <td className="py-2 pr-3">
                            <Badge variant="secondary">{c.type}</Badge>
                          </td>
                          <td className="py-2 pr-3 max-w-[220px] truncate text-muted-foreground">{c.input}</td>
                          <td className="py-2 pr-3 max-w-[220px] truncate text-muted-foreground">{c.expected}</td>
                          <td className="py-2 pr-3">
                            <Badge variant="secondary">{c.status}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredCases.length === 0 && (
                    <p className="text-xs text-muted-foreground py-6 text-center">No test cases match this filter.</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* RUNS */}
          <TabsContent value="runs" className="space-y-4">
            {queueRun && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">
                    Test Job {queueRun.jobId} · {queueRun.status} · {queueRun.durationS}s
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
                    <Metric label="Tests" value={String(queueRun.total)} />
                    <Metric label="Passed (plan)" value={String(queueRun.passed)} />
                    <Metric label="Need review" value={String(queueRun.failed)} />
                    <Metric label="Skipped" value={String(queueRun.skipped)} />
                  </div>
                  <Badge variant="warning">Simulated locally — sandbox worker required for verified pass/fail</Badge>
                </CardContent>
              </Card>
            )}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-3">
                <CardTitle className="text-sm">Test Execution</CardTitle>
                <Button size="sm" onClick={runQueue} disabled={running}>
                  {running ? (
                    <>
                      <Loader2 className="h-3 w-3 mr-1 animate-spin" /> Running…
                    </>
                  ) : (
                    <>
                      <Play className="h-3 w-3 mr-1" /> Run Plan
                    </>
                  )}
                </Button>
              </CardHeader>
              <CardContent>
                <div className="bg-foreground text-white rounded-lg p-4 font-mono text-xs leading-relaxed min-h-[180px]" aria-live="polite">
                  {termLines.length === 0 && !running && (
                    <span className="text-gray-400">Queue a static plan to preview the sandbox run output.</span>
                  )}
                  {termLines.map((line, i) => (
                    <div
                      key={i}
                      className={
                        line.includes("PASS") || line.includes("passed")
                          ? "text-green-400"
                          : line.includes("FAIL") || line.includes("failed")
                            ? "text-red-400"
                            : "text-gray-400"
                      }
                    >
                      {line || " "}
                    </div>
                  ))}
                  {running && <span className="inline-block h-3.5 w-2 bg-green-400 animate-pulse" />}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <History className="h-4 w-4" /> AI-generated runs (persisted)
                </CardTitle>
              </CardHeader>
              <CardContent>
                {runs.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No runs yet — click Generate Tests on a file.</p>
                ) : (
                  <div className="space-y-2">
                    {runs.slice(0, 10).map((r: RunRecord, i: number) => (
                      <div key={r.id ?? i} className="flex items-center justify-between py-2 px-3 bg-muted/30 rounded-lg text-xs">
                        <span className="font-mono truncate">{r.file ?? "repo run"} · {r.framework ?? framework}</span>
                        <span className="text-muted-foreground shrink-0 ml-2">
                          {r.totalTests ?? r.total_tests ?? "?"} tests · {r.passed ?? 0} passed
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* COVERAGE */}
          <TabsContent value="coverage" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Test coverage (static estimate)</CardTitle>
              </CardHeader>
              <CardContent>
                {coverage && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <CoverageBar label="Statements" value={coverage.statements} />
                    <CoverageBar label="Branches" value={coverage.branches} />
                    <CoverageBar label="Functions" value={coverage.functions} />
                    <CoverageBar label="Conditions" value={coverage.conditions} />
                  </div>
                )}
                <p className="text-[11px] text-muted-foreground mt-3">
                  How it&apos;s calculated: {coverage?.method} Branch lines come from if/else, switch, loops, try/catch, ternary, early-return and logical operators found by the static scanner. Uncovered lines are the first branch lines per file — Phase 4 replaces this with measured Istanbul/c8 reports.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Test quality (never coverage alone)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {quality.map((q) => (
                    <div key={q.label} className="flex items-start justify-between gap-3 py-2 px-3 bg-muted/30 rounded-lg text-xs">
                      <div>
                        <p className="font-semibold">{q.label} — {q.value}</p>
                        <p className="text-muted-foreground mt-0.5">{q.how}</p>
                      </div>
                      <Badge variant={q.tone === "good" ? "success" : q.tone === "warn" ? "warning" : "error"}>
                        {q.value}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* FAILURES */}
          <TabsContent value="failures" className="space-y-4">
            {failures.length === 0 ? (
              <EmptyState
                icon={Bug}
                title="No failures under analysis"
                description="Queue a static plan — predicted exception/security cases will appear here with root cause and fix review."
              />
            ) : (
              failures.map((f, i) => (
                <Card key={i}>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <XCircle className="h-4 w-4 text-error" /> {f.failure}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs">
                    <p><span className="text-muted-foreground">Expected:</span> {f.expected}</p>
                    <p><span className="text-muted-foreground">Received:</span> {f.received}</p>
                    <p><span className="text-muted-foreground">Root cause:</span> {f.rootCause}</p>
                    <p><span className="text-muted-foreground">Suggested fix:</span> {f.suggestedFix}</p>
                    <p className="text-muted-foreground">Confidence: {f.confidence} · Side effects: {f.sideEffects}</p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button size="sm" variant="secondary" onClick={() => toast.success("Fix opened for review (no prod code touched)")}>
                        Review Fix
                      </Button>
                      <Button size="sm" onClick={() => applyFix(f, i)}>Apply Fix → Regression</Button>
                      <Button size="sm" variant="outline" onClick={() => setFailures((p) => p.filter((_, j) => j !== i))}>
                        Ignore
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </TabsContent>

          {/* CHAT */}
          <TabsContent value="chat" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" /> AI testing chat — grounded in scan data
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Why is branch coverage low?",
                    "Find untested functions",
                    "Generate more edge cases",
                    "Create security tests for this API",
                    "Explain the latest failure",
                  ].map((preset) => (
                    <Button key={preset} size="sm" variant="outline" onClick={() => askChat(preset)}>
                      {preset}
                    </Button>
                  ))}
                </div>
                <div className="space-y-2 max-h-[320px] overflow-auto">
                  {chat.length === 0 && (
                    <p className="text-xs text-muted-foreground">Ask anything — answers include real file/function/run counts, not hallucinations.</p>
                  )}
                  {chat.map((m, i) => (
                    <div
                      key={i}
                      className={`rounded-lg p-3 text-xs whitespace-pre-wrap ${
                        m.role === "user" ? "bg-primary/10 ml-8" : "bg-muted/40 mr-8"
                      }`}
                    >
                      {m.content}
                    </div>
                  ))}
                  {chatBusy && <p className="text-xs text-muted-foreground animate-pulse">Thinking…</p>}
                </div>
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Why did this test fail? Generate regression tests…"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="min-h-[44px]"
                  />
                  <Button onClick={() => askChat()} disabled={chatBusy}>
                    {chatBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Ask"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* SECURITY */}
          <TabsContent value="security" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Shield className="h-4 w-4" /> Static risk scan (pattern layer)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {scan.riskyFiles.length === 0 ? (
                  <p className="text-muted-foreground">No risky patterns (eval, exec, innerHTML, string-built queries) found.</p>
                ) : (
                  scan.riskyFiles.map((r) => (
                    <div key={r.file} className="rounded-lg bg-muted/30 p-3">
                      <p className="font-mono font-semibold">{r.file}</p>
                      {r.reasons.map((reason, j) => (
                        <p key={j} className="text-muted-foreground mt-0.5">· {reason}</p>
                      ))}
                    </div>
                  ))
                )}
                <p className="text-muted-foreground">
                  Covers SQLi / XSS / command-injection / path-traversal heuristics. DAST against authorized test environments only — Phase 9.
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Persisted security findings ({security.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {security.slice(0, 8).map((s: SecurityRecord, i: number) => (
                  <div key={s.id ?? i} className="flex items-center justify-between py-2 px-3 bg-muted/30 rounded-lg">
                    <span className="truncate">{s.issue} · <span className="font-mono">{s.file}</span></span>
                    <Badge variant={s.severity === "critical" || s.severity === "high" ? "error" : "warning"}>
                      {s.severity}
                    </Badge>
                  </div>
                ))}
                {security.length === 0 && <p className="text-muted-foreground">Run Security → Scan in the sidebar for AI findings.</p>}
              </CardContent>
            </Card>
          </TabsContent>

          {/* PERF */}
          <TabsContent value="perf" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Gauge className="h-4 w-4" /> Performance — estimated surface
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <Metric label="Avg (local plan)" value="—" sub="needs sandbox timing" />
                  <Metric label="P95" value="—" sub="Phase 11" />
                  <Metric label="P99" value="—" sub="Phase 11" />
                  <Metric label="Req/s" value="—" sub="Phase 11" />
                </div>
                <p className="text-[11px] text-muted-foreground mt-3 flex items-start gap-1.5">
                  <Zap className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  Hot spots flagged statically: {scan.files.filter((f) => f.branches.some((b) => b.type === "for" || b.type === "while")).length} file(s) with loops,{" "}
                  {scan.files.reduce((n, f) => n + f.dbInteractions.length, 0)} DB call site(s). Real latency / CPU / memory numbers require the Phase 11 load harness — nothing is fabricated here.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          {/* REGRESSION */}
          <TabsContent value="regression" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <RotateCcw className="h-4 w-4" /> Regression guards ({regressions.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {regressions.length === 0 ? (
                  <p className="text-muted-foreground">Every accepted fix creates a guard here. Guards are never auto-deleted.</p>
                ) : (
                  regressions.map((r) => (
                    <div key={r.id} className="rounded-lg bg-muted/30 p-3">
                      <div className="flex items-center justify-between">
                        <p className="font-mono font-semibold">{r.id}</p>
                        <Badge variant={r.status === "passing" ? "success" : "error"}>{r.status}</Badge>
                      </div>
                      <p className="mt-1">{r.title}</p>
                      <p className="text-muted-foreground mt-0.5">Purpose: {r.purpose}</p>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* SETTINGS */}
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Settings2 className="h-4 w-4" /> Quality gates & CI
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Branch coverage gate (%)</Label>
                    <Input value={branchGate} onChange={(e) => setBranchGate(e.target.value)} inputMode="numeric" />
                  </div>
                  <div className="space-y-2">
                    <Label>Test-generation limit (cases per run)</Label>
                    <Input value={genLimit} onChange={(e) => setGenLimit(e.target.value)} inputMode="numeric" />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={requireRegressionPass}
                    onChange={(e) => setRequireRegressionPass(e.target.checked)}
                    className="h-4 w-4"
                  />
                  Block merges on regression failures
                </label>
                <div className="rounded-lg bg-muted/30 p-3 text-xs space-y-1">
                  <p className="font-semibold">CI pipeline (Phase 10 wiring)</p>
                  <p className="font-mono text-muted-foreground">Push → Build → AI Test Generation → Unit → Integration → Security → Coverage → Report</p>
                  <p className="text-muted-foreground">
                    Current gate evaluation: branch {coverage?.branches ?? 0}% vs {branchGate}% →{" "}
                    {(coverage?.branches ?? 0) >= Number(branchGate || 0) ? "PASS" : "FAIL"} · regressions failing:{" "}
                    {regressions.filter((r) => r.status === "failing").length} {requireRegressionPass ? "(blocking)" : "(advisory)"}
                  </p>
                </div>
                <Button onClick={saveSettings}>Save gates</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}
    </div>
  )
}
