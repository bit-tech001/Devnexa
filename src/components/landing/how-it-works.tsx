"use client"

import React from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { GitBranch, ScanSearch, Rocket, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

const steps = [
  {
    icon: GitBranch,
    step: "01",
    title: "Connect your repository",
    description:
      "Link GitHub, GitLab, or a local project. Devnexa indexes the codebase and builds a knowledge graph of modules, data flows, and dependencies.",
  },
  {
    icon: ScanSearch,
    step: "02",
    title: "Ask, debug, and generate",
    description:
      "Search in natural language, trace failing tests to their root cause, and generate code that already matches the way your team writes it.",
  },
  {
    icon: Rocket,
    step: "03",
    title: "Review and ship",
    description:
      "Every change arrives with tests, a risk score, and a review summary — so the merge decision takes minutes, not an afternoon.",
  },
]

export function HowItWorks() {
  return (
    <section className="relative overflow-hidden border-t border-border bg-sidebar/60 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center"
        >
          <Badge className="mb-5 px-3 py-1 text-xs font-semibold tracking-wider">HOW IT WORKS</Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            From repository to release in three steps
          </h2>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
            No migrations, no prompt engineering. Point Devnexa at a repo and start shipping.
          </p>
        </motion.div>

        <div className="relative mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div
            className="pointer-events-none absolute left-0 right-0 top-14 hidden h-px bg-gradient-to-r from-transparent via-border to-transparent md:block"
            aria-hidden="true"
          />
          {steps.map((item, index) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.12 }}
              className="lift group relative overflow-hidden rounded-2xl border border-border bg-card p-7 shadow-sm hover:border-primary/25"
            >
              <span
                className="pointer-events-none absolute -right-2 -top-5 select-none text-7xl font-black tracking-tighter text-foreground/[0.04] transition-colors group-hover:text-primary/[0.07]"
                aria-hidden="true"
              >
                {item.step}
              </span>
              <div className="relative flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-md shadow-primary/20 transition-transform duration-300 group-hover:scale-105">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-semibold tracking-widest text-muted-foreground/60">
                  {item.step}
                </span>
              </div>
              <h3 className="relative mt-5 text-lg font-semibold tracking-tight">{item.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-12 flex justify-center"
        >
          <Link href="/how-it-works">
            <Button
              variant="outline"
              className="rounded-full px-6 text-sm font-medium hover:border-primary/40 hover:text-primary"
            >
              See the full workflow
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
