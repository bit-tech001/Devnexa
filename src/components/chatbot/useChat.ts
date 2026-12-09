"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { api } from "@/lib/api"

export interface UIMessage {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: number
  repositoryId?: string
  streaming?: boolean
}

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function loadStored(key: string): UIMessage[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw) as UIMessage[]
    return parsed.map((m) => ({ ...m, streaming: false })).slice(-50)
  } catch {
    return []
  }
}

export function useChat(storageKey: string) {
  const [messages, setMessages] = useState<UIMessage[]>(() => loadStored(storageKey))
  const [sending, setSending] = useState(false)
  const messagesRef = useRef<UIMessage[]>(messages)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const sendingRef = useRef(false)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.filter((m) => !m.streaming).slice(-50)))
    } catch {
      // storage full or unavailable — chat still works in memory
    }
  }, [messages, storageKey])

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setSending(false)
    sendingRef.current = false
    setMessages((prev) => {
      const next = prev.map((m) => ({ ...m, streaming: false }))
      messagesRef.current = next
      return next
    })
  }, [])

  const reveal = useCallback((id: string, full: string) => {
    let idx = 0
    const step = Math.max(4, Math.ceil(full.length / 120))
    intervalRef.current = setInterval(() => {
      idx += step
      const done = idx >= full.length
      const slice = full.slice(0, idx)
      setMessages((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, content: slice, streaming: !done } : m))
        messagesRef.current = next
        return next
      })
      if (done) {
        if (intervalRef.current) clearInterval(intervalRef.current)
        intervalRef.current = null
        setSending(false)
        sendingRef.current = false
      }
    }, 16)
  }, [])

  const sendWithHistory = useCallback(async (prompt: string, base: UIMessage[], repositoryId?: string) => {
    const userMsg: UIMessage = { id: uid(), role: "user", content: prompt, createdAt: Date.now(), repositoryId }
    const history = [...base, userMsg]
    messagesRef.current = history
    setMessages(history)

    const assistantId = uid()
    const withPlaceholder: UIMessage[] = [...history, { id: assistantId, role: "assistant", content: "", createdAt: Date.now(), streaming: true }]
    messagesRef.current = withPlaceholder
    setMessages(withPlaceholder)

    try {
      const result = await api.createAiQuery({
        prompt,
        type: "chat",
        repositoryId,
        messages: history.map((m) => ({ role: m.role, content: m.content })),
      })
      reveal(assistantId, result.response || "No response generated.")
    } catch (err) {
      const next = messagesRef.current.filter((m) => m.id !== assistantId)
      messagesRef.current = next
      setMessages(next)
      setSending(false)
      sendingRef.current = false
      toast.error(err instanceof Error ? err.message : "Failed to get response")
    }
  }, [reveal])

  const send = useCallback((text: string, repositoryId?: string) => {
    const prompt = text.trim()
    if (!prompt || sendingRef.current) return
    sendingRef.current = true
    setSending(true)
    void sendWithHistory(prompt, messagesRef.current, repositoryId)
  }, [sendWithHistory])

  const regenerate = useCallback(() => {
    if (sendingRef.current) return
    const base = messagesRef.current
    const lastUserIdx = base.map((m) => m.role).lastIndexOf("user")
    if (lastUserIdx === -1) return
    const lastUser = base[lastUserIdx]
    const truncated = base.slice(0, lastUserIdx)
    sendingRef.current = true
    setSending(true)
    void sendWithHistory(lastUser.content, truncated, lastUser.repositoryId)
  }, [sendWithHistory])

  const clear = useCallback(() => {
    stop()
    messagesRef.current = []
    setMessages([])
  }, [stop])

  const exportChat = useCallback(() => {
    const md = messagesRef.current.map((m) => `**${m.role === "user" ? "You" : "CodePilot AI"}** (${new Date(m.createdAt).toLocaleString()}):\n\n${m.content}`).join("\n\n---\n\n")
    const blob = new Blob([`# CodePilot AI Chat Export\n\n${md}`], { type: "text/markdown" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `codepilot-chat-${new Date().toISOString().slice(0, 10)}.md`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Chat exported as Markdown")
  }, [])

  return { messages, sending, send, stop, regenerate, clear, exportChat }
}
