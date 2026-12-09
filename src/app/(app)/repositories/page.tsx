"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import {
  Search,
  Plus,
  GitBranch,
  MoreHorizontal,
  ExternalLink,
  RefreshCw,
  Trash2,
  GitBranch as EmptyIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { api } from "@/lib/api"

const filters = ["All", "Indexed", "Processing", "Failed"]

type Repo = {
  id: string
  name: string
  description?: string
  owner: string
  language?: string
  languageColor?: string
  status: "indexed" | "processing" | "failed"
  filesCount?: number
  createdAt: string
  updatedAt: string
}

export default function RepositoriesPage() {
  const [search, setSearch] = useState("")
  const [activeFilter, setActiveFilter] = useState("All")
  const [repos, setRepos] = useState<Repo[]>([])
  const [deleteTarget, setDeleteTarget] = useState<Repo | null>(null)

  useEffect(() => {
    api.getRepositories()
      .then(setRepos)
      .catch(() => toast.error("Failed to load repositories"))
  }, [])

  const filtered = repos.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.description || "").toLowerCase().includes(search.toLowerCase())
    const matchesFilter = activeFilter === "All" || r.status === activeFilter.toLowerCase()
    return matchesSearch && matchesFilter
  })

  const reindex = async (repo: Repo) => {
    setRepos((rs) => rs.map((r) => (r.id === repo.id ? { ...r, status: "processing" as const } : r)))
    toast.info(`Re-indexing ${repo.name}...`)
    try {
      await api.reindexRepository(repo.id)
      const updated = await api.getRepository(repo.id)
      setRepos((rs) => rs.map((r) => (r.id === repo.id ? updated : r)))
      toast.success(`${repo.name} re-indexed successfully`)
    } catch {
      toast.error("Re-index failed")
      setRepos((rs) => rs.map((r) => (r.id === repo.id ? { ...r, status: "failed" as const } : r)))
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteRepository(deleteTarget.id)
      setRepos((rs) => rs.filter((r) => r.id !== deleteTarget.id))
      toast.success(`${deleteTarget.name} deleted`)
    } catch {
      toast.error("Delete failed")
    }
    setDeleteTarget(null)
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <Breadcrumbs items={[{ label: "Repositories" }]} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Repositories</h1>
          <p className="text-sm text-muted-foreground">
            {repos.length} connected repositories.
          </p>
        </div>
        <Link href="/repositories/import" className="w-full sm:w-auto">
          <Button className="w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            Import Repository
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search repositories..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
            aria-label="Search repositories"
          />
        </div>
        <div className="flex gap-1 bg-muted rounded-lg p-1 overflow-x-auto shrink-0">
          {filters.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                activeFilter === filter
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={EmptyIcon}
            title="No repositories found"
            description={
              search || activeFilter !== "All"
                ? "Try adjusting your search or filter."
                : "Import your first repository to get started."
            }
            actionLabel={search || activeFilter !== "All" ? "Clear filters" : "Import Repository"}
            onAction={() => {
              setSearch("")
              setActiveFilter("All")
            }}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((repo) => (
            <Card key={repo.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <Link href={`/workspace/${repo.id}`} className="flex items-center gap-2.5 group min-w-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted group-hover:bg-primary/10 transition-colors shrink-0">
                      <GitBranch className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold group-hover:text-primary transition-colors truncate">{repo.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{repo.owner}</p>
                    </div>
                  </Link>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`${repo.name} actions`}>
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/workspace/${repo.id}`}>
                          <ExternalLink className="h-4 w-4 mr-2" /> Open
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => reindex(repo)}>
                        <RefreshCw className="h-4 w-4 mr-2" /> Re-index
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem className="text-error" onClick={() => setDeleteTarget(repo)}>
                        <Trash2 className="h-4 w-4 mr-2" /> Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                <p className="text-xs text-muted-foreground mb-3 line-clamp-2 min-h-[2rem]">{repo.description}</p>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    {repo.language && (
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: repo.languageColor || "#6b7280" }} />
                        {repo.language}
                      </span>
                    )}
                    <span>{repo.filesCount || 0} files</span>
                  </div>
                  <Badge variant={repo.status === "indexed" ? "success" : repo.status === "processing" ? "warning" : "error"}>
                    {repo.status}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground mt-2">Created: {new Date(repo.createdAt).toLocaleDateString()}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`}
        description="This will remove the repository and its index from Devnexa. This action cannot be undone."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </div>
  )
}
