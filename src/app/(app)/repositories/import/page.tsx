"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  GitBranch,
  Upload,
  CheckCircle,
  Loader2,
  FileArchive,
} from "lucide-react"
import { toast } from "sonner"
import { GithubIcon } from "@/components/ui/github-icon"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api } from "@/lib/api"

const platforms = [
  { name: "GitHub", icon: GithubIcon },
  { name: "GitLab", icon: GitBranch },
  { name: "Bitbucket", icon: GitBranch },
]

const steps = [
  "Cloning repository",
  "Scanning files",
  "Parsing code",
  "Generating embeddings",
  "Building knowledge graph",
]

function parseRepoUrl(url: string): { owner: string; name: string } | null {
  try {
    const u = new URL(url)
    const parts = u.pathname.split("/").filter(Boolean)
    if (parts.length >= 2) {
      return { owner: parts[0], name: parts[1] }
    }
  } catch {}
  return null
}

export default function ImportRepoPage() {
  const [url, setUrl] = useState("")
  const [urlError, setUrlError] = useState("")
  const [phase, setPhase] = useState<"idle" | "indexing" | "ready">("idle")
  const [stepIndex, setStepIndex] = useState(0)
  const [dragOver, setDragOver] = useState(false)
  const [fileName, setFileName] = useState<string | null>(null)
  const [createdRepoId, setCreatedRepoId] = useState<string | null>(null)
  const [recentImports, setRecentImports] = useState<any[]>([])
  const fileInput = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    api.getRepositories().then(setRecentImports).catch(() => {})
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [])

  const startIndexing = async (repoData: { name: string; owner: string; url?: string; description?: string }) => {
    setPhase("indexing")
    setStepIndex(0)

    let repoId: string | null = null
    try {
      const repo = await api.createRepository({
        name: repoData.name,
        owner: repoData.owner,
        url: repoData.url,
        description: repoData.description || `${repoData.name} repository`,
        status: "processing",
      })
      repoId = repo.id
      setCreatedRepoId(repoId)
    } catch (err: any) {
      setPhase("idle")
      toast.error(err.message || "Failed to create repository")
      return
    }

    let i = 0
    timer.current = setInterval(() => {
      i += 1
      if (i >= steps.length) {
        if (timer.current) clearInterval(timer.current)
      } else {
        setStepIndex(i)
      }
    }, 1400)

    try {
      await api.reindexRepository(repoId!)
      if (timer.current) clearInterval(timer.current)
      setStepIndex(steps.length)
      setPhase("ready")
      toast.success("Repository cloned and indexed successfully")
      api.getRepositories().then(setRecentImports).catch(() => {})
    } catch {
      if (timer.current) clearInterval(timer.current)
      toast.error("Failed to clone repository. Check the URL and try again.")
      setPhase("idle")
    }
  }

  const importFromUrl = () => {
    const trimmed = url.trim()
    if (!/^https?:\/\/(github\.com|gitlab\.com|bitbucket\.org)\/[\w.-]+\/[\w.-]+/.test(trimmed)) {
      setUrlError("Enter a valid repository URL, e.g. https://github.com/username/repository")
      return
    }
    setUrlError("")
    const parsed = parseRepoUrl(trimmed)
    if (!parsed) {
      setUrlError("Could not parse repository name from URL")
      return
    }
    startIndexing({ name: parsed.name, owner: parsed.owner, url: trimmed })
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (!file.name.endsWith(".zip")) {
      toast.error("Only .zip files are supported")
      return
    }
    const repoName = file.name.replace(".zip", "")
    setFileName(file.name)
    startIndexing({ name: repoName, owner: "local", description: `Uploaded ${file.name}` })
  }

  const progress = phase === "ready" ? 100 : Math.round(((stepIndex + 1) / steps.length) * 100)

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <Link href="/repositories">
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Back to repositories">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <Breadcrumbs items={[{ label: "Repositories", href: "/repositories" }, { label: "Import" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Import a repository</h1>
          <p className="text-sm text-muted-foreground">Connect a repository to start analyzing your codebase.</p>
        </div>
      </div>

      {phase !== "ready" ? (
        <Card>
          <CardContent className="p-6">
            <Tabs defaultValue="url">
              <TabsList className="mb-6">
                <TabsTrigger value="url">GitHub URL</TabsTrigger>
                <TabsTrigger value="zip">Upload ZIP</TabsTrigger>
              </TabsList>

              <TabsContent value="url" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="repo-url">Repository URL</Label>
                  <Input
                    id="repo-url"
                    placeholder="https://github.com/username/repository"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && importFromUrl()}
                    aria-invalid={!!urlError}
                  />
                  {urlError && <p className="text-xs text-error">{urlError}</p>}
                </div>
                <Button onClick={importFromUrl} disabled={phase === "indexing"} className="w-full sm:w-auto">
                  {phase === "indexing" ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Importing...
                    </>
                  ) : (
                    <>
                      <GitBranch className="h-4 w-4 mr-2" />
                      Import Repository
                    </>
                  )}
                </Button>
              </TabsContent>

              <TabsContent value="zip" className="space-y-4">
                <input
                  ref={fileInput}
                  type="file"
                  accept=".zip"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
                <div
                  onClick={() => phase !== "indexing" && fileInput.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault()
                    setDragOver(true)
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault()
                    setDragOver(false)
                    onFile(e.dataTransfer.files?.[0])
                  }}
                  className={`border-2 border-dashed rounded-xl p-8 lg:p-12 text-center transition-colors cursor-pointer ${
                    dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
                  }`}
                >
                  {fileName ? (
                    <>
                      <FileArchive className="h-8 w-8 mx-auto text-primary mb-3" />
                      <p className="text-sm font-medium">{fileName}</p>
                    </>
                  ) : (
                    <>
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                      <p className="text-sm font-medium">Drop a ZIP file here or click to browse</p>
                      <p className="text-xs text-muted-foreground mt-1">Max file size: 100MB</p>
                    </>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-success/30">
          <CardContent className="p-6 lg:p-8 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success/10 mx-auto mb-4">
              <CheckCircle className="h-7 w-7 text-success" />
            </div>
            <h2 className="text-xl font-bold">Repository ready</h2>
            <p className="text-sm text-muted-foreground mt-2 max-w-md mx-auto">
              {url ? parseRepoUrl(url)?.name || url : fileName} was indexed successfully and saved to your repositories.
            </p>
            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              {createdRepoId && (
                <Link href={`/workspace/${createdRepoId}`}>
                  <Button className="w-full sm:w-auto">
                    Open in Workspace
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              )}
              <Button
                variant="secondary"
                className="w-full sm:w-auto"
                onClick={() => {
                  setPhase("idle")
                  setUrl("")
                  setFileName(null)
                  setCreatedRepoId(null)
                }}
              >
                Import Another
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Supported Platforms</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {platforms.map((platform) => (
              <div key={platform.name} className="flex items-center gap-2 text-sm text-muted-foreground">
                <platform.icon className="h-4 w-4" />
                {platform.name}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {phase === "indexing" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Indexing Progress</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={progress} aria-label="Indexing progress" />
            <div className="space-y-2" role="status">
              {steps.map((step, i) => (
                <div key={step} className="flex items-center gap-2 text-sm">
                  {i < stepIndex && <CheckCircle className="h-4 w-4 text-success shrink-0" />}
                  {i === stepIndex && <Loader2 className="h-4 w-4 text-primary animate-spin shrink-0" />}
                  {i > stepIndex && <div className="h-4 w-4 rounded-full border-2 border-border shrink-0" />}
                  <span className={i > stepIndex ? "text-muted-foreground" : ""}>{step}</span>
                  {i < stepIndex && <Badge variant="success" className="ml-auto text-[10px]">Done</Badge>}
                  {i === stepIndex && <Badge variant="default" className="ml-auto text-[10px]">In progress</Badge>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Your Repositories</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-border">
            {recentImports.length === 0 ? (
              <div className="px-6 py-8 text-center text-sm text-muted-foreground">
                No repositories yet. Import your first one above.
              </div>
            ) : (
              recentImports.slice(0, 5).map((repo) => (
                <Link
                  key={repo.id}
                  href={`/workspace/${repo.id}`}
                  className="flex items-center justify-between gap-3 px-6 py-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <GitBranch className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{repo.name}</p>
                      <p className="text-xs text-muted-foreground">{repo.owner} · {repo.filesCount || 0} files</p>
                    </div>
                  </div>
                  <Badge variant={repo.status === "indexed" ? "success" : repo.status === "processing" ? "warning" : "error"} className="shrink-0">
                    {repo.status}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
