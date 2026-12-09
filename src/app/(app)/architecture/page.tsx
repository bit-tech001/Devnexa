"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  Network,
  FileCode,
  AlertTriangle,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"

const nodeColors: Record<string, { bg: string; border: string; text: string }> = {
  frontend: { bg: "bg-blue-500/10", border: "border-blue-500/30", text: "text-blue-700 dark:text-blue-300" },
  gateway: { bg: "bg-purple-500/10", border: "border-purple-500/30", text: "text-purple-700 dark:text-purple-300" },
  service: { bg: "bg-green-500/10", border: "border-green-500/30", text: "text-green-700 dark:text-green-300" },
  database: { bg: "bg-amber-500/10", border: "border-amber-500/30", text: "text-amber-700 dark:text-amber-300" },
  cache: { bg: "bg-red-500/10", border: "border-red-500/30", text: "text-red-700 dark:text-red-300" },
  external: { bg: "bg-gray-500/10", border: "border-gray-500/30", text: "text-gray-700 dark:text-gray-300" },
}

interface ArchNode { id: string; label: string; type: string; x: number; y: number; files?: string[]; fileCount?: number }
interface ArchEdge { from: string; to: string }
interface ArchMeta {
  indexed: boolean
  totalFiles: number
  languages: Record<string, number>
  frameworks: string[]
  entryPoints: string[]
  apiEndpoints: number
  source: string
  generatedAt: string
}

interface RepoRecord {
  id: string
  name: string
  status?: string
  filesCount?: number
  lastIndexedAt?: string
}

