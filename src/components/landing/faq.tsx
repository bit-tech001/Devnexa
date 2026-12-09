"use client"

import React from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Plus, Minus } from "lucide-react"
import { cn } from "@/lib/utils"

const faqs = [
  {
    question: "Which languages and frameworks are supported?",
    answer:
      "TypeScript, JavaScript, Python, Go, Rust, Java, C#, Ruby, PHP, SQL, and more — across React, Next.js, Node, Django, Rails, Spring, and their common testing stacks.",
  },
  {
    question: "Does Devnexa train models on my code?",
    answer:
      "No. Your repository is indexed in an isolated workspace, used only to answer your team's requests, and never used to train shared models. Enterprise plans support self-hosted indexing.",
  },
  {
    question: "How long does setup take?",
    answer:
      "Connecting a repository takes about two minutes. Initial indexing runs in the background — most mid-size codebases are fully queryable in under five minutes.",
  },
  {
    question: "Can it work with our existing CI and review process?",
    answer:
      "Yes. Devnexa runs as a check on every pull request and posts findings as inline comments. Nothing merges without your approval, and every suggestion links back to the source it reasoned from.",
  },
  {
    question: "Is there a free plan?",
    answer:
      "The free tier includes one private repository, unlimited public repos, and core debugging and search. Paid plans add unlimited repositories, team review rules, and SSO.",
  },
]

export function FAQ() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0)

  return (
    <section className="relative border-t border-border bg-card py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">Frequently asked questions</h2>
          <p className="mt-4 text-base text-muted-foreground">
            Everything you need to know before connecting your first repository.
          </p>
        </motion.div>

        <div className="mt-10 divide-y divide-border border-y border-border">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index
            return (
              <div key={faq.question}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : index)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-4 py-5 text-left transition-colors hover:text-primary"
                >
                  <span className="text-sm sm:text-base font-medium">{faq.question}</span>
                  <span
                    className={cn(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border transition-colors",
                      isOpen && "border-primary/40 bg-primary/10 text-primary"
                    )}
                  >
                    {isOpen ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      key="content"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: "easeOut" }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 pr-10 text-sm leading-relaxed text-muted-foreground">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
