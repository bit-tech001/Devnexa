"use client"

import React from "react"
import Link from "next/link"
import { motion, useMotionValue, useMotionTemplate } from "framer-motion"
import { Brain, Bug, Code2, FlaskConical, GitPullRequest, Shield, ArrowRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"

const features = [
  {
    icon: Brain,
    title: "Codebase understanding",
    description:
      "Index every file, dependency, and call path. Ask questions in plain English and get answers grounded in your actual code.",
    wide: true,
  },
  {
    icon: Bug,
    title: "Root-cause debugging",
    description:
      "Paste a stack trace or describe the symptom. Devnexa traces it back to the real cause instead of the nearest symptom.",
    wide: true,
  },
  {
    icon: Code2,
    title: "Context-aware generation",
    description:
      "Features, refactors, and migrations that follow your conventions, patterns, and folder structure — not a generic template.",
  },
  {
    icon: FlaskConical,
    title: "Tests that ship",
    description:
      "Generate unit, integration, and edge-case tests from your diff, then run them and iterate until the suite is green.",
  },
  {
    icon: GitPullRequest,
    title: "PR review on autopilot",
    description:
      "Every pull request scored for bugs, security risks, and performance regressions before a human ever opens it.",
  },
  {
    icon: Shield,
    title: "Security scanning",
    description:
      "Hardcoded secrets, injection paths, and unsafe dependencies flagged with severity, location, and a suggested fix.",
  },
]

function FeatureCard({
  feature,
  index,
}: {
  feature: (typeof features)[number]
  index: number
}) {
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const spotlight = useMotionTemplate`radial-gradient(260px circle at ${mx}px ${my}px, color-mix(in oklab, var(--primary) 16%, transparent), transparent 72%)`
  const Icon = feature.icon

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    mx.set(e.clientX - rect.left)
    my.set(e.clientY - rect.top)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.45, delay: (index % 3) * 0.07 }}
      onMouseMove={onMove}
      className={`group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 sm:p-7 ${
        feature.wide ? "lg:col-span-2" : ""
      }`}
    >
      <motion.div
        style={{ background: spotlight }}
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        aria-hidden="true"
      />
      <div className="relative">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-accent/10 text-primary ring-1 ring-inset ring-primary/10 transition-transform duration-300 group-hover:scale-105">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="mt-5 text-base font-semibold tracking-tight">{feature.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.description}</p>
      </div>
    </motion.div>
  )
}

export function FeaturesSection() {
  return (
    <section className="relative border-t border-border bg-card py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="max-w-2xl"
        >
          <Badge variant="ai" className="mb-5 px-3 py-1 text-xs font-semibold tracking-wider">
            PLATFORM
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            One workspace for the whole engineering loop
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
            From the first question to the merged PR — understand, build, verify, and ship without
            leaving your repository.
          </p>
        </motion.div>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {features.map((feature, index) => (
            <FeatureCard key={feature.title} feature={feature} index={index} />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-10"
        >
          <Link
            href="/features"
            className="group inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-dark"
          >
            Explore all features
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
