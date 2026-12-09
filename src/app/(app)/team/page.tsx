"use client"

import React, { useState, useEffect } from "react"
import { Users, Mail, MoreHorizontal, Crown, Shield, User, Trash2, Copy, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"

const roleConfig = {
  owner: { icon: Crown, color: "text-amber-500", variant: "warning" as const },
  admin: { icon: Shield, color: "text-primary", variant: "default" as const },
  member: { icon: User, color: "text-muted-foreground", variant: "secondary" as const },
}

interface Member {
  id: string
  name: string
  email: string
  role: keyof typeof roleConfig
  status?: string
}

interface PendingInvite {
  id: string
  token: string
  email: string
  name: string
  role: string
  status: string
  expired: boolean
  inviterName: string
  createdAt?: string
}

export default function TeamPage() {
  const [members, setMembers] = useState<Member[]>([])
  const [pending, setPending] = useState<PendingInvite[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [inviteEmail, setInviteEmail] = useState("")
  const [inviteName, setInviteName] = useState("")
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member")
  const [inviteLinkCopied, setInviteLinkCopied] = useState(false)
  const [devLink, setDevLink] = useState("")
  const [removeTarget, setRemoveTarget] = useState<Member | null>(null)
  const [revokeTarget, setRevokeTarget] = useState<PendingInvite | null>(null)
  const [inviting, setInviting] = useState(false)

  const applyTeamData = (list: unknown, invites: unknown) => {
    setMembers(list as Member[])
    setPending(((invites as PendingInvite[]) ?? []).filter((i) => i.status === "pending"))
    setLoadError(false)
  }

  const refresh = async () => {
    try {
      const [list, invites] = await Promise.all([
        api.getTeamMembers(),
        api.getPendingInvites().catch(() => []),
      ])
      applyTeamData(list, invites)
    } catch {
      setLoadError(true)
      toast.error("Failed to load team data")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    Promise.all([api.getTeamMembers(), api.getPendingInvites().catch(() => [])])
      .then(([list, invites]) => applyTeamData(list, invites))
      .catch(() => {
        setLoadError(true)
        toast.error("Failed to load team data")
      })
      .finally(() => setLoading(false))
  }, [])

  const invite = async () => {
    if (!inviteEmail.trim() || !inviteName.trim()) {
      toast.error("Enter name and email address")
      return
    }
    setInviting(true)
    setDevLink("")
    try {
      // Real email invitation — delivered over SMTP in real time.
      const result = await api.sendTeamInvite({ name: inviteName.trim(), email: inviteEmail.trim(), role: inviteRole })
      if (result.emailSent) {
        toast.success(`Invitation email sent to ${inviteEmail.trim()}`)
      } else if (result.devLink) {
        setDevLink(result.devLink)
        toast.success("Invite created — email service not configured, copy the link below")
      } else {
        toast.warning(`Invite saved but email failed: ${result.mailError || "SMTP error"}`)
      }
      setInviteEmail("")
      setInviteName("")
      setInviteRole("member")
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to send invite")
    } finally {
      setInviting(false)
    }
  }

  const resend = async (inv: PendingInvite) => {
    try {
      const result = await api.resendInvite(inv.token)
      if (result.emailSent) toast.success(`Invitation re-sent to ${inv.email}`)
      else if (result.devLink) {
        setDevLink(result.devLink)
        toast.success("Invite link refreshed — copy it below")
      } else toast.warning(`Resend saved but email failed: ${result.mailError || "SMTP error"}`)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to resend invite")
    }
  }

  const revoke = async () => {
    if (!revokeTarget) return
    try {
      await api.revokeInvite(revokeTarget.token)
      toast.success(`Invitation to ${revokeTarget.email} revoked`)
      setRevokeTarget(null)
      await refresh()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to revoke invite")
    }
  }

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const ta = document.createElement("textarea")
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand("copy")
      document.body.removeChild(ta)
    }
    toast.success(`${label} copied to clipboard`)
  }

  const copyInviteLink = () => {
    void copyText(`${window.location.origin}/signup?invite=true`, "Invite link")
    setInviteLinkCopied(true)
    setTimeout(() => setInviteLinkCopied(false), 2000)
  }

  const changeRole = async (id: string, newRole: "admin" | "member") => {
    try {
      await api.updateTeamMemberRole(id, newRole)
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, role: newRole } : m)))
      toast.success(`Role updated to ${newRole}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update role")
    }
  }

  const removeMember = async () => {
    if (!removeTarget) return
    try {
      await api.removeTeamMember(removeTarget.id)
      setMembers((prev) => prev.filter((m) => m.id !== removeTarget.id))
      toast.success(`${removeTarget.name} removed from team`)
      setRemoveTarget(null)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove member")
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Breadcrumbs items={[{ label: "Team" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Team Management</h1>
        <p className="text-sm text-muted-foreground">Manage your team members and permissions.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Invite Members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              placeholder="Name"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
            />
            <Input
              type="email"
              placeholder="Email address"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && invite()}
            />
            <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as "member" | "admin")}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="member">Member</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Button onClick={invite} disabled={inviting} className="w-full sm:w-auto">
              {inviting ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Mail className="h-4 w-4 mr-1.5" />}
              Send Invite
            </Button>
            <Button variant="outline" onClick={copyInviteLink} className="w-full sm:w-auto">
              {inviteLinkCopied ? (
                <><Check className="h-4 w-4 mr-1.5" /> Copied</>
              ) : (
                <><Copy className="h-4 w-4 mr-1.5" /> Copy Invite Link</>
              )}
            </Button>
          </div>
          {devLink && (
            <div className="rounded-lg border border-warning/40 bg-warning/5 p-3 text-xs space-y-2">
              <p className="font-medium">Email service not configured — share this invite link manually:</p>
              <p className="font-mono break-all text-muted-foreground">{devLink}</p>
              <Button size="sm" variant="outline" onClick={() => copyText(devLink, "Invite link")}>
                <Copy className="h-3 w-3 mr-1.5" /> Copy Link
              </Button>
            </div>
          )}
          <p className="text-[11px] text-muted-foreground">
            The teammate gets a real email with an accept link. After signing in with the invited address,
            they can access the team&apos;s repositories and data.
          </p>
        </CardContent>
      </Card>

      {pending.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Pending Invitations ({pending.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {pending.map((inv) => (
                <div key={inv.id} className="flex items-center gap-3 px-4 lg:px-6 py-3">
                  <Avatar className="h-9 w-9 shrink-0">
                    <AvatarFallback>{inv.name?.charAt(0) || "?"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">{inv.name}</p>
                      <Badge variant="secondary" className="text-[10px] capitalize shrink-0">{inv.role}</Badge>
                      {inv.expired && <Badge variant="error" className="text-[10px] shrink-0">expired</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{inv.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => resend(inv)}>
                      Resend
                    </Button>
                    <Button variant="ghost" size="sm" className="text-error" onClick={() => setRevokeTarget(inv)}>
                      Revoke
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Team Members ({members.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : members.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Users className="h-8 w-8 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">
                {loadError ? "Couldn't load team members" : "No team members yet"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {loadError
                  ? "Check your connection and refresh the page."
                  : "Invite your first team member above."}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {members.map((member) => {
                const config = roleConfig[member.role as keyof typeof roleConfig] || roleConfig.member
                const RoleIcon = config.icon
                return (
                  <div key={member.id} className="flex items-center gap-4 px-4 lg:px-6 py-4 hover:bg-muted/30 transition-colors">
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarFallback>{member.name?.charAt(0) || "?"}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium truncate">{member.name}</p>
                        <Badge variant={config.variant} className="text-[10px] capitalize shrink-0">
                          <RoleIcon className={`h-3 w-3 mr-1 ${config.color}`} />
                          {member.role}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{member.email}</p>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {member.role === "owner" ? (
                          <DropdownMenuItem disabled>
                            Owner role is protected
                          </DropdownMenuItem>
                        ) : (
                          <>
                            {member.role !== "admin" && (
                              <DropdownMenuItem onClick={() => changeRole(member.id, "admin")}>
                                Make Admin
                              </DropdownMenuItem>
                            )}
                            {member.role !== "member" && (
                              <DropdownMenuItem onClick={() => changeRole(member.id, "member")}>
                                Make Member
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem className="text-error" onClick={() => setRemoveTarget(member)}>
                              <Trash2 className="h-4 w-4 mr-2" />
                              Remove
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={!!removeTarget}
        onOpenChange={(o) => !o && setRemoveTarget(null)}
        title={`Remove ${removeTarget?.name}?`}
        description="They will lose access to all team repositories and data."
        confirmLabel="Remove"
        variant="destructive"
        onConfirm={removeMember}
      />
      <ConfirmDialog
        open={!!revokeTarget}
        onOpenChange={(o) => !o && setRevokeTarget(null)}
        title={`Revoke invitation to ${revokeTarget?.email}?`}
        description="The invite link will stop working immediately."
        confirmLabel="Revoke"
        variant="destructive"
        onConfirm={revoke}
      />
    </div>
  )
}
