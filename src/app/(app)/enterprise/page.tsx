"use client"

import React, { useState, useEffect } from "react"
import { Shield, Key, FileCheck, Lock, Loader2, Plus, Trash2, CheckCircle, AlertTriangle, Clock, Eye, EyeOff } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { api } from "@/lib/api"

export default function EnterprisePage() {
  const [tab, setTab] = useState("audit")
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [ssoConfigs, setSsoConfigs] = useState<any[]>([])
  const [complianceReports, setComplianceReports] = useState<any[]>([])
  const [policies, setPolicies] = useState<any[]>([])
  const [dashboard, setDashboard] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showPolicy, setShowPolicy] = useState(false)
  const [policyName, setPolicyName] = useState("")
  const [policyResource, setPolicyResource] = useState("")
  const [policyAction, setPolicyAction] = useState("")
  const [deleteTarget, setDeleteTarget] = useState<any>(null)

  useEffect(() => {
    Promise.all([
      api.getAuditLogs().catch(() => []),
      api.getSsoConfigs().catch(() => []),
      api.getComplianceReports().catch(() => []),
      api.getAccessPolicies().catch(() => []),
      api.getSecurityDashboard().catch(() => null),
    ]).then(([a, s, c, p, d]) => {
      setAuditLogs(a)
      setSsoConfigs(s)
      setComplianceReports(c)
      setPolicies(p)
      setDashboard(d)
    }).finally(() => setLoading(false))
  }, [])

  const generateCompliance = async () => {
    try {
      const report = await api.generateComplianceReport({ type: "security" })
      setComplianceReports((prev) => [report, ...prev])
      toast.success("Compliance report generation started")
      setTimeout(() => {
        api.getComplianceReports().then(setComplianceReports).catch(() => {})
      }, 3000)
    } catch {
      toast.error("Failed to generate report")
    }
  }

  const createPolicy = async () => {
    if (!policyName.trim() || !policyResource.trim() || !policyAction.trim()) {
      toast.error("Fill in all fields")
      return
    }
    try {
      const policy = await api.createAccessPolicy({ name: policyName, resource: policyResource, action: policyAction })
      setPolicies((prev) => [policy, ...prev])
      setShowPolicy(false)
      setPolicyName("")
      setPolicyResource("")
      setPolicyAction("")
      toast.success("Policy created")
    } catch {
      toast.error("Failed to create policy")
    }
  }

  const deletePolicy = async () => {
    if (!deleteTarget) return
    try {
      await api.deleteAccessPolicy(deleteTarget.id)
      setPolicies((prev) => prev.filter((p) => p.id !== deleteTarget.id))
      toast.success("Policy deleted")
      setDeleteTarget(null)
    } catch {
      toast.error("Failed to delete policy")
    }
  }

  const toggleSso = async (id: string) => {
    try {
      const updated = await api.toggleSso(id)
      setSsoConfigs((prev) => prev.map((s) => s.id === id ? updated : s))
      toast.success("SSO configuration updated")
    } catch {
      toast.error("Failed to update SSO")
    }
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-6xl">
        <div>
          <Breadcrumbs items={[{ label: "Enterprise" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Enterprise Security & Compliance</h1>
        </div>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <Breadcrumbs items={[{ label: "Enterprise" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Enterprise Security & Compliance</h1>
        <p className="text-sm text-muted-foreground">Audit logs, SSO, RBAC policies, and compliance reports.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Audit Events", value: dashboard?.auditEvents || 0, icon: Eye, color: "text-primary" },
          { label: "Compliance Score", value: `${dashboard?.complianceScore || 0}%`, icon: FileCheck, color: "text-success" },
          { label: "Security Findings", value: dashboard?.totalFindings || 0, icon: Shield, color: "text-amber-600" },
          { label: "Access Policies", value: policies.length, icon: Lock, color: "text-accent" },
        ].map((stat) => (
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

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="audit" className="text-xs"><Eye className="h-3 w-3 mr-1" /> Audit Logs</TabsTrigger>
          <TabsTrigger value="sso" className="text-xs"><Key className="h-3 w-3 mr-1" /> SSO</TabsTrigger>
          <TabsTrigger value="compliance" className="text-xs"><FileCheck className="h-3 w-3 mr-1" /> Compliance</TabsTrigger>
          <TabsTrigger value="policies" className="text-xs"><Lock className="h-3 w-3 mr-1" /> RBAC Policies</TabsTrigger>
        </TabsList>

        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Audit Trail ({auditLogs.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {auditLogs.length === 0 ? (
                <EmptyState icon={Eye} title="No audit logs" description="Actions will be logged here." />
              ) : (
                <div className="divide-y divide-border">
                  {auditLogs.map((log) => (
                    <div key={log.id} className="px-4 lg:px-6 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary" className="text-[10px] shrink-0">{log.action}</Badge>
                        <span className="text-sm">{log.entityType}</span>
                        {log.entityName && <span className="text-sm text-muted-foreground">· {log.entityName}</span>}
                      </div>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>{new Date(log.createdAt).toLocaleString()}</span>
                        {log.ipAddress && <span className="font-mono">{log.ipAddress}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sso" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">SSO Configurations</CardTitle>
            </CardHeader>
            <CardContent>
              {ssoConfigs.length === 0 ? (
                <EmptyState icon={Key} title="No SSO configured" description="Set up Single Sign-On for your organization." />
              ) : (
                <div className="space-y-3">
                  {ssoConfigs.map((sso) => (
                    <div key={sso.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div>
                        <p className="text-sm font-medium capitalize">{sso.provider}</p>
                        <p className="text-xs text-muted-foreground">{sso.domain || "No domain set"}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={sso.enabled ? "success" : "secondary"}>
                          {sso.enabled ? "Enabled" : "Disabled"}
                        </Badge>
                        <Button variant="ghost" size="sm" onClick={() => toggleSso(sso.id)}>
                          {sso.enabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={generateCompliance}>
              <FileCheck className="h-4 w-4 mr-1.5" /> Generate Report
            </Button>
          </div>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Compliance Reports</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {complianceReports.length === 0 ? (
                <EmptyState icon={FileCheck} title="No reports" description="Generate your first compliance report." />
              ) : (
                <div className="divide-y divide-border">
                  {complianceReports.map((report) => (
                    <div key={report.id} className="px-4 lg:px-6 py-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium capitalize">{report.type}</span>
                            <Badge variant={report.status === "completed" ? "success" : "warning"}>{report.status}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {new Date(report.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {report.score != null && (
                          <div className="text-right">
                            <p className={`text-2xl font-bold ${report.score >= 80 ? "text-success" : report.score >= 60 ? "text-amber-500" : "text-error"}`}>
                              {report.score}%
                            </p>
                            <p className="text-[10px] text-muted-foreground">Score</p>
                          </div>
                        )}
                      </div>
                      {report.findings && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {Array.isArray(report.findings) && report.findings.map((f: any, i: number) => (
                            <Badge key={i} variant={f.status === "pass" ? "success" : f.status === "warn" ? "warning" : "error"} className="text-[10px]">
                              {f.status === "pass" ? <CheckCircle className="h-2.5 w-2.5 mr-1" /> : <AlertTriangle className="h-2.5 w-2.5 mr-1" />}
                              {f.rule}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="policies" className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowPolicy(true)}>
              <Plus className="h-4 w-4 mr-1.5" /> Add Policy
            </Button>
          </div>
          {showPolicy && (
            <Card>
              <CardHeader><CardTitle className="text-sm">New Access Policy</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Input placeholder="Policy name" value={policyName} onChange={(e) => setPolicyName(e.target.value)} />
                  <Input placeholder="Resource (e.g., repository)" value={policyResource} onChange={(e) => setPolicyResource(e.target.value)} />
                  <Input placeholder="Action (e.g., read, write)" value={policyAction} onChange={(e) => setPolicyAction(e.target.value)} />
                </div>
                <div className="flex gap-2">
                  <Button onClick={createPolicy}>Create</Button>
                  <Button variant="ghost" onClick={() => setShowPolicy(false)}>Cancel</Button>
                </div>
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">RBAC Policies ({policies.length})</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {policies.length === 0 ? (
                <EmptyState icon={Lock} title="No policies" description="Create access control policies." />
              ) : (
                <div className="divide-y divide-border">
                  {policies.map((policy) => (
                    <div key={policy.id} className="px-4 lg:px-6 py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">{policy.name}</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {policy.resource}:{policy.action} → {policy.effect}
                        </p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteTarget(policy)}>
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete this policy?"
        description="This access control policy will be permanently removed."
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={deletePolicy}
      />
    </div>
  )
}
