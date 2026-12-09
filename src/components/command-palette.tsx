"use client"

import React, { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  Search,
  GitBranch,
  FileCode,
  MessageSquare,
  Bug,
  Code2,
  FlaskConical,
  GitPullRequest,
  LayoutDashboard,
  Settings,
  Command as CommandIcon,
} from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface Command {
  label: string
  hint?: string
  icon: React.ElementType
  action: () => void
  keywords?: string
}

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const router = useRouter()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => {
    if (open) {
      setQuery("")
      setActive(0)
    }
  }, [open])

  const commands: Command[] = useMemo(
    () => [
      { label: "Go to Dashboard", icon: LayoutDashboard, keywords: "home overview", action: () => router.push("/dashboard") },
      { label: "Search repository", icon: Search, keywords: "find files code", action: () => router.push("/repositories") },
      { label: "Open file in workspace", icon: FileCode, keywords: "editor code", action: () => router.push("/workspace/1") },
      { label: "Ask AI", icon: MessageSquare, keywords: "chat assistant question", action: () => router.push("/workspace/1") },
      { label: "Debug issue", icon: Bug, keywords: "error fix stack trace", action: () => router.push("/debug") },
      { label: "Generate code", icon: Code2, keywords: "playground create build", action: () => router.push("/playground") },
      { label: "Run tests", icon: FlaskConical, keywords: "test jest generate", action: () => router.push("/tests") },
      { label: "Review PR", icon: GitPullRequest, keywords: "pull request review", action: () => router.push("/pr-reviews") },
      { label: "Import repository", icon: GitBranch, keywords: "github add clone", action: () => router.push("/repositories/import") },
      { label: "Open settings", icon: Settings, keywords: "preferences account", action: () => router.push("/settings") },
    ],
    [router]
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.keywords?.includes(q)
    )
  }, [commands, query])

  const run = (cmd: Command) => {
    setOpen(false)
    cmd.action()
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, filtered.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === "Enter" && filtered[active]) {
      run(filtered[active])
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[520px] p-0 gap-0 overflow-hidden top-[20%] translate-y-0">
        <DialogTitle className="sr-only">Command palette</DialogTitle>
        <div className="flex items-center gap-2 px-4 border-b border-border">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
            placeholder="Type a command or search..."
            className="border-0 shadow-none focus-visible:ring-0 h-12 text-sm"
            autoFocus
          />
          <kbd className="hidden sm:flex items-center gap-0.5 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground font-mono shrink-0">
            <CommandIcon className="h-2.5 w-2.5" />K
          </kbd>
        </div>
        <div className="max-h-[320px] overflow-y-auto p-1.5">
          {filtered.length === 0 && (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No commands found for &ldquo;{query}&rdquo;
            </p>
          )}
          {filtered.map((cmd, i) => (
            <button
              key={cmd.label}
              onMouseEnter={() => setActive(i)}
              onClick={() => run(cmd)}
              className={cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors text-left",
                i === active ? "bg-primary/10 text-foreground" : "text-muted-foreground"
              )}
            >
              <cmd.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{cmd.label}</span>
              {cmd.hint && <span className="text-xs text-muted-foreground">{cmd.hint}</span>}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 px-4 py-2 border-t border-border text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><kbd className="px-1 bg-muted rounded">↑↓</kbd> navigate</span>
          <span className="flex items-center gap-1"><kbd className="px-1 bg-muted rounded">↵</kbd> select</span>
          <span className="flex items-center gap-1"><kbd className="px-1 bg-muted rounded">esc</kbd> close</span>
        </div>
      </DialogContent>
    </Dialog>
  )
}
