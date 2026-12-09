"use client"

import React, { useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2, LogOut, Settings, User as UserIcon } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { useAuth } from "@/hooks/use-auth"

export default function ProfilePage() {
  const router = useRouter()
  const { user, loading, isAuthenticated, logout } = useAuth()
  const [logoutOpen, setLogoutOpen] = React.useState(false)

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace("/login")
    }
  }, [loading, isAuthenticated, router])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading profile...
      </div>
    )
  }

  if (!user) return null

  const initial = (user.name?.charAt(0) || user.email.charAt(0) || "U").toUpperCase()

  const handleLogout = () => {
    setLogoutOpen(false)
    logout()
    toast.success("Signed out")
    router.replace("/login")
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <Breadcrumbs items={[{ label: "Profile" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Profile</h1>
        <p className="text-sm text-muted-foreground">View your account details and sign out.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Account</CardTitle>
          <CardDescription className="text-xs">Your signed-in identity.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            {user.avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={user.avatar}
                alt={user.name}
                className="h-16 w-16 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary text-xl font-semibold shrink-0">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <p className="font-semibold truncate">{user.name}</p>
              <p className="text-sm text-muted-foreground truncate">{user.email}</p>
              <Badge variant="success" className="mt-1.5 text-[10px]">
                Signed in
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <UserIcon className="h-3 w-3" /> Name
              </p>
              <p className="font-medium mt-0.5 truncate">{user.name}</p>
            </div>
            <div className="p-3 bg-muted/50 rounded-lg">
              <p className="text-xs text-muted-foreground">Email</p>
              <p className="font-medium mt-0.5 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Link href="/settings" className="flex-1">
              <Button variant="outline" className="w-full">
                <Settings className="h-4 w-4 mr-2" />
                Edit in Settings
              </Button>
            </Link>
            <Button
              variant="outline"
              className="flex-1 text-error hover:text-error"
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut className="h-4 w-4 mr-2" />
              Log out
            </Button>
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={logoutOpen}
        onOpenChange={setLogoutOpen}
        title="Log out?"
        description="You will be signed out of Devnexa on this device."
        confirmLabel="Log out"
        onConfirm={handleLogout}
      />
    </div>
  )
}
