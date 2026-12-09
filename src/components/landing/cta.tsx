"use client"

import React from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowRight, Sparkles, Check } from "lucide-react"
import { Button } from "@/components/ui/button"

const perks = ["Free forever tier", "No credit card required", "Setup in 2 minutes"]

export function CTA() {
  return (
    <section className="relative overflow-hidden border-t border-border bg-card py-20 sm:py-24">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="bg-dot absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_50%,black,transparent)]" />
        <div className="animate-aurora absolute left-1/2 top-0 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />
        <div
          className="animate-aurora absolute bottom-0 right-1/4 h-64 w-64 rounded-full bg-accent/15 blur-3xl"
          style={{ animationDelay: "-8s" }}
        />
      </div>

      <div className="relative mx-auto max-w-4xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-b from-muted/50 to-card px-6 py-14 text-center shadow-sm sm:px-10 sm:py-16">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" aria-hidden="true" />
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.55 }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Start free
            </span>

            <h2 className="mt-6 text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
              Give your team an AI engineer that knows the codebase
            </h2>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Connect a repository and get your first answers, fixes, and tests in minutes.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/signup" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  className="sheen group w-full rounded-full bg-foreground px-8 text-background shadow-lg shadow-black/15 transition-transform hover:bg-foreground/90 active:scale-[0.98] sm:w-auto"
                >
                  Start Building Free
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Button>
              </Link>
              <Link href="/pricing" className="w-full sm:w-auto">
                <Button
                  size="xl"
                  variant="outline"
                  className="w-full rounded-full border-border bg-card px-8 text-sm font-medium transition-colors hover:border-primary/40 hover:text-primary sm:w-auto"
                >
                  Compare plans
                </Button>
              </Link>
            </div>

            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {perks.map((perk) => (
                <li
                  key={perk}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground sm:text-sm"
                >
                  <Check className="h-3.5 w-3.5 text-success" />
                  {perk}
                </li>
              ))}
            </ul>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
