"use client"

import React, { useEffect, useRef, useState } from "react"
import {
  Send, User, Loader2, Copy, Check, Square,
  RotateCcw, Trash2, Download, ChevronDown, ExternalLink,
} from "lucide-react"
import { motion } from "framer-motion"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { MarkdownLite } from "./ChatMessage"
import { ChatbotLogo } from "./ChatbotLogo"
import { useChat } from "./useChat"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

const SUGGESTIONS = [
  { label: "Explain async/await", prompt: "Explain async/await in JavaScript with a short example." },
  { label: "Find bugs", prompt: "What are the most common bugs in a REST API and how do I find them?" },
  { label: "Write tests", prompt: "Show me how to write a unit test for a login function with Jest." },
  { label: "Review code", prompt: "What should I check when reviewing a pull request?" },
  { label: "Optimize SQL", prompt: "How do I optimize a slow SQL query? Give practical tips with examples." },
  { label: "Debug tips", prompt: "My app crashes with no error message. How do I debug it step by step?" },
]

function timeAgo(ts: number) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return "just now"
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return new Date(ts).toLocaleDateString()
}

export function ChatPanel({
  storageKey,
  compact = false,
  onExpand,
}: {
  storageKey: string
  compact?: boolean
  onExpand?: () => void
}) {
  const { messages, sending, send, stop, regenerate, clear, exportChat } = useChat(storageKey)
  const [input, setInput] = useState("")
  const [repos, setRepos] = useState<Array<{ id: string; name: string }>>([])
  const [repoId, setRepoId] = useState<string>("")
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    api.getRepositories().then((r) => setRepos(r.map((x: { id: string; name: string }) => ({ id: x.id, name: x.name })))).catch(() => {})
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const submit = (text?: string) => {
    const value = (text ?? input).trim()
    if (!value || sending) return
    send(value, repoId || undefined)
    setInput("")
    inputRef.current?.focus()
  }

  const copyMsg = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content)
    } catch {
      const ta = document.createElement("textarea")
      ta.value = content
      document.body.appendChild(ta)
      ta.select()
      document.execCommand("copy")
      document.body.removeChild(ta)
    }
    setCopiedId(id)
    toast.success("Copied to clipboard")
    setTimeout(() => setCopiedId(null), 2000)
  }

  const activeRepo = repos.find((r) => r.id === repoId)

  return (
    <div className={cn("flex flex-col min-h-0", compact ? "h-full" : "flex-1")}>
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border px-3 py-2.5 shrink-0">
        <ChatbotLogo className="h-8 w-8 shrink-0" iconClassName="h-4 w-4" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">CodePilot AI</p>
          <p className="text-[11px] text-muted-foreground truncate">
            {sending ? "Thinking…" : activeRepo ? `Context: ${activeRepo.name}` : "Ask me anything about code"}
          </p>
        </div>
        {onExpand && (
          <Button variant="ghost" size="icon" className="h-7 w-7" title="Open full page" onClick={onExpand}>
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        )}
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Regenerate last answer" onClick={regenerate} disabled={sending || messages.length === 0}>
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Export chat" onClick={exportChat} disabled={messages.length === 0}>
          <Download className="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" className="h-7 w-7" title="Clear chat" onClick={clear} disabled={sending || messages.length === 0}>
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Repo context picker */}
      {repos.length > 0 && (
        <div className="px-3 pt-2 shrink-0">
          <div className="relative">
            <select
              value={repoId}
              onChange={(e) => setRepoId(e.target.value)}
              className="w-full appearance-none rounded-lg border border-border bg-muted/40 pl-2.5 pr-8 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">No repo context (general chat)</option>
              {repos.map((r) => (
                <option key={r.id} value={r.id}>📦 {r.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          </div>
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0 px-3" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="flex flex-col items-center py-6">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="mb-3"
            >
              <ChatbotLogo className="h-14 w-14" iconClassName="h-6 w-6" />
            </motion.div>
            <p className="text-sm font-semibold mb-1">How can I help you code today?</p>
            <p className="text-xs text-muted-foreground text-center max-w-[260px] mb-4">
              Debugging, code review, tests, architecture — pick a starter or ask anything.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  onClick={() => submit(s.prompt)}
                  className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] hover:bg-primary/10 hover:border-primary/40 hover:text-primary transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3 py-3">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn("flex gap-2", msg.role === "user" && "justify-end")}
              >
                {msg.role === "assistant" && (
                  <ChatbotLogo className="h-6 w-6 shrink-0 mt-0.5" iconClassName="h-3 w-3" />
                )}
                <div className={cn("max-w-[85%] min-w-0", msg.role === "user" && "flex flex-col items-end")}>
                  <div
                    className={cn(
                      "rounded-xl px-3 py-2 text-[13px] leading-relaxed",
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-br-sm"
                        : "bg-muted rounded-bl-sm"
                    )}
                  >
                    {msg.role === "user" ? (
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    ) : msg.content ? (
                      <>
                        <MarkdownLite content={msg.content} />
                        {msg.streaming && <span className="inline-block w-1.5 h-4 ml-0.5 -mb-0.5 bg-primary animate-pulse rounded-sm" />}
                      </>
                    ) : (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-1 px-0.5">
                    <span className="text-[10px] text-muted-foreground">{timeAgo(msg.createdAt)}</span>
                    {msg.role === "assistant" && msg.content && !msg.streaming && (
                      <button
                        onClick={() => copyMsg(msg.id, msg.content)}
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title="Copy response"
                      >
                        {copiedId === msg.id ? <Check className="h-3 w-3 text-green-600" /> : <Copy className="h-3 w-3" />}
                      </button>
                    )}
                    {msg.repositoryId && (
                      <Badge variant="secondary" className="text-[9px] px-1 py-0">📦 repo</Badge>
                    )}
                  </div>
                </div>
                {msg.role === "user" && (
                  <Avatar className="h-6 w-6 shrink-0 mt-0.5">
                    <AvatarFallback className="bg-accent/15">
                      <User className="h-3 w-3 text-accent" />
                    </AvatarFallback>
                  </Avatar>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Input */}
      <div className="border-t border-border p-2.5 shrink-0">
        {sending ? (
          <Button variant="outline" size="sm" className="w-full mb-2" onClick={stop}>
            <Square className="h-3 w-3 mr-2" /> Stop generating
          </Button>
        ) : null}
        <div className="flex gap-1.5 items-end">
          <Textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                submit()
              }
            }}
            placeholder={activeRepo ? `Ask about ${activeRepo.name}…` : "Ask anything… (Enter to send)"}
            className="min-h-[40px] max-h-[120px] resize-none text-[13px]"
            rows={1}
          />
          <Button size="icon" className="h-10 w-10 shrink-0" onClick={() => submit()} disabled={!input.trim() || sending}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
