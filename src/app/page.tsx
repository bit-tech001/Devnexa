"use client"

import React from "react"
import Link from "next/link"
import { motion, useMotionValue, useMotionTemplate } from "framer-motion"
import {
  Sparkles,
  Terminal,
  GitPullRequest,
  FlaskConical,
  ShieldCheck,
  Bug,
  Search,
  Code2,
  Rocket,
  ArrowRight,
  Play,
  Check,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { LanguageIcon } from "@/components/ui/language-icon"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"
import { FeaturesSection } from "@/components/landing/features-section"
import { HowItWorks } from "@/components/landing/how-it-works"
import { StatsSection } from "@/components/landing/stats"
import { Testimonials } from "@/components/landing/testimonials"
import { FAQ } from "@/components/landing/faq"
import { CTA } from "@/components/landing/cta"

const leftStack = [
  { lang: "typescript", top: "8%", left: "6%" },
  { lang: "python", top: "22%", left: "16%" },
  { lang: "react", top: "48%", left: "2%" },
  { lang: "go", top: "48%", left: "16%" },
  { lang: "rust", top: "72%", left: "16%" },
  { lang: "java", top: "86%", left: "4%" },
]

const rightOutputs = [
  { icon: GitPullRequest, top: "6%", right: "8%", label: "PRs" },
  { icon: FlaskConical, top: "28%", right: "2%", label: "Tests" },
  { icon: ShieldCheck, top: "50%", right: "2%", label: "Security" },
  { icon: Bug, top: "72%", right: "6%", label: "Bugs" },
  { icon: Terminal, top: "90%", right: "14%", label: "CI" },
]

const promptChips = [
  { title: "orderController.js", meta: "createOrder · L47", tone: "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20" },
  { title: "Race condition", meta: "stock check not atomic", tone: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20" },
  { title: "OrderService.js", meta: "3 functions · 2 risks", tone: "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20" },
  { title: "order.test.js", meta: "87% coverage", tone: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20" },
]

const backerLogos = [
  { name: "Vercel", className: "font-semibold tracking-tight" },
  { name: "Stripe", className: "font-bold italic" },
  { name: "Linear", className: "font-medium tracking-tighter" },
  { name: "Notion", className: "font-bold" },
  { name: "GitHub", className: "font-semibold" },
  { name: "Datadog", className: "font-bold tracking-tight" },
  { name: "Cloudflare", className: "font-semibold" },
]

function PromptCard() {
  return (
    <div className="relative">
      <div className="relative z-30 mx-auto mb-[-18px] flex w-[112%] -translate-x-[5%] items-center gap-2 rounded-full border border-border bg-card px-3 py-2.5 shadow-lg shadow-black/10 sm:w-[118%] sm:-translate-x-[7.5%]">
        <Sparkles className="h-4 w-4 shrink-0 text-primary" />
        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          Why is the order creation API returning{" "}
          <span className="font-semibold text-foreground">500</span>?
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-xl shadow-black/10">
        <div className="grid grid-cols-2 gap-2">
          {promptChips.map((chip) => (
            <div key={chip.title} className={`rounded-lg border px-2.5 py-2 ${chip.tone}`}>
              <p className="truncate text-[11px] font-semibold">{chip.title}</p>
              <p className="mt-0.5 truncate text-[10px] opacity-75">{chip.meta}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse-dot" />
            <span className="text-[10px] text-muted-foreground">AI analyzing</span>
          </div>
          <span className="text-[10px] text-muted-foreground">4 findings</span>
        </div>
      </div>
    </div>
  )
}

function HeroDiagram() {
  return (
    <div className="relative hidden aspect-[1100/460] w-full md:block">
      <svg
        className="absolute inset-0 h-full w-full stroke-border"
        viewBox="0 0 1100 460"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden="true"
      >
        <path d="M120 55 C 220 55, 260 180, 330 230" className="flow-line" strokeWidth="1.5" />
        <path d="M220 115 C 280 130, 300 190, 340 225" className="flow-line" strokeWidth="1.5" />
        <path d="M55 230 C 160 230, 240 230, 335 230" className="flow-line" strokeWidth="1.5" />
        <path d="M220 230 C 270 230, 300 230, 340 230" className="flow-line" strokeWidth="1.5" />
        <path d="M220 345 C 280 330, 300 270, 340 235" className="flow-line" strokeWidth="1.5" />
        <path d="M85 405 C 200 400, 270 300, 335 240" className="flow-line" strokeWidth="1.5" />
        <path d="M375 230 H 430" className="flow-line" strokeWidth="1.5" />
        <path d="M700 230 H 755" className="flow-line" strokeWidth="1.5" />
        <path d="M800 230 C 870 200, 900 80, 970 60" className="flow-line" strokeWidth="1.5" />
        <path d="M800 230 C 860 220, 900 150, 985 145" className="flow-line" strokeWidth="1.5" />
        <path d="M800 230 H 985" className="flow-line" strokeWidth="1.5" />
        <path d="M800 230 C 860 250, 910 310, 985 330" className="flow-line" strokeWidth="1.5" />
        <path d="M800 230 C 850 280, 890 380, 960 415" className="flow-line" strokeWidth="1.5" />
      </svg>

      {leftStack.map((item) => (
        <div
          key={item.lang}
          className="absolute z-10 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card shadow-sm transition-transform duration-300 hover:-translate-y-0.5 hover:border-primary/40"
          style={{ top: item.top, left: item.left }}
        >
          <LanguageIcon language={item.lang} size={20} />
        </div>
      ))}

      <div
        className="absolute z-10 flex items-center gap-2"
        style={{ top: "50%", left: "25%", transform: "translateY(-50%)" }}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background shadow-md">
          <Search className="h-4 w-4" />
        </div>
        <span className="text-xs font-medium text-foreground">Index</span>
      </div>

      <div
        className="absolute z-20 w-[32.7%] min-w-[220px] max-w-[360px]"
        style={{ top: "50%", left: "50%", transform: "translate(-50%, -50%)" }}
      >
        <PromptCard />
        <div className="absolute -bottom-5 left-1/2 z-30 -translate-x-1/2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card shadow-md">
            <Code2 className="h-5 w-5 text-foreground" />
          </div>
        </div>
      </div>

      <div
        className="absolute z-10 flex items-center gap-2"
        style={{ top: "50%", left: "75%", transform: "translateY(-50%)" }}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-foreground text-background shadow-md">
          <Rocket className="h-4 w-4" />
        </div>
        <span className="text-xs font-medium text-foreground">Ship</span>
      </div>

      {rightOutputs.map((item) => (
        <div
          key={item.label}
          className="absolute z-10 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card shadow-sm transition-transform duration-300 hover:-translate-y-0.5 hover:border-primary/40"
          style={{ top: item.top, right: item.right }}
          title={item.label}
        >
          <item.icon className="h-5 w-5 text-foreground" />
        </div>
      ))}
    </div>
  )
}

export default function LandingPage() {
  const mx = useMotionValue(50)
  const my = useMotionValue(30)
  const spotlight = useMotionTemplate`radial-gradient(620px circle at ${mx}px ${my}px, rgba(59,130,246,0.12), transparent 68%)`

  function handlePointer(e: React.MouseEvent<HTMLElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    mx.set(e.clientX - rect.left)
    my.set(e.clientY - rect.top)
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-background">
      <Navbar />

      <main className="relative">
        {/* Decorative corner outlines */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[520px] overflow-hidden" aria-hidden="true">
          <svg
            className="absolute inset-0 h-full w-full stroke-border"
            viewBox="0 0 1440 520"
            fill="none"
            preserveAspectRatio="xMidYMid slice"
          >
            <path d="M-40 0 V120 Q-40 160 0 160 H320 Q360 160 360 200 V520" strokeWidth="1.5" />
            <path d="M1480 0 V80 Q1480 120 1440 120 H1120 Q1080 120 1080 160 V520" strokeWidth="1.5" />
            <path d="M-40 0 V40 Q-40 80 0 80 H180" strokeWidth="1.5" />
            <path d="M1480 0 V40 Q1480 80 1440 80 H1280" strokeWidth="1.5" />
          </svg>
        </div>

        {/* Hero */}
        <section
          onMouseMove={handlePointer}
          className="relative isolate pt-32 pb-8 sm:pt-36 lg:pt-44"
        >
          {/* Animated backdrop */}
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
            <div className="bg-grid mask-radial absolute inset-0 opacity-70" />
            <motion.div style={{ background: spotlight }} className="absolute inset-0 hidden dark:block" />
            <div className="animate-aurora absolute -left-24 top-10 h-72 w-72 rounded-full bg-primary/20 blur-3xl" />
            <div
              className="animate-aurora absolute -right-16 top-24 h-80 w-80 rounded-full bg-accent/20 blur-3xl"
              style={{ animationDelay: "-6s" }}
            />
            <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-b from-transparent to-background" />
          </div>

          <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-success opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
              </span>
              Codebase-aware agent · now in public beta
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.05 }}
              className="text-4xl font-bold leading-[1.12] tracking-tight text-foreground text-balance sm:text-5xl lg:text-6xl"
            >
              AI software engineering
              <span className="block animate-gradient-text">for modern teams</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg"
            >
              Understand, debug, test, and ship your code — all in one workspace.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.18 }}
              className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row"
            >
              <Link href="/signup" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  className="sheen group w-full rounded-full bg-foreground px-8 text-background shadow-lg shadow-black/15 transition-transform hover:bg-foreground/90 active:scale-[0.98] sm:w-auto"
                >
                  Start Building Free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/how-it-works" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  variant="outline"
                  className="w-full rounded-full border-border bg-card/60 px-7 text-sm font-medium backdrop-blur transition-colors hover:border-primary/40 hover:text-primary sm:w-auto"
                >
                  <Play className="h-3.5 w-3.5" />
                  See how it works
                </Button>
              </Link>
            </motion.div>

            <motion.ul
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.26 }}
              className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground"
            >
              {["Free forever tier", "No credit card", "Setup in 2 minutes"].map((perk) => (
                <li key={perk} className="flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-success" />
                  {perk}
                </li>
              ))}
            </motion.ul>
          </div>

          {/* Connector diagram (desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="relative mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:px-8"
          >
            <HeroDiagram />
          </motion.div>

          {/* Compact mock (mobile) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="relative mx-auto mt-12 max-w-sm px-4 md:hidden"
          >
            <PromptCard />
            <div className="mt-4 flex items-center justify-center gap-2">
              {[Search, Code2, Rocket].map((Icon, i) => (
                <React.Fragment key={i}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                    <Icon className="h-4 w-4 text-foreground" />
                  </span>
                  {i < 2 && <span className="h-px w-8 bg-border" />}
                </React.Fragment>
              ))}
            </div>
          </motion.div>
        </section>

        {/* Backed by */}
        <section className="relative pb-20 pt-10">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <p className="text-center text-sm font-medium text-foreground">
              Trusted by premier engineering teams
            </p>
            <div className="marquee-mask mt-8 overflow-hidden">
              <div className="marquee-track">
                {[0, 1].map((group) => (
                  <div
                    key={group}
                    className="flex shrink-0 gap-10 pr-10 sm:gap-14 sm:pr-14"
                    aria-hidden={group === 1}
                  >
                    {backerLogos.map((logo) => (
                      <span
                        key={logo.name}
                        className={`select-none whitespace-nowrap text-lg text-muted-foreground/40 sm:text-xl ${logo.className}`}
                      >
                        {logo.name}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FeaturesSection />
        <HowItWorks />
        <StatsSection />
        <Testimonials />
        <FAQ />
        <CTA />
      </main>

      <Footer />
    </div>
  )
}
