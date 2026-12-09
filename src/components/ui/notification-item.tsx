import React from "react"
import { cn } from "@/lib/utils"
import {
  GitPullRequest,
  Bug,
  Shield,
  FlaskConical,
  Code2,
  CheckCircle,
  AlertTriangle,
  type LucideIcon,
} from "lucide-react"

export interface NotificationItemProps {
  icon: string
  title: string
  description: string
  time: string
  read?: boolean
  className?: string
  onMarkRead?: (id: string) => void
  id?: string
}

const iconMap: Record<string, { icon: LucideIcon; color: string }> = {
  "git-pull-request": { icon: GitPullRequest, color: "text-primary" },
  bug: { icon: Bug, color: "text-error" },
  shield: { icon: Shield, color: "text-warning" },
  "flask-conical": { icon: FlaskConical, color: "text-success" },
  code: { icon: Code2, color: "text-accent" },
  "check-circle": { icon: CheckCircle, color: "text-success" },
  "alert-triangle": { icon: AlertTriangle, color: "text-warning" },
}

export function NotificationItem({ icon, title, description, time, read = false, className, onMarkRead, id }: NotificationItemProps) {
  const config = iconMap[icon] || iconMap["check-circle"]
  const Icon = config.icon
  return (
    <div
      className={cn(
        "flex items-start gap-3 px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border last:border-0",
        !read && "bg-primary/5",
        className
      )}
      onClick={() => {
        if (!read && onMarkRead && id) onMarkRead(id)
      }}
      role="button"
      tabIndex={0}
    >
      <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg bg-muted shrink-0 mt-0.5", config.color)}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm leading-snug", !read && "font-medium")}>{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{description}</p>
        <p className="text-xs text-muted-foreground mt-1">{time}</p>
      </div>
      {!read && (
        <div className="h-2 w-2 rounded-full bg-primary shrink-0 mt-2" />
      )}
    </div>
  )
}
