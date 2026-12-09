"use client"

import React, { useState, useEffect } from "react"
import { Users, Activity, GitBranch, Brain, Shield, Loader2, BarChart3, TrendingUp, Clock } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { api } from "@/lib/api"

export default function TeamDashboardPage() {
  const [stats, setStats] = useState<any>(null)
  const [activity, setActivity] = useState<any[]>([])
  const [contributions, setContributions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.getTeamStats().catch(() => null),
      api.getTeamActivity().catch(() => []),
      api.getTeamContributions().catch(() => []),
    ]).then(([s, a, c]) => {
      setStats(s)
      setActivity(a)
      setContributions(c)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl">
        <div>
          <Breadcrumbs items={[{ label: "Team Dashboard" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Team Dashboard</h1>
        </div>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  const statCards = [
    { label: "Team Members", value: stats?.members || 0, icon: Users, color: "text-primary" },
    { label: "Repositories", value: stats?.repositories || 0, icon: GitBranch, color: "text-accent" },
    { label: "AI Queries", value: stats?.aiQueries || 0, icon: Brain, color: "text-violet-600" },
    { label: "Security Findings", value: stats?.securityFindings || 0, icon: Shield, color: "text-amber-600" },
  ]

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <Breadcrumbs items={[{ label: "Team Dashboard" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Team Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of team activity, contributions, and shared resources.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <BarChart3 className="h-4 w-4" /> Member Contributions
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {contributions.length === 0 ? (
              <EmptyState icon={Activity} title="No activity yet" description="Team contributions will appear here." />
            ) : (
              <div className="divide-y divide-border">
                {contributions.slice(0, 10).map((c, i) => (
                  <div key={c.userId} className="px-4 lg:px-6 py-3 flex items-center gap-3">
                    <span className="text-xs font-bold text-muted-foreground w-5 text-right">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{c.userId.slice(0, 8)}...</p>
                      <p className="text-xs text-muted-foreground">{c.reposCount} repos · {c.actions} actions</p>
                    </div>
                    <div className="w-20 bg-muted rounded-full h-2 shrink-0">
                      <div className="bg-primary h-2 rounded-full" style={{ width: `${Math.min((c.actions / (contributions[0]?.actions || 1)) * 100, 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Clock className="h-4 w-4" /> Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {activity.length === 0 ? (
              <EmptyState icon={Activity} title="No activity" description="Team activity will appear here." />
            ) : (
              <div className="divide-y divide-border">
                {activity.slice(0, 10).map((act) => (
                  <div key={act.id} className="px-4 lg:px-6 py-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="text-[10px] shrink-0">{act.action}</Badge>
                      <span className="text-sm truncate">{act.entityName || act.entityType}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(act.createdAt).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="h-4 w-4" /> Team Member Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!stats?.memberActivity || stats.memberActivity.length === 0 ? (
            <EmptyState icon={Users} title="No members" description="Invite team members to see their activity." />
          ) : (
            <div className="divide-y divide-border">
              {stats.memberActivity.map((member: any, i: number) => (
                <div key={i} className="px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant="secondary" className="text-[10px] capitalize">{member.role}</Badge>
                    {member.lastActiveAt && (
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(member.lastActiveAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
