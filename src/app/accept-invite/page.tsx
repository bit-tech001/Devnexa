"use client"

import React, { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { MailCheck, Loader2, CheckCircle, AlertTriangle, Users } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Logo } from "@/components/ui/logo"
import { api } from "@/lib/api"
import { useAuth } from "@/hooks/use-auth"

interface InviteInfo {
  email: string
  name: string
  role: string
  status: string
  expired: boolean
  inviterName: string
}

function AcceptInviteInner() {
  const params = useSearchParams()
  const router = useRouter()
  const token = params.get("token") ?? ""
  const { user, loading: authLoading } = useAuth()
  const [invite, setInvite] = useState<InviteInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [accepting, setAccepting] = useState(false)
  const [accepted, setAccepted] = useState<{ role: string; workspaceOwner: { name: string } | null } | null>(null)

  useEffect(() => {
    let cancelled = false
    if (!token) {
      // No token in the URL — resolve as not-found asynchronously so no
      // setState runs in the synchronous effect body.
      Promise.resolve().then(() => {
        if (!cancelled) {
          setNotFound(true)
          setLoading(false)
        }
      })
      return () => {
        cancelled = true
      }
    }
    api.getInvite(token)
      .then((info) => {
        if (!cancelled) setInvite(info)
      })
      .catch(() => {
        if (!cancelled) setNotFound(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const accept = async () => {
    setAccepting(true)
    try {
      const result = await api.acceptInvite(token)
      setAccepted({ role: result.role, workspaceOwner: result.workspaceOwner })
      toast.success("Welcome to the team!")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to accept invitation")
    } finally {
      setAccepting(false)
    }
  }

  const emailMismatch =
    !!user && !!invite && user.email.trim().toLowerCase() !== invite.email.trim().toLowerCase()

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <Link href="/" aria-label="Devnexa home">
            <Logo />
          </Link>
        </div>
        <Card>
          <CardContent className="p-6">
            {loading || authLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : notFound || !invite ? (
              <div className="text-center py-4 space-y-2">
                <AlertTriangle className="h-8 w-8 text-warning mx-auto" />
                <p className="font-semibold">Invitation not found</p>
                <p className="text-xs text-muted-foreground">This link is invalid. Ask the inviter to send a fresh one.</p>
                <Button variant="outline" onClick={() => router.push("/login")}>Go to login</Button>
              </div>
            ) : accepted ? (
              <div className="text-center py-4 space-y-3">
                <CheckCircle className="h-10 w-10 text-success mx-auto" />
                <p className="text-lg font-bold">You&apos;re on the team!</p>
                <p className="text-sm text-muted-foreground">
                  Joined {accepted.workspaceOwner?.name ?? "the workspace"} as {accepted.role}.
                  You now have access to the team&apos;s repositories and data.
                </p>
                <div className="flex gap-2 justify-center pt-2">
                  <Button onClick={() => router.push("/repositories")}>View repositories</Button>
                  <Button variant="outline" onClick={() => router.push("/dashboard")}>Dashboard</Button>
                </div>
              </div>
            ) : invite.status === "accepted" ? (
              <div className="text-center py-4 space-y-2">
                <CheckCircle className="h-8 w-8 text-success mx-auto" />
                <p className="font-semibold">Already accepted</p>
                <p className="text-xs text-muted-foreground">This invitation was already used. Head to your workspace.</p>
                <Button onClick={() => router.push("/dashboard")}>Go to dashboard</Button>
              </div>
            ) : invite.status !== "pending" || invite.expired ? (
              <div className="text-center py-4 space-y-2">
                <AlertTriangle className="h-8 w-8 text-warning mx-auto" />
                <p className="font-semibold">
                  Invitation {invite.expired ? "expired" : invite.status}
                </p>
                <p className="text-xs text-muted-foreground">Ask {invite.inviterName} to resend the invitation.</p>
              </div>
            ) : !user ? (
              <div className="text-center py-2 space-y-3">
                <MailCheck className="h-10 w-10 text-primary mx-auto" />
                <p className="text-lg font-bold">You&apos;re invited!</p>
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{invite.inviterName}</span> invited{" "}
                  <span className="font-mono">{invite.email}</span> to join their team on Devnexa as{" "}
                  <Badge variant="secondary" className="capitalize">{invite.role}</Badge>
                </p>
                <p className="text-xs text-muted-foreground">
                  Sign up or log in with <span className="font-mono">{invite.email}</span> to accept —
                  you&apos;ll get access to the team&apos;s repositories and data.
                </p>
                <div className="flex gap-2 justify-center pt-1">
                  <Button asChild>
                    <Link href={`/signup?invite=${token}`}>Create account</Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link href={`/login?invite=${token}`}>Log in</Link>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-2 space-y-3">
                <Users className="h-10 w-10 text-primary mx-auto" />
                <p className="text-lg font-bold">Join {invite.inviterName}&apos;s team?</p>
                <p className="text-sm text-muted-foreground">
                  You&apos;re signed in as <span className="font-mono">{user.email}</span>.
                  Accepting joins you as <Badge variant="secondary" className="capitalize">{invite.role}</Badge> with
                  access to the team&apos;s repositories and data.
                </p>
                {emailMismatch && (
                  <p className="text-xs text-error">
                    This invitation was sent to {invite.email} — please sign in with that address to accept it.
                  </p>
                )}
                <Button onClick={accept} disabled={accepting || emailMismatch} className="w-full">
                  {accepting ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Joining…</>
                  ) : (
                    "Accept invitation"
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function AcceptInvitePage() {
  return (
    <Suspense>
      <AcceptInviteInner />
    </Suspense>
  )
}
