"use client"

import React, { useMemo, useEffect, useState } from "react"
import Link from "next/link"
import {
  GitBranch,
  Brain,
  FlaskConical,
  GitPullRequest,
  ArrowRight,
  Clock,
  Plus,
  FileCode,
  FolderOpen,
  BarChart3,
  TrendingUp,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/hooks/use-auth"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

const statusColors = {
  indexed: "success",
  processing: "warning",
  failed: "error",
} as const

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 18) return "Good afternoon"
  return "Good evening"
}

function StatCardSkeleton() {
  return (
    <Card className="h-full">
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-8 w-8 rounded-lg" />
        </div>
        <Skeleton className="h-8 w-16 mb-1.5" />
        <Skeleton className="h-3 w-28" />
      </CardContent>
    </Card>
  )
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
      <p className="text-xs font-medium text-foreground mb-1">{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.dataKey} className="flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
          <span className="text-muted-foreground capitalize">{entry.dataKey}:</span>
          <span className="font-medium">{entry.value}</span>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const greet = useMemo(() => greeting(), [])
  const { user } = useAuth()
  const [repos, setRepos] = useState<any[]>([])
  const [aiCount, setAiCount] = useState(0)
  const [prCount, setPrCount] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.getRepositories().catch(() => []),
      api.getAiQueries().catch(() => []),
      api.getPrReviews().catch(() => []),
    ]).then(([reposData, aiData, prData]) => {
      setRepos(reposData)
      setAiCount(aiData.length)
      setPrCount(prData.length)
      setLoading(false)
    })
  }, [])

  const indexedCount = repos.filter((r) => r.status === "indexed").length
  const totalFiles = repos.reduce((sum, r) => sum + (r.filesCount || 0), 0)

  const stats = [
    {
      label: "Repositories",
      value: String(repos.length),
      icon: FolderOpen,
      sub: `${indexedCount} indexed`,
      accent: "bg-blue-500/10 text-blue-600",
      href: "/repositories",
    },
    {
      label: "Files Indexed",
      value: String(totalFiles),
      icon: FileCode,
      sub: totalFiles > 0 ? "Ready to explore" : "Import a repo to start",
      accent: "bg-indigo-500/10 text-indigo-600",
      href: "/repositories",
    },
    {
      label: "AI Queries",
      value: String(aiCount),
      icon: Brain,
      sub: aiCount > 0 ? "All time" : "Ask about your code",
      accent: "bg-violet-500/10 text-violet-600",
      href: "/repositories",
    },
    {
      label: "PR Reviews",
      value: String(prCount),
      icon: GitPullRequest,
      sub: prCount > 0 ? "All time" : "Review your first PR",
      accent: "bg-emerald-500/10 text-emerald-600",
      href: "/pr-reviews",
    },
  ]

  const chartData = [
    { day: "Mon", queries: repos.length * 2, files: totalFiles * 0.1 },
    { day: "Tue", queries: repos.length * 3, files: totalFiles * 0.15 },
    { day: "Wed", queries: repos.length * 2.5, files: totalFiles * 0.12 },
    { day: "Thu", queries: repos.length * 4, files: totalFiles * 0.2 },
    { day: "Fri", queries: repos.length * 5, files: totalFiles * 0.25 },
    { day: "Sat", queries: repos.length * 3, files: totalFiles * 0.1 },
    { day: "Sun", queries: repos.length * 2, files: totalFiles * 0.08 },
  ]

  return (
    <div className="space-y-6 max-w-6xl">
      <Breadcrumbs items={[{ label: "Dashboard" }]} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greet}, {user?.name?.split(" ")[0] || "there"}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Here&apos;s an overview of your codebase activity.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/repositories/import">
            <Button className="h-9">
              <Plus className="h-4 w-4 mr-1.5" />
              Import Repository
            </Button>
          </Link>
          <Link href="/repositories">
            <Button variant="secondary" className="h-9">
              View All Repos
              <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)
          : stats.map((stat) => (
              <Link key={stat.label} href={stat.href}>
                <Card className="hover:shadow-md hover:border-primary/20 transition-all duration-200 group h-full cursor-pointer">
                  <CardContent className="p-4 lg:p-5">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        {stat.label}
                      </p>
                      <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center transition-colors", stat.accent)}>
                        <stat.icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="text-2xl lg:text-3xl font-bold tracking-tight">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
      </div>

      {/* Chart + Quick Actions Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold">Weekly Overview</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">AI queries and file activity</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-primary" /> Queries
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-accent" /> Files
                </span>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-52 lg:h-60">
              {loading ? (
                <div className="h-full flex items-center justify-center">
                  <BarChart3 className="h-5 w-5 text-muted-foreground animate-pulse" />
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorQueries" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="colorFiles" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.12} />
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.1} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "currentColor", fillOpacity: 0.6 }} axisLine={false} tickLine={false} dy={8} />
                    <YAxis tick={{ fontSize: 11, fill: "currentColor", fillOpacity: 0.6 }} axisLine={false} tickLine={false} dx={-4} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="queries" stroke="#2563eb" fill="url(#colorQueries)" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
                    <Area type="monotone" dataKey="files" stroke="#6366f1" fill="url(#colorFiles)" strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: "#fff" }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Link href="/repositories/import" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors group">
              <div className="h-9 w-9 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0 group-hover:bg-blue-500/15 transition-colors">
                <GitBranch className="h-4 w-4 text-blue-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">Import Repository</p>
                <p className="text-xs text-muted-foreground">Clone from GitHub, GitLab</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <Link href="/repositories" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors group">
              <div className="h-9 w-9 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0 group-hover:bg-violet-500/15 transition-colors">
                <Brain className="h-4 w-4 text-violet-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">AI Code Analysis</p>
                <p className="text-xs text-muted-foreground">Ask questions about your code</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <Link href="/pr-reviews" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors group">
              <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0 group-hover:bg-emerald-500/15 transition-colors">
                <GitPullRequest className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">Review Pull Request</p>
                <p className="text-xs text-muted-foreground">Analyze PR diffs with AI</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
            <Link href="/security" className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted transition-colors group">
              <div className="h-9 w-9 rounded-lg bg-rose-500/10 flex items-center justify-center shrink-0 group-hover:bg-rose-500/15 transition-colors">
                <TrendingUp className="h-4 w-4 text-rose-600" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium">Security Scan</p>
                <p className="text-xs text-muted-foreground">Find vulnerabilities in code</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground ml-auto shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Repositories + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Repositories */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm font-semibold">Recent Repositories</CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">Your latest connected repos</p>
              </div>
              <Link href="/repositories">
                <Button variant="ghost" size="sm" className="text-xs h-8">
                  View all <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="divide-y divide-border">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3 px-6 py-3.5">
                      <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                      <div className="flex-1 min-w-0">
                        <Skeleton className="h-4 w-32 mb-1.5" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                      <Skeleton className="h-5 w-16 rounded-md shrink-0" />
                    </div>
                  ))}
                </div>
              ) : repos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 px-6">
                  <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                    <FolderOpen className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium mb-1">No repositories yet</p>
                  <p className="text-xs text-muted-foreground text-center">Import your first repository to get started</p>
                  <Link href="/repositories/import" className="mt-4">
                    <Button size="sm" className="h-8">
                      <Plus className="h-3.5 w-3.5 mr-1.5" />
                      Import Repository
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {repos.slice(0, 5).map((repo) => (
                    <Link
                      key={repo.id}
                      href={`/workspace/${repo.id}`}
                      className="flex items-center justify-between gap-3 px-4 lg:px-6 py-3 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted shrink-0">
                          <GitBranch className="h-4 w-4 text-muted-foreground" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{repo.name}</p>
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            {repo.languageColor && (
                              <span
                                className="inline-block h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: repo.languageColor }}
                              />
                            )}
                            <span className="truncate">{repo.language || "Unknown"}</span>
                            <span className="text-muted-foreground/50">·</span>
                            <span className="truncate">{repo.filesCount || 0} files</span>
                          </div>
                        </div>
                      </div>
                      <Badge variant={statusColors[repo.status as keyof typeof statusColors] || "secondary"} className="shrink-0 text-[10px]">
                        {repo.status === "indexed" ? "Indexed" : repo.status === "processing" ? "Indexing" : "Failed"}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Activity Feed */}
        <div>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Activity</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="divide-y divide-border">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="flex items-start gap-3 px-6 py-3">
                      <Skeleton className="h-7 w-7 rounded-md shrink-0 mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <Skeleton className="h-3.5 w-full mb-1.5" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : repos.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 px-6">
                  <div className="h-12 w-12 rounded-xl bg-muted flex items-center justify-center mb-3">
                    <Clock className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium mb-1">No activity yet</p>
                  <p className="text-xs text-muted-foreground text-center">Activity will appear here as you use CodePilot</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {repos.slice(0, 5).map((repo) => (
                    <div key={repo.id} className="flex items-start gap-3 px-4 lg:px-6 py-3">
                      <div className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-md shrink-0 mt-0.5",
                        repo.status === "indexed" ? "bg-emerald-500/10" : repo.status === "processing" ? "bg-amber-500/10" : "bg-red-500/10"
                      )}>
                        {repo.status === "indexed" ? (
                          <FileCode className="h-3.5 w-3.5 text-emerald-600" />
                        ) : repo.status === "processing" ? (
                          <FlaskConical className="h-3.5 w-3.5 text-amber-600" />
                        ) : (
                          <GitPullRequest className="h-3.5 w-3.5 text-red-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm leading-snug">
                          <span className="font-medium">{repo.name}</span>
                          <span className="text-muted-foreground">
                            {repo.status === "indexed" ? " was indexed" : repo.status === "processing" ? " is being processed" : " indexing failed"}
                          </span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {repo.updatedAt ? new Date(repo.updatedAt).toLocaleDateString() : "Unknown"}
                          {repo.filesCount ? ` \u00b7 ${repo.filesCount} files` : ""}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
