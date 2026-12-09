import React from "react"
import Link from "next/link"
import { CheckCircle } from "lucide-react"
import { Logo } from "@/components/ui/logo"

const points = [
  "Understand entire codebases in seconds",
  "Debug issues with AI root-cause analysis",
  "Generate code, tests, and verified patches",
]

export function AuthShell({
  title,
  subtitle,
  sideTitle,
  sideSubtitle,
  children,
}: {
  title: string
  subtitle: string
  sideTitle: string
  sideSubtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex">
      {/* Left - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.12),transparent)]" />
        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="relative z-10">
          <Link href="/" aria-label="Devnexa home">
            <Logo theme="dark" />
          </Link>
        </div>

        <div className="relative z-10">
          <h2 className="text-3xl font-bold text-white mb-4">{sideTitle}</h2>
          <p className="text-white/70 text-lg leading-relaxed mb-8">{sideSubtitle}</p>
          <ul className="space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-2.5 text-white/85 text-sm">
                <CheckCircle className="h-4 w-4 shrink-0" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 text-sm text-white/50">
          &copy; 2026 Devnexa. All rights reserved.
        </div>
      </div>

      {/* Right - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 overflow-y-auto">
        <div className="w-full max-w-sm py-8">
          <div className="lg:hidden mb-8">
            <Link href="/" aria-label="Devnexa home">
              <Logo />
            </Link>
          </div>

          <h1 className="text-2xl font-bold mb-1">{title}</h1>
          <p className="text-muted-foreground text-sm mb-8">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  )
}
