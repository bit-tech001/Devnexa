"use client"

import React, { useState, useEffect } from "react"
import { Wrench, CheckCircle, Undo2, Trash2, Loader2, FileCode, Sparkles, ArrowRight } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { CodeBlock } from "@/components/ui/code-block"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"

const statusConfig: Record<string, { label: string; variant: "default" | "success" | "warning" | "error" }> = {
  pending: { label: "Pending", variant: "warning" },
  applied: { label: "Applied", variant: "success" },
  reverted: { label: "Reverted", variant: "error" },
}

export default function AutoFixesPage() {
  const [fixes, setFixes] = useState<any[]>([])
  const [repos, setRepos] = useState<any[]>([])
  const [selectedRepo, setSelectedRepo] = useState("")
  const [selectedFile, setSelectedFile] = useState("")
  const [description, setDescription] = useState("")
  const [originalCode, setOriginalCode] = useState("")
  const [generating, setGenerating] = useState(false)
  const [selectedFix, setSelectedFix] = useState<any>(null)
  const [deleteTarget, setDeleteTarget] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([api.getAutoFixes().catch(() => []), api.getRepositories().catch(() => [])])
      .then(([fixesData, reposData]) => {
        setFixes(fixesData)
        setRepos(reposData)
        if (reposData.length > 0) setSelectedRepo(reposData[0].id)
      })
      .finally(() => setLoading(false))
  }, [])

  const generate = async () => {
    if (!selectedRepo || !description.trim() || !originalCode.trim()) {
      toast.error("Fill in all fields")
      return
    }
    setGenerating(true)
    try {
      const fix = await api.generateAutoFix({
        repositoryId: selectedRepo,
        file: selectedFile || "unknown",
        description,
        originalCode,
      })
      setFixes((prev) => [fix, ...prev])
      setSelectedFix(fix)
      toast.success("Fix generated successfully")
      setDescription("")
      setOriginalCode("")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate fix")
    } finally {
      setGenerating(false)
    }
  }

  const applyFix = async (id: string) => {
    try {
      await api.applyAutoFix(id)
      setFixes((prev) => prev.map((f) => f.id === id ? { ...f, status: "applied", appliedAt: new Date().toISOString() } : f))
      if (selectedFix?.id === id) setSelectedFix({ ...selectedFix, status: "applied" })
      toast.success("Fix applied successfully")
    } catch {
      toast.error("Failed to apply fix")
    }
  }

  const revertFix = async (id: string) => {
    try {
      await api.revertAutoFix(id)
      setFixes((prev) => prev.map((f) => f.id === id ? { ...f, status: "reverted", revertedAt: new Date().toISOString() } : f))
      if (selectedFix?.id === id) setSelectedFix({ ...selectedFix, status: "reverted" })
      toast.success("Fix reverted")
    } catch {
      toast.error("Failed to revert fix")
    }
  }

  const deleteFix = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteAutoFix(deleteTarget.id)
      setFixes((prev) => prev.filter((f) => f.id !== deleteTarget.id))
      if (selectedFix?.id === deleteTarget.id) setSelectedFix(null)
      toast.success("Fix deleted")
      setDeleteTarget(null)
    } catch {
      toast.error("Failed to delete fix")
    }
  }

  const stats = {
    total: fixes.length,
    pending: fixes.filter((f) => f.status === "pending").length,
    applied: fixes.filter((f) => f.status === "applied").length,
    reverted: fixes.filter((f) => f.status === "reverted").length,
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <Breadcrumbs items={[{ label: "Auto Fixes" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Automated Fixes</h1>
        <p className="text-sm text-muted-foreground">AI-powered code fixes with preview, apply, and undo.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Fixes", value: stats.total, color: "text-primary" },
          { label: "Pending", value: stats.pending, color: "text-amber-500" },
          { label: "Applied", value: stats.applied, color: "text-success" },
          { label: "Reverted", value: stats.reverted, color: "text-error" },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" />
                Generate Fix
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label>Repository</Label>
                <Select value={selectedRepo} onValueChange={setSelectedRepo}>
                  <SelectTrigger><SelectValue placeholder="Select repo" /></SelectTrigger>
                  <SelectContent>
                    {repos.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="fix-file">File (optional)</Label>
                <Input id="fix-file" value={selectedFile} onChange={(e) => setSelectedFile(e.target.value)} placeholder="src/app.ts" className="font-mono text-xs" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fix-desc">Issue Description</Label>
                <Textarea id="fix-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the issue to fix..." className="min-h-[80px] text-sm" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fix-code">Original Code</Label>
                <Textarea id="fix-code" value={originalCode} onChange={(e) => setOriginalCode(e.target.value)} placeholder="Paste the code with the issue..." className="min-h-[100px] text-xs font-mono" />
              </div>
              <Button className="w-full" onClick={generate} disabled={generating}>
                {generating ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Wrench className="h-4 w-4 mr-2" />}
                {generating ? "Generating..." : "Generate Fix"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          {selectedFix ? (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-sm">{selectedFix.file || "Generated Fix"}</CardTitle>
                <div className="flex gap-1.5">
                  <Button variant="ghost" size="sm" onClick={() => setSelectedFix(null)}>Back to list</Button>
                  {selectedFix.status === "pending" && (
                    <Button size="sm" onClick={() => applyFix(selectedFix.id)}>
                      <CheckCircle className="h-3.5 w-3.5 mr-1" /> Apply
                    </Button>
                  )}
                  {selectedFix.status === "applied" && (
                    <Button size="sm" variant="outline" onClick={() => revertFix(selectedFix.id)}>
                      <Undo2 className="h-3.5 w-3.5 mr-1" /> Revert
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Badge variant={statusConfig[selectedFix.status]?.variant || "default"}>
                    {statusConfig[selectedFix.status]?.label || selectedFix.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{selectedFix.description}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-semibold mb-2 text-error">Original</p>
                    <CodeBlock code={selectedFix.originalCode} language="typescript" maxHeight="300px" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold mb-2 text-success">Fixed</p>
                    <CodeBlock code={selectedFix.fixedCode} language="typescript" maxHeight="300px" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Fix History ({fixes.length})</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : fixes.length === 0 ? (
                  <EmptyState icon={Wrench} title="No fixes yet" description="Generate your first AI-powered fix above." />
                ) : (
                  <div className="divide-y divide-border">
                    {fixes.map((fix) => (
                      <div key={fix.id} className="px-4 lg:px-6 py-3 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedFix(fix)}>
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <FileCode className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                              <span className="text-sm font-medium truncate">{fix.file || "Unknown"}</span>
                              <Badge variant={statusConfig[fix.status]?.variant || "default"} className="text-[10px] shrink-0">
                                {statusConfig[fix.status]?.label || fix.status}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">{fix.description}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {fix.status === "pending" && (
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); applyFix(fix.id) }}>
                                <CheckCircle className="h-3.5 w-3.5 text-success" />
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setDeleteTarget(fix) }}>
                              <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete this fix?"
        description="This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={deleteFix}
      />
    </div>
  )
}
