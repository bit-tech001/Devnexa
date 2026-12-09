"use client"

import React, { useState, useEffect } from "react"
import {
  Shield,
  AlertTriangle,
  AlertOctagon,
  AlertCircle,
  Info,
  Search,
  FileCode,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { CodeBlock } from "@/components/ui/code-block"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"

const severityConfig = {
  critical: { icon: AlertOctagon, color: "text-red-500", bg: "bg-red-500/10", variant: "error" as const, label: "Critical" },
  high: { icon: AlertTriangle, color: "text-orange-500", bg: "bg-orange-500/10", variant: "error" as const, label: "High" },
  medium: { icon: AlertCircle, color: "text-amber-500", bg: "bg-amber-500/10", variant: "warning" as const, label: "Medium" },
  low: { icon: Info, color: "text-blue-500", bg: "bg-blue-500/10", variant: "secondary" as const, label: "Low" },
}

type Severity = keyof typeof severityConfig

type Finding = {
  id: string
  severity: Severity
  issue: string
  file: string
  line?: number
  status: "open" | "resolved"
  remediation?: string
  repositoryId?: string
}

interface RepoRecord {
  id: string
  name: string
  status?: string
  filesCount?: number
}

interface ScanMeta {
  staticCount: number
  aiCount: number
  aiEnriched: boolean
  skippedDuplicates: number
}

/** Split the stored remediation into explanation + suggested fix code. */
function splitRemediation(remediation?: string): { explanation: string; fix: string } {
  if (!remediation) {
    return {
      explanation: "Review the code at the specified location and apply security best practices.",
      fix: "",
    }
  }
  const marker = "Suggested fix:"
  const idx = remediation.indexOf(marker)
  if (idx === -1) return { explanation: remediation, fix: "" }
  return {
    explanation: remediation.slice(0, idx).trim() || "See the suggested fix below.",
    fix: remediation.slice(idx + marker.length).trim(),
  }
}

const configFor = (severity: string) =>
  (severityConfig as Record<string, (typeof severityConfig)[Severity]>)[
    severity
  ] ?? severityConfig.medium

export default function SecurityPage() {
  const [selected, setSelected] = useState<string | null>(null)
  const [findings, setFindings] = useState<Finding[]>([])
  const [filter, setFilter] = useState<Severity | "all">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "resolved">("all")
  const [scanning, setScanning] = useState(false)
  const [repos, setRepos] = useState<RepoRecord[]>([])
  const [selectedRepo, setSelectedRepo] = useState("")
  const [scanMeta, setScanMeta] = useState<ScanMeta | null>(null)

  useEffect(() => {
    api.getRepositories().then((r) => {
      setRepos(r)
      if (r.length > 0) setSelectedRepo(r[0].id)
    }).catch(() => {})
  }, [])

  useEffect(() => {
    if (selectedRepo) {
      api.getSecurityFindings(selectedRepo)
        .then((f) => setFindings(f as Finding[]))
        .catch(() => {})
    }
  }, [selectedRepo])

  const handleRepoChange = (repoId: string) => {
    setSelectedRepo(repoId)
    setScanMeta(null)
    setStatusFilter("all")
    setSelected(null)
  }

  const counts = {
    critical: findings.filter((f) => f.severity === "critical").length,
    high: findings.filter((f) => f.severity === "high").length,
    medium: findings.filter((f) => f.severity === "medium").length,
    low: findings.filter((f) => f.severity === "low").length,
  }

  const visible = findings.filter(
    (f) =>
      (filter === "all" || f.severity === filter) &&
      (statusFilter === "all" || f.status === statusFilter)
  )

  const openCount = findings.filter((f) => f.status !== "resolved").length

  const rescan = async () => {
    if (!selectedRepo) {
      toast.error("Select a repository to scan")
      return
    }
    setScanning(true)
    try {
      const result = await api.scanSecurity(selectedRepo)
      setFindings(result.findings as Finding[])
      setScanMeta({
        staticCount: result.staticCount ?? result.count ?? 0,
        aiCount: result.aiCount ?? 0,
        aiEnriched: result.aiEnriched ?? false,
        skippedDuplicates: result.skippedDuplicates ?? 0,
      })
      if (result.count === 0) {
        toast.success("Scan complete — no new findings (duplicates skipped)")
      } else {
        toast.success(
          `Scan complete — ${result.count} new finding${result.count === 1 ? "" : "s"}` +
            (result.aiEnriched ? " (static + AI)" : " (static engine; AI unavailable)")
        )
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Scan failed"
      toast.error(
        msg.includes("reindex")
          ? "Repository has no indexed files — reindex it from Repositories first"
          : msg
      )
    } finally {
      setScanning(false)
    }
  }

  const resolve = async (id: string) => {
    try {
      await api.resolveFinding(id)
      setFindings((fs) => fs.map((f) => (f.id === id ? { ...f, status: "resolved" } : f)))
      toast.success("Finding marked as resolved")
    } catch {
      toast.error("Failed to resolve finding")
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: "Security" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Security Analysis</h1>
          <p className="text-sm text-muted-foreground">Identify vulnerabilities and security risks in your codebase.</p>
        </div>
        <div className="flex gap-2">
          <Select value={selectedRepo} onValueChange={handleRepoChange}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Select repository" />
            </SelectTrigger>
            <SelectContent>
              {repos.map((repo) => (
                <SelectItem key={repo.id} value={repo.id}>{repo.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={rescan} disabled={scanning} className="w-full sm:w-auto">
            {scanning ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Scanning...</>
            ) : (
              <><Search className="h-4 w-4 mr-2" /> Scan</>
            )}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {Object.entries(counts).map(([severity, count]) => {
          const config = severityConfig[severity as Severity]
          const isActive = filter === severity
          return (
            <button key={severity} onClick={() => setFilter(isActive ? "all" : (severity as Severity))} className="text-left">
              <Card className={`transition-all ${isActive ? "ring-2 ring-primary border-primary" : "hover:shadow-md"}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <config.icon className={`h-5 w-5 ${config.color}`} />
                    <span className="text-2xl font-bold">{count}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{config.label}</p>
                </CardContent>
              </Card>
            </button>
          )
        })}
      </div>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="text-sm">
              Findings {filter !== "all" && `· ${configFor(filter).label}`}
              {statusFilter !== "all" && ` · ${statusFilter}`}
              <span className="ml-2 font-normal text-muted-foreground">
                {openCount} open
              </span>
            </CardTitle>
            <div className="flex items-center gap-2">
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
                <SelectTrigger className="w-[130px] h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                </SelectContent>
              </Select>
              {filter !== "all" && (
                <button onClick={() => setFilter("all")} className="text-xs text-primary hover:underline">
                  Clear filter
                </button>
              )}
            </div>
          </div>
          {scanMeta && (
            <p className="text-[11px] text-muted-foreground mt-1">
              Last scan: {scanMeta.staticCount} static + {scanMeta.aiCount} AI findings
              {scanMeta.aiEnriched ? "" : " (AI enrichment unavailable — static results only)"}
              {scanMeta.skippedDuplicates > 0 && ` · ${scanMeta.skippedDuplicates} duplicates skipped`}
            </p>
          )}
        </CardHeader>
        <CardContent className="p-0">
          {visible.length === 0 ? (
            <EmptyState
              icon={Shield}
              title={findings.length === 0 ? "No findings" : "No findings match the filters"}
              description={
                findings.length === 0
                  ? selectedRepo
                    ? "Run a scan to detect vulnerabilities in the real code — every bug ships with a suggested fix."
                    : "Select a repository first."
                  : "Try clearing the severity or status filter."
              }
            />
          ) : (
            <div className="divide-y divide-border">
              {visible.map((finding) => {
                const config = configFor(finding.severity as string)
                const isSelected = selected === finding.id
                const { explanation, fix } = splitRemediation(finding.remediation)
                return (
                  <div key={finding.id}>
                    <button
                      onClick={() => setSelected(isSelected ? null : finding.id)}
                      className="w-full px-4 lg:px-6 py-4 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors text-left"
                      aria-expanded={isSelected}
                    >
                      <div className="flex items-center gap-3 lg:gap-4 min-w-0">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${config.bg} shrink-0`}>
                          <config.icon className={`h-4 w-4 ${config.color}`} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium leading-snug">{finding.issue}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                            <FileCode className="h-3 w-3 shrink-0" />
                            <span className="font-mono truncate">
                              {finding.file}
                              {typeof finding.line === "number" ? `:${finding.line}` : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant={config.variant} className="hidden sm:inline-flex">{config.label}</Badge>
                        <Badge variant={finding.status === "resolved" ? "success" : "error"}>
                          {finding.status}
                        </Badge>
                      </div>
                    </button>

                    {isSelected && (
                      <div className="px-4 lg:px-6 pb-4 animate-fade-in">
                        <div className="bg-muted/50 rounded-lg p-4 lg:ml-12 space-y-3">
                          <div>
                            <p className="text-sm font-medium mb-1">Why this matters</p>
                            <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                              {explanation}
                            </p>
                          </div>
                          {fix && (
                            <div>
                              <p className="text-sm font-medium mb-1">Suggested fix</p>
                              <CodeBlock code={fix} language="javascript" maxHeight="260px" />
                            </div>
                          )}
                          {!fix && (
                            <p className="text-[11px] text-muted-foreground">
                              No automated fix for this one — review the flagged line and apply the guidance above.
                            </p>
                          )}
                          <div className="flex flex-wrap gap-1.5">
                            {finding.status !== "resolved" && (
                              <Button variant="ghost" size="sm" onClick={() => resolve(finding.id)}>
                                Mark as Resolved
                              </Button>
                            )}
                            <Link
                              href={selectedRepo ? `/repositories/${selectedRepo}` : "/repositories"}
                              className="text-xs text-primary hover:underline self-center"
                            >
                              Open repository
                            </Link>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
