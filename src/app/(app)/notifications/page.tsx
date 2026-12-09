"use client"

import React, { useState, useEffect } from "react"
import { Bell, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { NotificationItem } from "@/components/ui/notification-item"
import { api } from "@/lib/api"

const filterOptions = ["All", "Unread", "Read"] as const

export default function NotificationsPage() {
  const [filter, setFilter] = useState<(typeof filterOptions)[number]>("All")
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.getNotifications()
      .then(setItems)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = items.filter((n) => {
    if (filter === "Unread") return !n.read
    if (filter === "Read") return n.read
    return true
  })

  const markAllRead = async () => {
    try {
      await api.markAllRead()
      setItems((prev) => prev.map((n) => ({ ...n, read: true })))
      toast.success("All notifications marked as read")
    } catch {
      toast.error("Failed to mark notifications")
    }
  }

  const markRead = async (id: string) => {
    try {
      await api.markNotificationRead(id)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    } catch {
      // silent
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Breadcrumbs items={[{ label: "Notifications" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">Notifications</h1>
          <p className="text-sm text-muted-foreground">Stay updated with your project activity.</p>
        </div>
        <Button variant="outline" size="sm" onClick={markAllRead} className="w-full sm:w-auto">
          <Check className="h-4 w-4 mr-1.5" />
          Mark all read
        </Button>
      </div>

      <div className="flex gap-2">
        {filterOptions.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              filter === f
                ? "bg-primary/10 text-primary"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            {f}
            {f === "Unread" && (
              <Badge variant="default" className="ml-1.5 text-[10px]">
                {items.filter((n) => !n.read).length}
              </Badge>
            )}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Bell className="h-8 w-8 text-muted-foreground mb-3" />
              <p className="text-sm font-medium">No notifications</p>
              <p className="text-xs text-muted-foreground mt-1">You&apos;re all caught up!</p>
            </div>
          ) : (
            filtered.map((n) => (
              <NotificationItem key={n.id} {...n} onMarkRead={markRead} />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  )
}
