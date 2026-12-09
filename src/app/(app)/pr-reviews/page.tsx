"use client"

import React, { useState, useEffect } from "react"
import {
  GitPullRequest,
  AlertTriangle,
  Shield,
  Zap,
  Lightbulb,
  Search,
  Loader2,
  FileCode,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { api } from "@/lib/api"

const severityVariant = {
  critical: "error" as const,
  high: "error" as const,
  medium: "warning" as const,
  low: "secondary" as const,
}

const typeVariant = {
  bug: "error" as const,
  security: "warning" as const,
  performance: "warning" as const,
  suggestion: "secondary" as const,
}

const typeLabels: Record<string, string> = {
  bug: "Potential Bug",
  security: "Security Issue",
  performance: "Performance Issue",
  suggestion: "Suggestion",
}

const typeFilters = ["All", "Bugs", "Security", "Performance"] as const

export default function PRReviewsPage() {
  const [analyzing, setAnalyzing] = useState(false)
  const [analyzed, setAnalyzed] = useState(false)
  const [prUrl, setPrUrl] = useState("")
  const [urlError, setUrlError] = useState("")
  const [typeFilter, setTypeFilter] = useState<(typeof typeFilters)[number]>("All")
  const [findings, setFindings] = useState<any>(null)
  const [reviews, setReviews] = useState<any[]>([])

  useEffect(() => {
    api.getPrReviews().then(setReviews).catch(() => {})
  }, [])

  const analyze = async () => {
    if (!/^https?:\/\/(github\.com|gitlab\.com|bitbucket\.org)\/.+\/(pull|merge_requests)\/\d+/.test(prUrl.trim())) {
      setUrlError("Enter a valid PR URL, e.g. https://github.com/owner/repo/pull/123")
      return
    }
    setUrlError("")
    setAnalyzed(false)
    setAnalyzing(true)
    try {
      const result = await api.createPrReview({ prUrl: prUrl.trim() })
      const f = result.findings || {}
      setFindings(f)
      setAnalyzed(true)
      setReviews((prev) => [result, ...prev])
      toast.success("PR analysis complete")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to analyze PR")
    } finally {
      setAnalyzing(false)
    }
  }

  const statCards = findings ? [
    { label: "Potential Bugs", value: findings.potentialBugs || 0, icon: AlertTriangle, color: "text-error" },
    { label: "Security Issues", value: findings.securityIssues || 0, icon: Shield, color: "text-warning" },
    { label: "Performance Issues", value: findings.performanceIssues || 0, icon: Zap, color: "text-amber-500" },
    { label: "Suggestions", value: findings.suggestions || 0, icon: Lightbulb, color: "text-primary" },
  ] : []

  const details = findings?.details || []
  const visibleFindings = details.filter((f: any) => {
    if (typeFilter === "All") return true
    if (typeFilter === "Bugs") return f.type === "bug"
    if (typeFilter === "Security") return f.type === "security"
    return f.type === "performance"
  })

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Breadcrumbs items={[{ label: "PR Reviews" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Pull Request Review</h1>
        <p className="text-sm text-muted-foreground">Analyze PRs for bugs, security issues, and improvements.</p>
      </div>

      <Card>
        <CardContent className="p-4 lg:p-6 space-y-3">
          <Label htmlFor="pr-url">Pull Request URL</Label>
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              id="pr-url"
              placeholder="https://github.com/owner/repo/pull/123"
              className="flex-1 font-mono text-xs"
              value={prUrl}
              onChange={(e) => setPrUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && analyze()}
              aria-invalid={!!urlError}
            />
            <Button onClick={analyze} disabled={analyzing} className="w-full sm:w-auto">
              {analyzing ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Analyzing...</>
              ) : (
                <><Search className="h-4 w-4 mr-2" /> Analyze PR</>
              )}
            </Button>
          </div>
          {urlError && <p className="text-xs text-error">{urlError}</p>}
        </CardContent>
      </Card>

      {analyzed && findings && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((stat) => (
              <Card key={stat.label}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <stat.icon className={`h-4 w-4 ${stat.color}`} />
                    <span className="text-2xl font-bold">{stat.value}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{stat.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <CardTitle className="text-sm">Findings ({visibleFindings.length})</CardTitle>
                <div className="flex gap-1 bg-muted rounded-lg p-1 overflow-x-auto">
                  {typeFilters.map((f) => (
                    <button
                      key={f}
                      onClick={() => setTypeFilter(f)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        typeFilter === f
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {visibleFindings.length === 0 ? (
                <EmptyState
                  icon={GitPullRequest}
                  title="No findings in this category"
                  description="Try a different filter to see other findings."
                />
              ) : (
                <div className="divide-y divide-border">
                  {visibleFindings.map((finding: any, i: number) => (
                    <div key={i} className="px-4 lg:px-6 py-4 hover:bg-muted/30 transition-colors">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={typeVariant[finding.type as keyof typeof typeVariant] || "secondary"}>
                              {typeLabels[finding.type] || finding.type}
                            </Badge>
                            <Badge variant={severityVariant[finding.severity as keyof typeof severityVariant] || "secondary"}>
                              {finding.severity}
                            </Badge>
                          </div>
                          <p className="text-sm">{finding.message}</p>
                          {finding.file && (
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <FileCode className="h-3 w-3 shrink-0" />
                              <span className="font-mono truncate">{finding.file}:{finding.line}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {!analyzed && reviews.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Recent Reviews</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {reviews.slice(0, 5).map((review) => (
                <div key={review.id} className="px-4 lg:px-6 py-3 hover:bg-muted/30 transition-colors">
                  <p className="text-sm font-mono truncate">{review.prUrl}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {review.status} · {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
