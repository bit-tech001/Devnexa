"use client"

import React, { useState } from "react"
import Image from "next/image"
import { Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

/**
 * Chatbot logo. Drop the green fuzzy mascot image at
 * `public/chatbot-logo.png` to activate it — until then
 * (or if it fails to load) a Sparkles fallback is shown.
 */
export function ChatbotLogo({ className, iconClassName }: { className?: string; iconClassName?: string }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return (
      <div className={cn("flex items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent", className)}>
        <Sparkles className={cn("text-white", iconClassName)} />
      </div>
    )
  }

  return (
    <Image
      src="/chatbot-logo.png"
      alt="CodePilot AI"
      width={56}
      height={56}
      onError={() => setFailed(true)}
      className={cn("rounded-full object-cover", className)}
      draggable={false}
    />
  )
}
