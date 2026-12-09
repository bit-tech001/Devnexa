"use client"

import React, { useState, useEffect } from "react"
import { GitBranch, Play, CheckCircle, XCircle, Clock, Loader2, Plus, Trash2, RotateCw, Webhook } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"

const statusIcon: Record<string, React.ElementType> = {
  idle: Clock,
  running: Loader2,
  passed: CheckCircle,
  failed: XCircle,
  cancelled: XCircle,
}

const statusColor: Record<string, string> = {
  idle: "text-muted-foreground",
  running: "text-primary animate-spin",
  passed: "text-success",
  failed: "text-error",
  cancelled: "text-muted-foreground",
}

const statusVariant: Record<string, "default" | "success" | "error" | "warning" | "secondary"> = {
  idle: "secondary",
  running: "warning",
  passed: "success",
  failed: "error",
  cancelled: "secondary",
}

const providers = [
  { value: "github_actions", label: "GitHub Actions" },
  { value: "gitlab_ci", label: "GitLab CI" },
  { value: "jenkins", label: "Jenkins" },
  { value: "circleci", label: "CircleCI" },
  { value: "custom", label: "Custom" },
]

export default function PipelinesPage() {
  const [pipelines, setPipelines] = useState<any[]>([])
  const [repos, setRepos] = useState<any[]>([])
  const [webhooks, setWebhooks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState("")
  const [newProvider, setNewProvider] = useState("github_actions")
  const [newRepo, setNewRepo] = useState("")
  const [creating, setCreating] = useState(false)
  const [selectedPipeline, setSelectedPipeline] = useState<any>(null)
  const [runs, setRuns] = useState<any[]>([])
  const [deleteTarget, setDeleteTarget] = useState<any>(null)
  const [showWebhook, setShowWebhook] = useState(false)
  const [webhookName, setWebhookName] = useState("")
  const [webhookUrl, setWebhookUrl] = useState("")

  useEffect(() => {
    Promise.all([
      api.getPipelines().catch(() => []),
      api.getRepositories().catch(() => []),
      api.getWebhooks().catch(() => []),
    ]).then(([p, r, w]) => {
      setPipelines(p)
      setRepos(r)
      setWebhooks(w)
      if (r.length > 0) setNewRepo(r[0].id)
    }).finally(() => setLoading(false))
  }, [])

  const createPipeline = async () => {
    if (!newName.trim() || !newRepo) {
      toast.error("Enter a name and select a repository")
      return
    }
    setCreating(true)
    try {
      const pl = await api.createPipeline({ repositoryId: newRepo, name: newName, provider: newProvider })
      setPipelines((prev) => [pl, ...prev])
      setShowCreate(false)
      setNewName("")
      toast.success("Pipeline created")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create pipeline")
    } finally {
      setCreating(false)
    }
  }

  const runPipeline = async (id: string) => {
    try {
      await api.runPipeline(id)
      setPipelines((prev) => prev.map((p) => p.id === id ? { ...p, status: "running" } : p))
      toast.success("Pipeline started")
      setTimeout(() => {
        api.getPipelines().then(setPipelines).catch(() => {})
      }, 4000)
    } catch {
      toast.error("Failed to start pipeline")
    }
  }

  const viewRuns = async (pl: any) => {
    setSelectedPipeline(pl)
    try {
      const r = await api.getPipelineRuns(pl.id)
      setRuns(r)
    } catch {
      setRuns([])
    }
  }

  const deletePipeline = async () => {
    if (!deleteTarget) return
    try {
      await api.deletePipeline(deleteTarget.id)
      setPipelines((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      toast.success("Pipeline deleted")
      setDeleteTarget(null)
    } catch {
      toast.error("Failed to delete pipeline")
    }
  }

  const createWebhook = async () => {
    if (!webhookName.trim() || !webhookUrl.trim()) {
      toast.error("Enter name and URL")
      return
    }
    try {
      const hook = await api.createWebhook({ name: webhookName, url: webhookUrl })
      setWebhooks((prev) => [hook, ...prev])
      setShowWebhook(false)
      setWebhookName("")
      setWebhookUrl("")
      toast.success("Webhook created")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create webhook")
    }
  }

  const toggleWebhook = async (id: string) => {
    try {
      const updated = await api.toggleWebhook(id)
      setWebhooks((prev) => prev.map((w) => w.id === id ? updated : w))
    } catch {
      toast.error("Failed to toggle webhook")
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: "CI/CD Pipelines" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">CI/CD Integration</h1>
          <p className="text-sm text-muted-foreground">Manage pipelines, webhooks, and build status.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowWebhook(true)}>
            <Webhook className="h-4 w-4 mr-1.5" /> Webhook
          </Button>
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4 mr-1.5" /> New Pipeline
          </Button>
        </div>
      </div>

      {showCreate && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Create Pipeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input placeholder="Pipeline name" value={newName} onChange={(e) => setNewName(e.target.value)} />
              <Select value={newProvider} onValueChange={setNewProvider}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {providers.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={newRepo} onValueChange={setNewRepo}>
                <SelectTrigger><SelectValue placeholder="Repository" /></SelectTrigger>
                <SelectContent>
                  {repos.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button onClick={createPipeline} disabled={creating}>
                {creating ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : null} Create
              </Button>
              <Button variant="ghost" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {showWebhook && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Add Webhook</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input placeholder="Webhook name" value={webhookName} onChange={(e) => setWebhookName(e.target.value)} />
              <Input placeholder="https://your-server.com/webhook" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} className="font-mono text-xs" />
            </div>
            <div className="flex gap-2">
              <Button onClick={createWebhook}>Add Webhook</Button>
              <Button variant="ghost" onClick={() => setShowWebhook(false)}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Pipelines ({pipelines.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : pipelines.length === 0 ? (
                <EmptyState icon={GitBranch} title="No pipelines" description="Create your first CI/CD pipeline." />
              ) : (
                <div className="divide-y divide-border">
                  {pipelines.map((pl) => {
                    const Icon = statusIcon[pl.status] || Clock
                    return (
                      <div key={pl.id} className="px-4 lg:px-6 py-4 hover:bg-muted/30 transition-colors">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 cursor-pointer" onClick={() => viewRuns(pl)}>
                            <Icon className={`h-4 w-4 shrink-0 ${statusColor[pl.status] || ""}`} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{pl.name}</p>
                              <p className="text-xs text-muted-foreground">{pl.provider.replace("_", " ")} · {repos.find((r) => r.id === pl.repositoryId)?.name || "Unknown"}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Badge variant={statusVariant[pl.status] || "secondary"}>{pl.status}</Badge>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => runPipeline(pl.id)} disabled={pl.status === "running"}>
                              <Play className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteTarget(pl)}>
                              <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Webhooks ({webhooks.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {webhooks.length === 0 ? (
                <EmptyState icon={Webhook} title="No webhooks" description="Add a webhook to receive event notifications." />
              ) : (
                <div className="divide-y divide-border">
                  {webhooks.map((hook) => (
                    <div key={hook.id} className="px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{hook.name}</p>
                        <p className="text-xs text-muted-foreground font-mono truncate">{hook.url}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant={hook.active ? "success" : "secondary"}>{hook.active ? "Active" : "Disabled"}</Badge>
                        <Button variant="ghost" size="sm" onClick={() => toggleWebhook(hook.id)}>
                          <RotateCw className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-1">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="text-sm">{selectedPipeline ? `${selectedPipeline.name} - Runs` : "Select a pipeline"}</CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedPipeline ? (
                <p className="text-xs text-muted-foreground">Click a pipeline to view its run history.</p>
              ) : runs.length === 0 ? (
                <p className="text-xs text-muted-foreground">No runs yet. Click play to start one.</p>
              ) : (
                <div className="space-y-2">
                  {runs.map((run) => {
                    const Icon = statusIcon[run.status] || Clock
                    return (
                      <div key={run.id} className="p-2 bg-muted/50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Icon className={`h-3.5 w-3.5 ${statusColor[run.status]}`} />
                          <Badge variant={statusVariant[run.status]} className="text-[10px]">{run.status}</Badge>
                          <span className="text-[10px] text-muted-foreground ml-auto">{run.duration ? `${run.duration}s` : "..."}</span>
                        </div>
                        {run.branch && <p className="text-[10px] text-muted-foreground mt-1 font-mono">{run.branch} · {run.commitSha?.slice(0, 7) || "latest"}</p>}
                        {run.logs && <p className="text-[10px] text-muted-foreground mt-1">{run.logs}</p>}
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name}"?`}
        description="All pipeline runs will be permanently deleted."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={deletePipeline}
      />
    </div>
  )
}
