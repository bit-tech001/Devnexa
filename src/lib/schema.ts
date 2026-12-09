import { pgTable, uuid, varchar, text, timestamp, integer, boolean, jsonb, pgEnum } from "drizzle-orm/pg-core"

export const userRoleEnum = pgEnum("user_role", ["owner", "admin", "member"])
export const repoStatusEnum = pgEnum("repo_status", ["indexed", "processing", "failed"])
export const severityEnum = pgEnum("severity", ["critical", "high", "medium", "low"])
export const findingStatusEnum = pgEnum("finding_status", ["open", "resolved"])
export const reviewStatusEnum = pgEnum("review_status", ["pending", "approved", "changes_requested", "commented"])
export const pipelineStatusEnum = pgEnum("pipeline_status", ["idle", "running", "passed", "failed", "cancelled"])
export const auditActionEnum = pgEnum("audit_action", ["create", "update", "delete", "login", "logout", "approve", "reject", "export"])

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  avatar: text("avatar"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const sessions = pgTable("sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// OAuth provider tokens (e.g. GitHub) — access token stored AES-256-GCM
// encrypted. Used for git pull/push on the user's behalf.
export const oauthTokens = pgTable("oauth_tokens", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull().unique(),
  provider: varchar("provider", { length: 50 }).default("github").notNull(),
  accessToken: text("access_token").notNull(),
  scope: varchar("scope", { length: 255 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const repositories = pgTable("repositories", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  owner: varchar("owner", { length: 255 }).notNull(),
  url: text("url"),
  language: varchar("language", { length: 100 }),
  languageColor: varchar("language_color", { length: 20 }),
  status: repoStatusEnum("status").default("processing").notNull(),
  filesCount: integer("files_count").default(0),
  fileTree: jsonb("file_tree"),
  fileContents: jsonb("file_contents"),
  lastIndexedAt: timestamp("last_indexed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const aiQueries = pgTable("ai_queries", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "set null" }),
  prompt: text("prompt").notNull(),
  response: text("response"),
  type: varchar("type", { length: 50 }).notNull(),
  tokensUsed: integer("tokens_used").default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const securityFindings = pgTable("security_findings", {
  id: uuid("id").defaultRandom().primaryKey(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "cascade" }).notNull(),
  severity: severityEnum("severity").notNull(),
  issue: text("issue").notNull(),
  file: varchar("file", { length: 500 }).notNull(),
  line: integer("line"),
  status: findingStatusEnum("status").default("open").notNull(),
  remediation: text("remediation"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const prReviews = pgTable("pr_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "set null" }),
  prUrl: text("pr_url").notNull(),
  title: varchar("title", { length: 500 }),
  findings: jsonb("findings"),
  status: varchar("status", { length: 50 }).default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const testRuns = pgTable("test_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "cascade" }).notNull(),
  file: varchar("file", { length: 500 }),
  framework: varchar("framework", { length: 50 }),
  totalTests: integer("total_tests").default(0),
  passed: integer("passed").default(0),
  failed: integer("failed").default(0),
  duration: varchar("duration", { length: 50 }),
  generatedCode: text("generated_code"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const notifications = pgTable("notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  icon: varchar("icon", { length: 50 }),
  title: varchar("title", { length: 500 }).notNull(),
  description: text("description"),
  read: boolean("read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// User-managed provider credentials (BYOK). Secrets are stored AES-256-GCM
// encrypted; only non-secret hints are ever returned by the API.
// Resolution order everywhere: user's key -> server env (.env) -> free default.
export const providerCredentials = pgTable("provider_credentials", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  provider: varchar("provider", { length: 50 }).notNull(),
  encrypted: text("encrypted").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const teamMembers = pgTable("team_members", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  role: userRoleEnum("role").default("member").notNull(),
  invitedAt: timestamp("invited_at").defaultNow().notNull(),
  lastActiveAt: timestamp("last_active_at"),
  status: varchar("status", { length: 20 }).default("active").notNull(),
})

// Team invitations — email token flow. Accepting links the invitee's user
// account to the inviter's workspace (shared access to team data).
export const teamInvites = pgTable("team_invites", {
  id: uuid("id").defaultRandom().primaryKey(),
  inviterUserId: uuid("inviter_user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  role: userRoleEnum("role").default("member").notNull(),
  token: text("token").notNull().unique(),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedUserId: uuid("accepted_user_id").references(() => users.id, { onDelete: "set null" }),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const settings = pgTable("settings", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull().unique(),
  aiModel: varchar("ai_model", { length: 100 }).default("claude-3.5-sonnet"),
  temperature: varchar("temperature", { length: 10 }).default("0.3"),
  responseStyle: varchar("response_style", { length: 50 }).default("Concise"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

// Phase 2: Enhanced PR Reviews
export const prComments = pgTable("pr_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  reviewId: uuid("review_id").references(() => prReviews.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  file: varchar("file", { length: 500 }),
  line: integer("line"),
  side: varchar("side", { length: 10 }).default("right"),
  body: text("body").notNull(),
  resolved: boolean("resolved").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const prReviewAssignments = pgTable("pr_review_assignments", {
  id: uuid("id").defaultRandom().primaryKey(),
  reviewId: uuid("review_id").references(() => prReviews.id, { onDelete: "cascade" }).notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  status: reviewStatusEnum("status").default("pending").notNull(),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
})

// Phase 3: Automated Fixes
export const autoFixes = pgTable("auto_fixes", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "cascade" }).notNull(),
  file: varchar("file", { length: 500 }).notNull(),
  description: text("description").notNull(),
  originalCode: text("original_code").notNull(),
  fixedCode: text("fixed_code").notNull(),
  status: varchar("status", { length: 20 }).default("pending").notNull(),
  appliedAt: timestamp("applied_at"),
  revertedAt: timestamp("reverted_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// Phase 4: CI/CD Integration
export const pipelines = pgTable("pipelines", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  provider: varchar("provider", { length: 50 }).notNull(),
  config: jsonb("config"),
  status: pipelineStatusEnum("status").default("idle").notNull(),
  lastRunAt: timestamp("last_run_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const pipelineRuns = pgTable("pipeline_runs", {
  id: uuid("id").defaultRandom().primaryKey(),
  pipelineId: uuid("pipeline_id").references(() => pipelines.id, { onDelete: "cascade" }).notNull(),
  status: pipelineStatusEnum("status").default("running").notNull(),
  commitSha: varchar("commit_sha", { length: 40 }),
  branch: varchar("branch", { length: 255 }),
  triggeredBy: varchar("triggered_by", { length: 255 }),
  logs: text("logs"),
  duration: integer("duration"),
  startedAt: timestamp("started_at").defaultNow().notNull(),
  finishedAt: timestamp("finished_at"),
})

export const webhooks = pgTable("webhooks", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 255 }).notNull(),
  url: text("url").notNull(),
  secret: varchar("secret", { length: 255 }),
  events: jsonb("events").default(["push", "pull_request"]),
  active: boolean("active").default(true).notNull(),
  lastTriggeredAt: timestamp("last_triggered_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// Phase 5: Team Dashboards
export const teamActivity = pgTable("team_activity", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: uuid("entity_id"),
  entityName: varchar("entity_name", { length: 255 }),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

// Phase 6: Enterprise Security/Compliance
export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  action: auditActionEnum("action").notNull(),
  entityType: varchar("entity_type", { length: 50 }).notNull(),
  entityId: uuid("entity_id"),
  entityName: varchar("entity_name", { length: 255 }),
  details: jsonb("details"),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})

export const ssoConfigs = pgTable("sso_configs", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  provider: varchar("provider", { length: 50 }).notNull(),
  clientId: varchar("client_id", { length: 255 }),
  clientSecret: text("client_secret"),
  domain: varchar("domain", { length: 255 }),
  enabled: boolean("enabled").default(false).notNull(),
  config: jsonb("config"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
})

export const complianceReports = pgTable("compliance_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  repositoryId: uuid("repository_id").references(() => repositories.id, { onDelete: "set null" }),
  type: varchar("type", { length: 50 }).notNull(),
  status: varchar("status", { length: 20 }).default("running").notNull(),
  score: integer("score"),
  findings: jsonb("findings"),
  report: jsonb("report"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
})

export const accessPolicies = pgTable("access_policies", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  resource: varchar("resource", { length: 100 }).notNull(),
  action: varchar("action", { length: 50 }).notNull(),
  effect: varchar("effect", { length: 10 }).default("allow").notNull(),
  conditions: jsonb("conditions"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
})
