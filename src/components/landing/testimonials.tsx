"use client"

import React from "react"
import { motion } from "framer-motion"
import { Star } from "lucide-react"
import { Badge } from "@/components/ui/badge"

const testimonials = [
  {
    quote:
      "We stopped guessing at flaky tests. Devnexa pointed at an unawaited transaction in the first pass and our CI went green the same day.",
    name: "Priya Raman",
    role: "Staff Engineer, Ledgerly",
    initials: "PR",
    tone: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  {
    quote:
      "The PR reviews are the part my team actually trusts. It catches the security stuff we used to find in staging — and explains why it matters.",
    name: "Marcus Feld",
    role: "Engineering Manager, Northwind",
    initials: "MF",
    tone: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  {
    quote:
      "Onboarding a new service used to take a week of reading. Now it's an afternoon of asking questions and getting answers from the code itself.",
    name: "Elena Costa",
    role: "CTO, Shipwright",
    initials: "EC",
    tone: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
]

export function Testimonials() {
  return (
    <section className="relative border-t border-border bg-sidebar/60 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="mx-auto max-w-2xl text-center"
        >
          <Badge variant="ai" className="mb-5 px-3 py-1 text-xs font-semibold tracking-wider">
            CUSTOMERS
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            Teams that ship with Devnexa
          </h2>
          <p className="mt-4 text-base sm:text-lg text-muted-foreground leading-relaxed">
            From two-person startups to platform teams maintaining millions of lines.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {testimonials.map((item, index) => (
            <motion.figure
              key={item.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="lift group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm hover:border-primary/25"
            >
              <span
                className="pointer-events-none absolute -right-3 -top-6 select-none text-8xl font-serif leading-none text-primary/5 transition-colors group-hover:text-primary/10"
                aria-hidden="true"
              >
                &rdquo;
              </span>
              <div className="relative flex gap-0.5" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-warning text-warning" />
                ))}
              </div>
              <blockquote className="relative mt-4 flex-1 text-sm leading-relaxed text-foreground/85">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="relative mt-6 flex items-center gap-3 border-t border-border pt-5">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold ring-2 ring-background ${item.tone}`}
                >
                  {item.initials}
                </span>
                <span>
                  <span className="block text-sm font-semibold">{item.name}</span>
                  <span className="block text-xs text-muted-foreground">{item.role}</span>
                </span>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  )
}
