"use client"

import React, { useEffect, useRef, useState } from "react"
import { io, type Socket } from "socket.io-client"
import { Terminal } from "@xterm/xterm"
import { FitAddon } from "@xterm/addon-fit"
import "@xterm/xterm/css/xterm.css"
import { Loader2, RotateCcw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"

type Status = "connecting" | "ready" | "error" | "exited"

export function TerminalPanel({ repositoryId }: { repositoryId: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const termRef = useRef<Terminal | null>(null)
  const fitRef = useRef<FitAddon | null>(null)
  const socketRef = useRef<Socket | null>(null)
  const [status, setStatus] = useState<Status>("connecting")
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    if (!container || !repositoryId) return

    setStatus("connecting")
    setError(null)

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 12,
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      theme: {
        background: "#0c0c0c",
        foreground: "#e5e5e5",
        cursor: "#ffffff",
        selectionBackground: "rgba(255,255,255,0.25)",
      },
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(container)
    termRef.current = term
    fitRef.current = fit
    try { fit.fit() } catch {}

    const token = typeof window !== "undefined" ? localStorage.getItem("cp_token") : null
    const socket = io(API_BASE, {
      path: "/socket.io/",
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 3,
      timeout: 15000,
    })
    socketRef.current = socket

    const emitResize = () => {
      try {
        fit.fit()
        const dims = fit.proposeDimensions()
        if (dims) socket.emit("terminal:resize", { cols: dims.cols, rows: dims.rows })
      } catch {}
    }

    socket.on("connect", () => {
      const dims = (() => { try { return fit.proposeDimensions() } catch { return undefined } })()
      socket.emit("terminal:start", {
        repositoryId,
        cols: dims?.cols || 80,
        rows: dims?.rows || 24,
      })
    })
    socket.on("terminal:status", (payload: { message?: string }) => {
      term.writeln(`\x1b[90m${payload?.message || "Working..."}\x1b[0m`)
    })
    socket.on("terminal:data", (data: string) => term.write(data))
    socket.on("terminal:ready", () => {
      setStatus("ready")
      emitResize()
      term.focus()
    })
    socket.on("terminal:error", (payload: { message?: string }) => {
      setStatus("error")
      setError(payload?.message || "Failed to start terminal")
      term.writeln(`\r\n\x1b[31m${payload?.message || "Failed to start terminal"}\x1b[0m`)
    })
    socket.on("terminal:exit", () => setStatus((s) => (s === "ready" ? "exited" : s)))
    socket.on("connect_error", (err: Error) => {
      setStatus("error")
      setError(err.message || "Connection failed")
      term.writeln(`\r\n\x1b[31mConnection failed: ${err.message}\x1b[0m`)
    })

    const onTermData = term.onData((data) => socket.emit("terminal:input", data))

    const ro = new ResizeObserver(() => emitResize())
    ro.observe(container)

    return () => {
      ro.disconnect()
      onTermData.dispose()
      try { socket.emit("terminal:kill") } catch {}
      socket.disconnect()
      socketRef.current = null
      term.dispose()
      termRef.current = null
    }
  }, [repositoryId, attempt])

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0c0c0c]">
      <div className="flex items-center gap-2 px-2 py-1 shrink-0 border-b border-white/10">
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full",
            status === "ready" && "bg-green-500",
            status === "connecting" && "bg-yellow-500 animate-pulse",
            (status === "error" || status === "exited") && "bg-red-500"
          )}
        />
        <span className="text-[10px] font-mono text-white/50 flex-1 truncate">
          {status === "connecting" && "Connecting..."}
          {status === "ready" && "Live · repo workspace"}
          {status === "error" && (error || "Error")}
          {status === "exited" && "Session ended"}
        </span>
        {status === "connecting" && <Loader2 className="h-3 w-3 animate-spin text-white/50" />}
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-white/60 hover:text-white hover:bg-white/10"
          onClick={() => termRef.current?.clear()}
          aria-label="Clear terminal"
        >
          <Trash2 className="h-3 w-3" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-white/60 hover:text-white hover:bg-white/10"
          onClick={() => setAttempt((a) => a + 1)}
          aria-label="Reconnect terminal"
        >
          <RotateCcw className="h-3 w-3" />
        </Button>
      </div>
      <div ref={containerRef} className="flex-1 min-h-0 px-1" />
    </div>
  )
}
