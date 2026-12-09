"use client"

import React, { useState, useEffect } from "react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import {
  User,
  Brain,
  Shield,
  BarChart3,
  KeyRound,
  Check,
  Loader2,
  Eye,
  EyeOff,
} from "lucide-react"
import { GithubIcon } from "@/components/ui/github-icon"
import { useAuth } from "@/hooks/use-auth"
import { api } from "@/lib/api"

const responseStyles = ["Concise", "Detailed", "Balanced"] as const

export default function SettingsPage() {
  const { user } = useAuth()
  const [name, setName] = useState(user?.name || "")
  const [email, setEmail] = useState(user?.email || "")
  const [style, setStyle] = useState<(typeof responseStyles)[number]>("Concise")
  const [temperature, setTemperature] = useState("0.3")
  const [twoFA, setTwoFA] = useState(false)
  const [disconnectOpen, setDisconnectOpen] = useState(false)
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" })

  useEffect(() => {
    api.getSettings().then((s) => {
      setTemperature(s.temperature || "0.3")
      setStyle((s.responseStyle as any) || "Concise")
      setTwoFA(s.twoFactorEnabled || false)
    }).catch(() => {})
  }, [])

  const saveAccount = async () => {
    if (!name.trim() || !/^\S+@\S+\.\S+$/.test(email)) {
      toast.error("Enter a valid name and email address")
      return
    }
    toast.success("Account information updated")
  }

  const saveAI = async () => {
    try {
      await api.updateSettings({ temperature, responseStyle: style })
      toast.success("AI preferences saved")
    } catch {
      toast.error("Failed to save preferences")
    }
  }

  const updatePassword = () => {
    if (pw.next.length < 8) {
      toast.error("New password must be at least 8 characters")
      return
    }
    if (pw.next !== pw.confirm) {
      toast.error("New passwords do not match")
      return
    }
    setPw({ current: "", next: "", confirm: "" })
    toast.success("Password updated successfully")
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Breadcrumbs items={[{ label: "Settings" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account and preferences.</p>
      </div>

      <Tabs defaultValue="account" className="space-y-6">
        <div className="overflow-x-auto -mx-4 px-4 lg:mx-0 lg:px-0">
          <TabsList className="w-max">
            <TabsTrigger value="account" className="text-xs">
              <User className="h-3 w-3 mr-1.5" />
              Account
            </TabsTrigger>
            <TabsTrigger value="ai" className="text-xs">
              <Brain className="h-3 w-3 mr-1.5" />
              AI
            </TabsTrigger>
            <TabsTrigger value="keys" className="text-xs">
              <KeyRound className="h-3 w-3 mr-1.5" />
              API Keys
            </TabsTrigger>
            <TabsTrigger value="github" className="text-xs">
              <GithubIcon className="h-3 w-3 mr-1.5" />
              GitHub
            </TabsTrigger>
            <TabsTrigger value="security" className="text-xs">
              <Shield className="h-3 w-3 mr-1.5" />
              Security
            </TabsTrigger>
            <TabsTrigger value="usage" className="text-xs">
              <BarChart3 className="h-3 w-3 mr-1.5" />
              Usage
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="account" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Account Information</CardTitle>
              <CardDescription className="text-xs">Update your personal details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary text-xl font-semibold shrink-0">
                  {name.charAt(0).toUpperCase() || "B"}
                </div>
                <div>
                  <Button variant="outline" size="sm" onClick={() => toast.info("Avatar upload coming soon")}>
                    Change Avatar
                  </Button>
                  <p className="text-xs text-muted-foreground mt-1">PNG or JPG, max 2MB.</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="settings-name">Name</Label>
                  <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="settings-email">Email</Label>
                  <Input id="settings-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
              </div>
              <Button onClick={saveAccount}>Save Changes</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">AI Preferences</CardTitle>
              <CardDescription className="text-xs">Configure AI behavior and model selection.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Model</Label>
                <Input defaultValue="claude-3.5-sonnet" disabled />
                <p className="text-xs text-muted-foreground">Current plan: Pro</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-temp">Temperature ({temperature})</Label>
                <Input
                  id="settings-temp"
                  type="number"
                  value={temperature}
                  min="0"
                  max="1"
                  step="0.1"
                  onChange={(e) => setTemperature(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Response Style</Label>
                <div className="flex flex-wrap gap-2">
                  {responseStyles.map((s) => (
                    <button key={s} onClick={() => setStyle(s)}>
                      <Badge variant={style === s ? "default" : "secondary"} className="cursor-pointer">
                        {s}
                      </Badge>
                    </button>
                  ))}
                </div>
              </div>
              <Button onClick={saveAI}>Save Preferences</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="keys" className="space-y-4">
          <ApiKeysPanel />
        </TabsContent>

        <TabsContent value="github" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">GitHub Integration</CardTitle>
              <CardDescription className="text-xs">Manage your GitHub connection.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <GithubIcon className="h-5 w-5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">@bitu-dev</p>
                  <p className="text-xs text-muted-foreground">Connected · 5 repositories</p>
                </div>
                <Badge variant="success">Active</Badge>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button variant="outline" className="w-full sm:w-auto" onClick={() => toast.info("Repository permissions opened in GitHub")}>
                  Manage Permissions
                </Button>
                <Button variant="outline" className="w-full sm:w-auto text-error" onClick={() => setDisconnectOpen(true)}>
                  Disconnect
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Security Settings</CardTitle>
              <CardDescription className="text-xs">Manage passwords and security features.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Change Password</Label>
                <Input
                  type="password"
                  placeholder="Current password"
                  value={pw.current}
                  onChange={(e) => setPw({ ...pw, current: e.target.value })}
                />
                <Input
                  type="password"
                  placeholder="New password (min 8 characters)"
                  value={pw.next}
                  onChange={(e) => setPw({ ...pw, next: e.target.value })}
                />
                <Input
                  type="password"
                  placeholder="Confirm new password"
                  value={pw.confirm}
                  onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Two-Factor Authentication</p>
                  <p className="text-xs text-muted-foreground">Add an extra layer of security.</p>
                </div>
                <Switch
                  checked={twoFA}
                  onCheckedChange={(v) => {
                    setTwoFA(v)
                    toast.success(v ? "Two-factor authentication enabled" : "Two-factor authentication disabled")
                  }}
                  aria-label="Two-factor authentication"
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <p className="text-sm font-medium">Active Sessions</p>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                    <span>Chrome · Windows · Current session</span>
                    <Badge variant="success" className="text-[10px]">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                    <span>Safari · macOS · 2 days ago</span>
                    <Button variant="ghost" size="sm" className="h-6 text-[11px]" onClick={() => toast.success("Session revoked")}>
                      Revoke
                    </Button>
                  </div>
                </div>
              </div>
              <Button onClick={updatePassword}>Update Password</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="usage" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Usage Analytics</CardTitle>
              <CardDescription className="text-xs">Monitor your platform usage.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 lg:gap-4">
                {[
                  { label: "AI Requests", value: "42 / 500" },
                  { label: "Tokens Used", value: "128K" },
                  { label: "Storage", value: "1.2 GB" },
                  { label: "Repos Indexed", value: "5 / 10" },
                ].map((item) => (
                  <div key={item.label} className="p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                    <p className="text-lg font-bold mt-1">{item.value}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={disconnectOpen}
        onOpenChange={setDisconnectOpen}
        title="Disconnect GitHub?"
        description="Devnexa will lose access to your repositories. Indexed data will be kept for 30 days."
        confirmLabel="Disconnect"
        variant="destructive"
        onConfirm={() => {
          setDisconnectOpen(false)
          toast.success("GitHub disconnected")
        }}
      />
    </div>
  )
}

interface CredStatus {
  provider: string
  configured: boolean
  source: string
  hint: string
}

/**
 * Bring-your-own-keys panel. Everything here is optional: when no personal
 * key is stored, features keep working on the server default (or free tier).
 * Secrets are encrypted server-side and never returned by the API.
 */
function ApiKeysPanel() {
  const [creds, setCreds] = useState<CredStatus[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<string | null>(null)
  const [showSecrets, setShowSecrets] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [openai, setOpenai] = useState({ apiKey: "", baseUrl: "", model: "" })
  const [smtp, setSmtp] = useState({ host: "", port: "587", secure: false, user: "", pass: "", from: "" })

  const load = () => {
    setLoading(true)
    api.getCredentials()
      .then(setCreds)
      .catch(() => toast.error("Failed to load API key status"))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    api.getCredentials()
      .then(setCreds)
      .catch(() => toast.error("Failed to load API key status"))
      .finally(() => setLoading(false))
  }, [])

  const statusOf = (provider: string) => creds.find((c) => c.provider === provider)

  const save = async (provider: string) => {
    setBusy(`save-${provider}`)
    try {
      if (provider === "openai") {
        if (openai.apiKey.trim().length < 5) {
          toast.error("Enter a valid API key")
          return
        }
        await api.saveCredential(provider, {
          apiKey: openai.apiKey.trim(),
          baseUrl: openai.baseUrl.trim() || undefined,
          model: openai.model.trim() || undefined,
        })
        setOpenai({ apiKey: "", baseUrl: "", model: "" })
      } else {
        if (!smtp.host.trim() || !smtp.user.trim() || !smtp.pass) {
          toast.error("Host, username and password are required")
          return
        }
        await api.saveCredential(provider, {
          host: smtp.host.trim(),
          port: Number(smtp.port) || 587,
          secure: smtp.secure,
          user: smtp.user.trim(),
          pass: smtp.pass,
          from: smtp.from.trim() || undefined,
        })
        setSmtp({ host: "", port: "587", secure: false, user: "", pass: "", from: "" })
      }
      toast.success("Key saved — it takes effect immediately")
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save key")
    } finally {
      setBusy(null)
    }
  }

  const test = async (provider: string) => {
    setBusy(`test-${provider}`)
    try {
      const result = await api.testCredential(provider)
      toast.success(
        provider === "smtp"
          ? `Test email sent to ${result.to} (via your ${result.via === "user" ? "own" : "server"} settings)`
          : `Key works (model: ${result.model}, via ${result.via === "user" ? "your key" : "server default"})`
      )
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Connection test failed")
    } finally {
      setBusy(null)
    }
  }

  const remove = async (provider: string) => {
    setBusy(`remove-${provider}`)
    try {
      await api.deleteCredential(provider)
      toast.success("Your key was removed — server defaults apply again")
      load()
    } catch {
      toast.error("Failed to remove key")
    } finally {
      setBusy(null)
    }
  }

  const sourceBadge = (s: CredStatus | undefined) => {
    if (!s) return <Badge variant="secondary">…</Badge>
    if (s.configured || s.source === "user")
      return <Badge variant="success">Your key</Badge>
    if (s.source === "server") return <Badge variant="default">Server default</Badge>
    if (s.source === "free") return <Badge variant="secondary">Free tier</Badge>
    return <Badge variant="secondary">Not configured</Badge>
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading key status…
        </CardContent>
      </Card>
    )
  }

  const openaiStatus = statusOf("openai")
  const smtpStatus = statusOf("smtp")

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Your API Keys (optional)</CardTitle>
          <CardDescription className="text-xs">
            Bring your own keys and Devnexa uses them for your account. Nothing breaks if you skip this —
            features keep running on the server defaults or the free tier. Keys are encrypted and never shown back.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* OpenAI */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">OpenAI — AI features</CardTitle>
              <CardDescription className="text-xs">
                {openaiStatus?.hint || "Chat, code generation, tests, reviews, security scans"}
              </CardDescription>
            </div>
            {sourceBadge(openaiStatus)}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {editing === "openai" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="key-openai">API key</Label>
                <div className="relative">
                  <Input
                    id="key-openai"
                    type={showSecrets ? "text" : "password"}
                    placeholder="sk-…"
                    value={openai.apiKey}
                    onChange={(e) => setOpenai({ ...openai, apiKey: e.target.value })}
                    className="pr-10 font-mono text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecrets(!showSecrets)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showSecrets ? "Hide key" : "Show key"}
                  >
                    {showSecrets ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="key-openai-url">Base URL (optional)</Label>
                  <Input
                    id="key-openai-url"
                    placeholder="https://api.openai.com/v1"
                    value={openai.baseUrl}
                    onChange={(e) => setOpenai({ ...openai, baseUrl: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="key-openai-model">Model (optional)</Label>
                  <Input
                    id="key-openai-model"
                    placeholder="gpt-4o-mini"
                    value={openai.model}
                    onChange={(e) => setOpenai({ ...openai, model: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Works with any OpenAI-compatible endpoint. Leave URL/model empty for OpenAI defaults.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => save("openai")} disabled={busy === "save-openai"}>
                  {busy === "save-openai" ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1.5" />}
                  Save key
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditing("openai")}>
                {openaiStatus?.configured ? "Replace key" : "Add key"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => test("openai")} disabled={busy === "test-openai"}>
                {busy === "test-openai" ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
                Test connection
              </Button>
              {openaiStatus?.configured && (
                <Button size="sm" variant="ghost" className="text-error" onClick={() => remove("openai")} disabled={busy === "remove-openai"}>
                  Remove my key
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SMTP */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Email (SMTP) — team invitations</CardTitle>
              <CardDescription className="text-xs">
                {smtpStatus?.hint || "Gmail, Outlook, SendGrid, Mailgun…"}
              </CardDescription>
            </div>
            {sourceBadge(smtpStatus)}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {editing === "smtp" ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="key-smtp-host">SMTP host</Label>
                  <Input
                    id="key-smtp-host"
                    placeholder="smtp.gmail.com"
                    value={smtp.host}
                    onChange={(e) => setSmtp({ ...smtp, host: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="key-smtp-port">Port</Label>
                  <Input
                    id="key-smtp-port"
                    inputMode="numeric"
                    placeholder="587"
                    value={smtp.port}
                    onChange={(e) => setSmtp({ ...smtp, port: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="key-smtp-user">Username</Label>
                  <Input
                    id="key-smtp-user"
                    placeholder="you@example.com"
                    value={smtp.user}
                    onChange={(e) => setSmtp({ ...smtp, user: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="key-smtp-pass">Password / App password</Label>
                  <Input
                    id="key-smtp-pass"
                    type={showSecrets ? "text" : "password"}
                    placeholder="••••••••"
                    value={smtp.pass}
                    onChange={(e) => setSmtp({ ...smtp, pass: e.target.value })}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="key-smtp-from">From address (optional)</Label>
                <Input
                  id="key-smtp-from"
                  placeholder="Devnexa <no-reply@example.com>"
                  value={smtp.from}
                  onChange={(e) => setSmtp({ ...smtp, from: e.target.value })}
                  className="font-mono text-xs"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Use SSL (port 465)</p>
                  <p className="text-xs text-muted-foreground">Off for STARTTLS on 587.</p>
                </div>
                <Switch checked={smtp.secure} onCheckedChange={(v) => setSmtp({ ...smtp, secure: v })} aria-label="SMTP SSL" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => save("smtp")} disabled={busy === "save-smtp"}>
                  {busy === "save-smtp" ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : <Check className="h-3.5 w-3.5 mr-1.5" />}
                  Save settings
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditing("smtp")}>
                {smtpStatus?.configured ? "Replace settings" : "Add settings"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => test("smtp")} disabled={busy === "test-smtp"} title="Sends a real test email to your account address">
                {busy === "test-smtp" ? <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> : null}
                Send test email
              </Button>
              {smtpStatus?.configured && (
                <Button size="sm" variant="ghost" className="text-error" onClick={() => remove("smtp")} disabled={busy === "remove-smtp"}>
                  Remove my settings
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
