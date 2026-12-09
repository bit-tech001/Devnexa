"use client"

import React, { useEffect, useState } from "react"
import { Plus, History, MessageSquare, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChatPanel } from "@/components/chatbot/ChatPanel"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

interface HistoryItem {
  id: string
  prompt: string
  response?: string | null
  createdAt: string
}

export default function AIChatPage() {
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [panelKey, setPanelKey] = useState(0)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const loadHistory = () => {
    api.getAiQueries()
      .then((rows) => setHistory((rows as HistoryItem[]).filter((r) => (r as { type?: string }).type === "chat").slice(0, 50)))
      .catch(() => {})
  }

  useEffect(() => {
    loadHistory()
  }, [panelKey])

  const newChat = () => {
    try {
      localStorage.removeItem("cp_chat_full")
    } catch {
      // ignore
    }
    setPanelKey((k) => k + 1)
    setSidebarOpen(false)
  }

  const openHistory = (item: HistoryItem) => {
    try {
      localStorage.setItem("cp_chat_full", JSON.stringify([
        { id: `h-u-${item.id}`, role: "user", content: item.prompt, createdAt: new Date(item.createdAt).getTime() },
        { id: `h-a-${item.id}`, role: "assistant", content: item.response || "No response.", createdAt: new Date(item.createdAt).getTime() },
      ]))
    } catch {
      // ignore
    }
    setPanelKey((k) => k + 1)
    setSidebarOpen(false)
  }

  return (
    <div className="space-y-4 h-[calc(100vh-7rem)] flex flex-col">
      <div className="flex items-center justify-between shrink-0">
        <div>
          <Breadcrumbs items={[{ label: "AI Chat" }]} />
          <h1 className="text-2xl font-bold tracking-tight mt-1">AI Chat</h1>
          <p className="text-sm text-muted-foreground">Streaming answers, code blocks, repo context and history.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setSidebarOpen((o) => !o)}>
            <History className="h-4 w-4 mr-1" /> History
          </Button>
          <Button size="sm" onClick={newChat}>
            <Plus className="h-4 w-4 mr-1" /> New chat
          </Button>
        </div>
      </div>

      <div className="flex gap-4 flex-1 min-h-0">
        {/* History sidebar */}
        <Card className={cn(
          "w-64 shrink-0 flex-col min-h-0 hidden lg:flex",
          sidebarOpen && "flex absolute z-10 left-4 right-4 sm:right-auto sm:w-72 max-h-[60%] shadow-xl"
        )}>
          <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Recent chats</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" title="Reload history" onClick={loadHistory}>
              <History className="h-3.5 w-3.5" />
            </Button>
          </div>
          <ScrollArea className="flex-1 min-h-0">
            {history.length === 0 ? (
              <div className="flex flex-col items-center py-8 px-4 text-center">
                <MessageSquare className="h-6 w-6 text-muted-foreground/50 mb-2" />
                <p className="text-xs text-muted-foreground">No past chats yet.<br />Your conversations will appear here.</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {history.map((h) => (
                  <button
                    key={h.id}
                    onClick={() => openHistory(h)}
                    className="w-full text-left rounded-lg px-2.5 py-2 hover:bg-muted transition-colors group"
                  >
                    <p className="text-xs font-medium truncate">{h.prompt}</p>
                    <p className="text-[10px] text-muted-foreground">{new Date(h.createdAt).toLocaleString()}</p>
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
          <div className="p-2 border-t border-border">
            <Button variant="ghost" size="sm" className="w-full text-muted-foreground" onClick={newChat}>
              <Trash2 className="h-3.5 w-3.5 mr-2" /> Start fresh
            </Button>
          </div>
        </Card>

        {/* Chat */}
        <Card className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <ChatPanel key={panelKey} storageKey="cp_chat_full" />
        </Card>
      </div>
    </div>
  )
}
