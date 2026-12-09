"use client"

import React from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  GitBranch,
  Brain,
  MessageSquare,
  Rocket,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"

const steps = [
  {
    number: "01",
    icon: GitBranch,
    title: "Connect your repository",
    description:
      "Connect your GitHub, GitLab, or Bitbucket repository. We support all major platforms.",
    platforms: ["GitHub", "GitLab", "Bitbucket"],
  },
  {
    number: "02",
    icon: Brain,
    title: "Index your code",
    description:
      "CodePilot analyzes files, functions, dependencies, and relationships to build a comprehensive understanding.",
    detail: "Files → Functions → Dependencies → Knowledge Graph",
  },
  {
    number: "03",
    icon: MessageSquare,
    title: "Ask anything",
    description:
      "Ask questions, debug issues, generate code, or analyze architecture. The AI understands your entire codebase.",
    example: '"Why is the order creation API returning 500?"',
  },
  {
    number: "04",
    icon: Rocket,
    title: "Build and verify",
    description:
      "Generate patches, run tests, and review changes before applying them to your codebase.",
    detail: "Patch → Test → Review → Apply",
  },
]

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="pt-24">
        <section className="py-16 text-center">
          <div className="mx-auto max-w-4xl px-4">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Badge variant="ai" className="mb-6 px-3 py-1 text-xs font-semibold tracking-wider">
                HOW IT WORKS
              </Badge>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight">
                From code to insight in 4 steps.
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
                Connect your repository and let CodePilot X understand your entire codebase.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="py-16">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="relative">
              {/* Timeline line */}
              <div className="hidden md:block absolute left-8 top-0 bottom-0 w-px bg-border" />

              <div className="space-y-16">
                {steps.map((step, i) => (
                  <motion.div
                    key={step.number}
                    initial={{ opacity: 0, x: -24 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-50px" }}
                    transition={{ duration: 0.5, delay: i * 0.1 }}
                    className="relative flex gap-8"
                  >
                    {/* Step number */}
                    <div className="hidden md:flex flex-col items-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-white text-lg font-bold z-10">
                        {step.number}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="flex-1 rounded-xl border border-border bg-card p-8 hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="flex md:hidden h-10 w-10 items-center justify-center rounded-xl bg-primary text-white text-sm font-bold">
                          {step.number}
                        </div>
                        <step.icon className="h-5 w-5 text-primary" />
                        <h3 className="text-xl font-bold">{step.title}</h3>
                      </div>
                      <p className="text-muted-foreground leading-relaxed mb-4">{step.description}</p>

                      {step.platforms && (
                        <div className="flex gap-2">
                          {step.platforms.map((p) => (
                            <Badge key={p} variant="secondary">{p}</Badge>
                          ))}
                        </div>
                      )}
                      {step.detail && (
                        <div className="bg-muted rounded-lg px-4 py-2.5 font-mono text-xs text-muted-foreground">
                          {step.detail}
                        </div>
                      )}
                      {step.example && (
                        <div className="bg-accent/5 border border-accent/20 rounded-lg px-4 py-2.5 font-mono text-xs text-accent">
                          {step.example}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-24 border-t border-border">
          <div className="mx-auto max-w-3xl px-4 text-center">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <h2 className="text-3xl font-bold tracking-tight">
                Ready to get started?
              </h2>
              <p className="mt-4 text-muted-foreground text-lg">
                Connect your first repository in under 2 minutes.
              </p>
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
                <Link href="/signup">
                  <Button size="xl">
                    Start Building Free
                    <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
                <Link href="/features">
                  <Button variant="secondary" size="xl">
                    Explore Features
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
