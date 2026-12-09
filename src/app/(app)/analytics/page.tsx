"use client"

import React, { useState, useEffect } from "react"
import {
  GitBranch,
  Brain,
  FlaskConical,
  GitPullRequest,
  Shield,
  Loader2,
} from "lucide-react"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { api } from "@/lib/api"

const COLORS = ["#ef4444", "#f97316", "#f59e0b", "#3b82f6"]

export default function AnalyticsPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getAnalytics()
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl">
        <div>
          <Breadcrumbs items={[{ label: "Analytics" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Analytics</h1>
        </div>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  const stats = [
    { label: "Total Queries", value: String(data?.totalQueries || 0), icon: Brain, color: "text-primary" },
    { label: "Tests Generated", value: String(data?.totalTests || 0), icon: FlaskConical, color: "text-success" },
    { label: "PR Reviews", value: String(data?.totalPRs || 0), icon: GitPullRequest, color: "text-accent" },
    { label: "Security Findings", value: String(data?.totalFindings || 0), icon: Shield, color: "text-warning" },
  ]

  const severityData = [
    { name: "Critical", value: data?.criticalFindings || 0, color: COLORS[0] },
    { name: "High", value: data?.highFindings || 0, color: COLORS[1] },
    { name: "Medium", value: data?.mediumFindings || 0, color: COLORS[2] },
    { name: "Low", value: data?.lowFindings || 0, color: COLORS[3] },
  ]

  const weeklyData = data?.weeklyData || []

  const resolvedRate = data?.totalFindings
    ? Math.round(((data.resolvedFindings || 0) / data.totalFindings) * 100)
    : 0

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <Breadcrumbs items={[{ label: "Analytics" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Analytics</h1>
        <p className="text-sm text-muted-foreground">Track your development metrics and AI usage.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
              <p className="text-xl lg:text-2xl font-bold">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Weekly AI Query Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              {weeklyData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.12} vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11, fill: "currentColor", fillOpacity: 0.65 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "currentColor", fillOpacity: 0.65 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", fontSize: 12 }} />
                    <Area type="monotone" dataKey="queries" stroke="#2563eb" fill="#2563eb" fillOpacity={0.1} strokeWidth={2} name="AI Queries" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                  No activity data yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Security Severity Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-8">
              <div className="h-48 w-48 shrink-0">
                {severityData.some((s) => s.value > 0) ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={severityData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={3} dataKey="value">
                        {severityData.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                    No findings yet
                  </div>
                )}
              </div>
              <div className="space-y-3">
                {severityData.map((s) => (
                  <div key={s.name} className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded" style={{ backgroundColor: s.color }} />
                    <span className="text-sm">{s.name}</span>
                    <span className="text-sm font-bold ml-auto">{s.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Quick Stats</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { icon: GitBranch, label: "Repos Indexed", value: String(data?.reposCount || 0), color: "text-accent" },
              { icon: Shield, label: "Findings Resolved", value: `${resolvedRate}%`, color: "text-success" },
              { icon: FlaskConical, label: "Tests Passed", value: String(data?.totalPassed || 0), color: "text-primary" },
              { icon: FlaskConical, label: "Tests Failed", value: String(data?.totalFailed || 0), color: "text-error" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-3">
                <item.icon className={`h-4 w-4 ${item.color}`} />
                <span className="text-sm text-muted-foreground flex-1">{item.label}</span>
                <span className="text-sm font-bold">{item.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