export default function ArchitecturePage() {
  const [zoom, setZoom] = useState(100)
  const [selected, setSelected] = useState<string>("")
  const [repos, setRepos] = useState<RepoRecord[]>([])
  const [selectedRepo, setSelectedRepo] = useState("")
  const [nodes, setNodes] = useState<ArchNode[]>([])
  const [edges, setEdges] = useState<ArchEdge[]>([])
  const [description, setDescription] = useState("")
  const [meta, setMeta] = useState<ArchMeta | null>(null)
  const [loading, setLoading] = useState(false)
  const [analyzed, setAnalyzed] = useState(false)

  useEffect(() => {
    api.getRepositories().then((r) => {
      setRepos(r)
    }).catch((err) => {
      toast.error(err instanceof Error ? err.message : "Failed to load repositories. Is the API server running?")
    })
  }, [])

  const analyze = async (repoId?: string) => {
    const target = repoId ?? selectedRepo
    if (!target) {
      toast.error("Select a repository")
      return
    }
    setLoading(true)
    try {
      const result = await api.analyzeArchitecture(target)
      setNodes(result.nodes || [])
      setEdges(result.edges || [])
      setDescription(result.description || "")
      setMeta(result.meta || null)
      setAnalyzed(true)
      if (result.nodes?.length > 0) setSelected(result.nodes[0].id)
      if (result.meta && !result.meta.indexed) {
        toast.warning("Repository is not indexed yet — reindex it to see the live diagram")
      } else {
        toast.success(`Analyzed ${result.meta?.totalFiles ?? result.nodes.length} files in real time`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to analyze architecture")
    } finally {
      setLoading(false)
    }
  }

  // Real-time: re-analyze instantly whenever the repository changes
  // (static analysis is local + synchronous, so this is cheap).
  const handleRepoChange = (repoId: string) => {
    setSelectedRepo(repoId)
    setAnalyzed(false)
    setNodes([])
    setEdges([])
    setMeta(null)
    if (repoId) void analyze(repoId)
  }

  const selectedNode = nodes.find((n) => n.id === selected)
  const incoming = edges.filter((e) => e.to === selected)
  const outgoing = edges.filter((e) => e.from === selected)
  const nodeLabel = (id: string) => nodes.find((n) => n.id === id)?.label ?? id

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: "Architecture" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Architecture Analysis</h1>
          <p className="text-sm text-muted-foreground">Visualize your system architecture and dependencies.</p>
        </div>
        <div className="flex items-center gap-2">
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
          <Button onClick={() => analyze()} disabled={loading || !selectedRepo}>
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Network className="h-4 w-4 mr-2" />}
            Analyze
          </Button>
          {analyzed && (
            <>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setZoom((z) => Math.min(z + 10, 150))}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setZoom((z) => Math.max(z - 10, 50))}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setZoom(100)}>
                <Maximize className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      </div>

      {!analyzed ? (
        <EmptyState
          icon={Network}
          title="No architecture analyzed"
          description="Select a repository and click Analyze to generate an architecture diagram."
        />
      ) : (
        <div className="space-y-4">
          {meta && !meta.indexed && (
            <Card className="border-warning/40 bg-warning/5">
              <CardContent className="p-4 flex items-start gap-2 text-xs">
                <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
                <p>
                  This repository has no indexed files yet, so there is no live diagram to show.{" "}
                  <Link href="/repositories" className="font-semibold underline">
                    Go to Repositories and reindex it
                  </Link>
                  , then come back — the diagram builds from the real folder structure.
                </p>
              </CardContent>
            </Card>
          )}
          {meta?.indexed && (
            <div className="flex flex-wrap gap-1.5 text-xs">
              <Badge variant="secondary">{meta.totalFiles} files</Badge>
              <Badge variant="secondary">{nodes.length} components</Badge>
              <Badge variant="secondary">{edges.length} dependencies</Badge>
              {Object.entries(meta.languages).slice(0, 4).map(([lang, n]) => (
                <Badge key={lang} variant="secondary">{lang} · {n}</Badge>
              ))}
              {meta.frameworks.map((f) => (
                <Badge key={f} variant="default">{f}</Badge>
              ))}
              {meta.apiEndpoints > 0 && <Badge variant="default">~{meta.apiEndpoints} endpoints</Badge>}
              <Badge variant="outline" className="ml-auto">live · built from real code</Badge>
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          <Card className="lg:col-span-3">
            <CardHeader>
              <CardTitle className="text-sm">System Architecture</CardTitle>
              {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto rounded-lg">
                <div
                  className="relative bg-muted/30 rounded-lg overflow-hidden"
                  style={{ height: "480px", width: "800px", transform: `scale(${zoom / 100})`, transformOrigin: "top left" }}
                >
                  <svg className="absolute inset-0" width="800" height="460">
                    {edges.map((edge, i) => {
                      const from = nodes.find((n) => n.id === edge.from)
                      const to = nodes.find((n) => n.id === edge.to)
                      if (!from || !to) return null
                      const active = edge.from === selected || edge.to === selected
                      return (
                        <line
                          key={i}
                          x1={from.x}
                          y1={from.y + 20}
                          x2={to.x}
                          y2={to.y - 20}
                          stroke="currentColor"
                          className={active ? "text-primary" : "text-border"}
                          strokeWidth={active ? 2.5 : 2}
                          strokeDasharray="4 4"
                        />
                      )
                    })}
                  </svg>
                  {nodes.map((node) => {
                    const colors = nodeColors[node.type] || nodeColors.service
                    const isSelected = node.id === selected
                    return (
                      <button
                        key={node.id}
                        onClick={() => setSelected(node.id)}
                        className={`absolute ${colors.bg} ${isSelected ? "border-primary ring-2 ring-primary/30" : colors.border} border rounded-lg px-4 py-2 text-center shadow-sm cursor-pointer hover:shadow-md transition-all`}
                        style={{ left: `${node.x - 60}px`, top: `${node.y - 20}px`, width: "120px" }}
                      >
                        <span className={`text-xs font-semibold ${colors.text} block truncate`}>{node.label}</span>
                        {(node.fileCount ?? 0) > 0 && (
                          <span className="text-[10px] text-muted-foreground">{node.fileCount} files</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Components</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {nodes.map((node) => {
                  const colors = nodeColors[node.type] || nodeColors.service
                  return (
                    <button
                      key={node.id}
                      onClick={() => setSelected(node.id)}
                      className="w-full flex items-center gap-2 text-xs rounded-md px-1.5 py-1 hover:bg-muted transition-colors text-left"
                    >
                      <div className={`h-3 w-3 rounded ${colors.bg} ${colors.border} border shrink-0`} />
                      <span className="truncate">{node.label}</span>
                      {(node.fileCount ?? 0) > 0 && (
                        <span className="text-[10px] text-muted-foreground shrink-0">{node.fileCount}</span>
                      )}
                      <Badge variant="secondary" className="ml-auto text-[10px] shrink-0">{node.type}</Badge>
                    </button>
                  )
                })}
              </CardContent>
            </Card>

            {selectedNode && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">{selectedNode.label}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="secondary" className="text-[10px]">{selectedNode.type}</Badge>
                    {(selectedNode.fileCount ?? 0) > 0 && (
                      <Badge variant="outline" className="text-[10px]">{selectedNode.fileCount} files</Badge>
                    )}
                  </div>
                  {(selectedNode.files?.length ?? 0) > 0 && (
                    <div>
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                        Real files in {selectedNode.label}
                      </p>
                      <div className="max-h-[160px] overflow-auto space-y-0.5 rounded-md bg-muted/30 p-2">
                        {selectedNode.files!.map((f) => (
                          <div key={f} className="flex items-center gap-1.5 text-[11px] font-mono truncate">
                            <FileCode className="h-3 w-3 shrink-0 text-muted-foreground" />
                            <span className="truncate">{f}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      Depends on ({outgoing.length})
                    </p>
                    <div className="space-y-1">
                      {outgoing.length === 0 && <p className="text-xs text-muted-foreground">None</p>}
                      {outgoing.map((e) => (
                        <div key={e.to} className="flex items-center gap-1.5 text-xs">
                          <ArrowUpRight className="h-3 w-3 text-primary" />
                          {nodeLabel(e.to)}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                      Used by ({incoming.length})
                    </p>
                    <div className="space-y-1">
                      {incoming.length === 0 && <p className="text-xs text-muted-foreground">None</p>}
                      {incoming.map((e) => (
                        <div key={e.from} className="flex items-center gap-1.5 text-xs">
                          <ArrowDownRight className="h-3 w-3 text-accent" />
                          {nodeLabel(e.from)}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
          </div>
        </div>
      )}
    </div>
  )
}
