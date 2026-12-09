"use client"

import React from "react"
import { Sidebar } from "@/components/layout/sidebar"
import { Topbar } from "@/components/layout/topbar"
import { MobileSidebar } from "@/components/layout/mobile-sidebar"
import { BottomNav } from "@/components/layout/bottom-nav"
import { ChatbotWidget } from "@/components/chatbot/ChatbotWidget"

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false)

  return (
    <div className="flex h-screen overflow-hidden bg-muted/30">
      <Sidebar />
      <MobileSidebar open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Topbar onMenu={() => setMobileOpen(true)} />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6 pb-20 lg:pb-6 animate-page-enter">
          {children}
        </main>
      </div>
      <BottomNav />
      <ChatbotWidget />
    </div>
  )
}
