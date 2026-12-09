"use client"

import React, { useEffect, useState } from "react"
import { X } from "lucide-react"
import { motion, AnimatePresence } from "framer-motion"
import { ChatPanel } from "./ChatPanel"
import { ChatbotLogo } from "./ChatbotLogo"
import { useRouter } from "next/navigation"

export function ChatbotWidget() {
  const [open, setOpen] = useState(false)
  const [hasNew, setHasNew] = useState(false)
  const router = useRouter()

  // Greet pulse on first visit
  useEffect(() => {
    try {
      if (!localStorage.getItem("cp_chatbot_seen")) {
        const t = setTimeout(() => setHasNew(true), 2500)
        return () => clearTimeout(t)
      }
    } catch {
      // ignore
    }
  }, [])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) {
      setHasNew(false)
      try {
        localStorage.setItem("cp_chatbot_seen", "1")
      } catch {
        // ignore
      }
    }
  }

  return (
    <div className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="w-[min(380px,calc(100vw-2rem))] h-[min(600px,calc(100vh-8rem))] rounded-2xl border border-border bg-background shadow-2xl overflow-hidden flex flex-col"
          >
            <ChatPanel
              storageKey="cp_chat_widget"
              compact
              onExpand={() => {
                setOpen(false)
                router.push("/ai-chat")
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={toggle}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label={open ? "Close chat" : "Open AI chat"}
        className="relative flex h-14 w-14 items-center justify-center rounded-full bg-card shadow-xl ring-1 ring-border overflow-hidden"
      >
        {hasNew && !open && (
          <span className="absolute inset-0 rounded-full bg-primary/40 animate-ping" />
        )}
        {open ? (
          <X className="h-5 w-5 relative text-foreground" />
        ) : (
          <ChatbotLogo className="relative h-14 w-14" />
        )}
        {hasNew && !open && (
          <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
            1
          </span>
        )}
      </motion.button>
    </div>
  )
}
