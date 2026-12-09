const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

function getToken(): string | null {
  if (typeof window === "undefined") return null
  return localStorage.getItem("cp_token")
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Request failed" }))
    throw new Error(body.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export const api = {
  login: (data: { email: string; password: string }) =>
    request<{ user: { id: string; name: string; email: string; avatar?: string }; token: string }>("/api/auth/login", { method: "POST", body: JSON.stringify(data) }),
  signup: (data: { name: string; email: string; password: string }) =>
    request<{ user: { id: string; name: string; email: string; avatar?: string }; token: string }>("/api/auth/signup", { method: "POST", body: JSON.stringify(data) }),
  me: () => request<{ id: string; name: string; email: string; avatar?: string }>("/api/auth/me"),

  // GitHub OAuth (additive — email/password endpoints unchanged)
  getGithubAuthUrl: () => `${API_BASE}/api/auth/github`,
  // Google OAuth
  getGoogleAuthUrl: () => `${API_BASE}/api/auth/google`,

  getRepositories: () => request<any[]>("/api/repositories"),
  getRepository: (id: string) => request<any>(`/api/repositories/${id}`),
  createRepository: (data: any) => request<any>("/api/repositories", { method: "POST", body: JSON.stringify(data) }),
  updateRepository: (id: string, data: any) => request<any>(`/api/repositories/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteRepository: (id: string) => request<any>(`/api/repositories/${id}`, { method: "DELETE" }),
  reindexRepository: (id: string) => request<any>(`/api/repositories/${id}`, { method: "PUT", body: JSON.stringify({ status: "processing" }) }),
  getFileTree: (id: string) => request<{ fileTree: any[] }>(`/api/repositories/${id}/files`),
  getFileContent: (id: string, file: string) => request<{ content: string | null }>(`/api/repositories/${id}/content?file=${encodeURIComponent(file)}`),
  pullRepository: (id: string) =>
    request<{ output: string; filesCount: number; status: string }>(`/api/repositories/${id}/pull`, { method: "POST" }),
  pushRepository: (id: string) =>
    request<{ output: string }>(`/api/repositories/${id}/push`, { method: "POST" }),

  getAiQueries: () => request<any[]>("/api/ai"),
  createAiQuery: (data: { prompt: string; type: string; repositoryId?: string; messages?: Array<{ role: "user" | "assistant"; content: string }> }) =>
    request<any>("/api/ai", { method: "POST", body: JSON.stringify(data) }),

  getSecurityFindings: (repositoryId: string) => request<any[]>(`/api/security/repository/${repositoryId}`),
  getAllSecurityFindings: () => request<any[]>("/api/security/all"),
  createSecurityFinding: (data: any) => request<any>("/api/security", { method: "POST", body: JSON.stringify(data) }),
  scanSecurity: (repositoryId: string) => request<{ findings: any[]; count: number; staticCount?: number; aiCount?: number; aiEnriched?: boolean; skippedDuplicates?: number }>("/api/security/scan", { method: "POST", body: JSON.stringify({ repositoryId }) }),
  resolveFinding: (id: string) => request<any>(`/api/security/${id}/resolve`, { method: "PATCH" }),

  getTestRuns: (repositoryId: string) => request<any[]>(`/api/tests/repository/${repositoryId}`),
  createTestRun: (data: any) => request<any>("/api/tests", { method: "POST", body: JSON.stringify(data) }),
  generateTests: (data: { repositoryId: string; file: string; framework: string }) =>
    request<any>("/api/tests/generate", { method: "POST", body: JSON.stringify(data) }),

  getPrReviews: () => request<any[]>("/api/pr-reviews"),
  createPrReview: (data: { prUrl: string; title?: string; repositoryId?: string }) =>
    request<any>("/api/pr-reviews", { method: "POST", body: JSON.stringify(data) }),
  getPrComments: (reviewId: string) => request<any[]>(`/api/pr-comments/review/${reviewId}`),
  createPrComment: (data: { reviewId: string; file?: string; line?: number; body: string }) =>
    request<any>("/api/pr-comments", { method: "POST", body: JSON.stringify(data) }),
  resolvePrComment: (id: string) => request<any>(`/api/pr-comments/${id}/resolve`, { method: "PATCH" }),

  getNotifications: () => request<any[]>("/api/notifications"),
  getUnreadCount: () => request<{ count: number }>("/api/notifications/unread-count"),
  markNotificationRead: (id: string) => request<any>(`/api/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => request<any>("/api/notifications/read-all", { method: "PATCH" }),

  getSettings: () => request<any>("/api/settings"),
  updateSettings: (data: any) => request<any>("/api/settings", { method: "PUT", body: JSON.stringify(data) }),

  getTeamMembers: () => request<any[]>("/api/team"),
  inviteTeamMember: (data: { name: string; email: string; role?: string }) =>
    request<any>("/api/team", { method: "POST", body: JSON.stringify(data) }),
  updateTeamMemberRole: (id: string, role: string) =>
    request<any>(`/api/team/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
  removeTeamMember: (id: string) => request<any>(`/api/team/${id}`, { method: "DELETE" }),

  // Email invitations (real SMTP mail + token accept flow)
  sendTeamInvite: (data: { name: string; email: string; role?: string }) =>
    request<{ invite: any; emailSent: boolean; devLink?: string; mailError?: string }>("/api/team-invites", { method: "POST", body: JSON.stringify(data) }),
  getPendingInvites: () => request<any[]>("/api/team-invites/pending"),
  getInvite: (token: string) => request<{ email: string; name: string; role: string; status: string; expired: boolean; inviterName: string }>(`/api/team-invites/${token}`),
  acceptInvite: (token: string) =>
    request<{ message: string; role: string; workspaceOwner: { id: string; name: string } | null }>(`/api/team-invites/${token}/accept`, { method: "POST" }),
  resendInvite: (token: string) =>
    request<{ emailSent: boolean; devLink?: string; mailError?: string }>(`/api/team-invites/${token}/resend`, { method: "POST" }),
  revokeInvite: (token: string) => request<{ message: string }>(`/api/team-invites/${token}`, { method: "DELETE" }),

  // User-managed provider keys (BYOK) — optional, server defaults apply
  getCredentials: () => request<Array<{ provider: string; configured: boolean; source: string; hint: string }>>("/api/credentials"),
  saveCredential: (provider: string, data: any) =>
    request<{ provider: string; configured: boolean }>(`/api/credentials/${provider}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCredential: (provider: string) =>
    request<{ provider: string; configured: boolean }>(`/api/credentials/${provider}`, { method: "DELETE" }),
  testCredential: (provider: string) =>
    request<{ ok: boolean; via?: string; model?: string; to?: string }>(`/api/credentials/${provider}/test`, { method: "POST" }),

  getAnalytics: () => request<any>("/api/analytics"),

  analyzeArchitecture: (repositoryId: string) =>
    request<any>("/api/architecture/analyze", { method: "POST", body: JSON.stringify({ repositoryId }) }),

  getAutoFixes: () => request<any[]>("/api/auto-fixes"),
  getAutoFix: (id: string) => request<any>(`/api/auto-fixes/${id}`),
  generateAutoFix: (data: { repositoryId: string; file: string; description: string; originalCode: string }) =>
    request<any>("/api/auto-fixes/generate", { method: "POST", body: JSON.stringify(data) }),
  applyAutoFix: (id: string) => request<any>(`/api/auto-fixes/${id}/apply`, { method: "PATCH" }),
  revertAutoFix: (id: string) => request<any>(`/api/auto-fixes/${id}/revert`, { method: "PATCH" }),
  deleteAutoFix: (id: string) => request<any>(`/api/auto-fixes/${id}`, { method: "DELETE" }),

  getPipelines: () => request<any[]>("/api/pipelines"),
  getPipeline: (id: string) => request<any>(`/api/pipelines/${id}`),
  createPipeline: (data: { repositoryId: string; name: string; provider: string; config?: any }) =>
    request<any>("/api/pipelines", { method: "POST", body: JSON.stringify(data) }),
  runPipeline: (id: string) => request<any>(`/api/pipelines/${id}/run`, { method: "POST" }),
  getPipelineRuns: (id: string) => request<any[]>(`/api/pipelines/${id}/runs`),
  updatePipeline: (id: string, data: any) => request<any>(`/api/pipelines/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePipeline: (id: string) => request<any>(`/api/pipelines/${id}`, { method: "DELETE" }),

  getWebhooks: () => request<any[]>("/api/webhooks"),
  createWebhook: (data: { repositoryId?: string; name: string; url: string; events?: string[] }) =>
    request<any>("/api/webhooks", { method: "POST", body: JSON.stringify(data) }),
  toggleWebhook: (id: string) => request<any>(`/api/webhooks/${id}/toggle`, { method: "PATCH" }),
  deleteWebhook: (id: string) => request<any>(`/api/webhooks/${id}`, { method: "DELETE" }),

  getTeamActivity: () => request<any[]>("/api/team-dashboard/activity"),
  getTeamStats: () => request<any>("/api/team-dashboard/stats"),
  getTeamContributions: () => request<any[]>("/api/team-dashboard/contributions"),

  getAuditLogs: () => request<any[]>("/api/enterprise/audit-logs"),
  getSsoConfigs: () => request<any[]>("/api/enterprise/sso"),
  createSsoConfig: (data: { provider: string; clientId?: string; clientSecret?: string; domain?: string }) =>
    request<any>("/api/enterprise/sso", { method: "POST", body: JSON.stringify(data) }),
  toggleSso: (id: string) => request<any>(`/api/enterprise/sso/${id}/toggle`, { method: "PATCH" }),
  getComplianceReports: () => request<any[]>("/api/enterprise/compliance"),
  generateComplianceReport: (data: { repositoryId?: string; type?: string }) =>
    request<any>("/api/enterprise/compliance/generate", { method: "POST", body: JSON.stringify(data) }),
  getAccessPolicies: () => request<any[]>("/api/enterprise/policies"),
  createAccessPolicy: (data: { name: string; resource: string; action: string; effect?: string }) =>
    request<any>("/api/enterprise/policies", { method: "POST", body: JSON.stringify(data) }),
  deleteAccessPolicy: (id: string) => request<any>(`/api/enterprise/policies/${id}`, { method: "DELETE" }),
  getSecurityDashboard: () => request<any>("/api/enterprise/security-dashboard"),

  getDbOverview: () => request<Array<{ table: string; count: number }>>("/api/admin-db/overview"),
  getDbTable: (table: string, params?: { search?: string; limit?: number; offset?: number }) => {
    const q = new URLSearchParams()
    if (params?.search) q.set("search", params.search)
    if (params?.limit) q.set("limit", String(params.limit))
    if (params?.offset) q.set("offset", String(params.offset))
    const qs = q.toString() ? `?${q.toString()}` : ""
    return request<{ table: string; total: number; limit: number; offset: number; columns: string[]; rows: any[] }>(`/api/admin-db/${table}${qs}`)
  },
}
