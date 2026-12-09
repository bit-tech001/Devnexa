"use client"

import React, { useState } from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import { Check, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"

const plans = [
  {
    name: "Free",
    price: { monthly: 0, yearly: 0 },
    description: "For individual developers getting started.",
    features: [
      "1 repository",
      "Basic code chat",
      "Limited AI queries",
      "Basic code search",
      "Community support",
    ],
    cta: "Get Started",
    href: "/signup",
    popular: false,
  },
  {
    name: "Pro",
    price: { monthly: 999, yearly: 9990 },
    description: "For professional developers who ship fast.",
    features: [
      "10 repositories",
      "Advanced AI agents",
      "Unlimited code chat",
      "Debugging agent",
      "Test generation",
      "PR review",
      "Code patches",
      "Priority support",
    ],
    cta: "Start Pro",
    href: "/signup",
    popular: true,
  },
  {
    name: "Team",
    price: { monthly: 0, yearly: 0 },
    description: "For teams that build together.",
    features: [
      "Unlimited repositories",
      "Team collaboration",
      "SSO",
      "Advanced security",
      "Organization controls",
      "Dedicated support",
      "Usage analytics",
    ],
    cta: "Contact Sales",
    href: "#",
    popular: false,
    custom: true,
  },
]

export default function PricingPage() {
  const [annual, setAnnual] = useState(false)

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
                PRICING
              </Badge>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight">
                Simple, transparent pricing.
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-xl mx-auto">
                Start free. Upgrade when you need more power.
              </p>

              {/* Toggle */}
              <div className="mt-8 inline-flex items-center gap-3 bg-muted rounded-full p-1">
                <button
                  onClick={() => setAnnual(false)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    !annual ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setAnnual(true)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                    annual ? "bg-card shadow-sm text-foreground" : "text-muted-foreground"
                  }`}
                >
                  Yearly
                  <Badge variant="success" className="ml-2 text-[10px]">Save 17%</Badge>
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        <section className="pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {plans.map((plan, i) => (
                <motion.div
                  key={plan.name}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className={`relative rounded-xl border bg-card p-8 ${
                    plan.popular
                      ? "border-primary shadow-lg shadow-primary/10"
                      : "border-border"
                  }`}
                >
                  {plan.popular && (
                    <Badge variant="default" className="absolute -top-3 left-1/2 -translate-x-1/2">
                      MOST POPULAR
                    </Badge>
                  )}

                  <h3 className="text-lg font-bold">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{plan.description}</p>

                  <div className="mt-6 mb-8">
                    {plan.custom ? (
                      <div className="text-3xl font-bold">Custom</div>
                    ) : (
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-bold">
                          ₹{annual ? Math.round(plan.price.yearly / 12) : plan.price.monthly}
                        </span>
                        <span className="text-sm text-muted-foreground">/month</span>
                      </div>
                    )}
                    {annual && !plan.custom && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Billed ₹{plan.price.yearly.toLocaleString()} yearly
                      </p>
                    )}
                  </div>

                  <Link href={plan.href}>
                    <Button
                      variant={plan.popular ? "default" : "secondary"}
                      className="w-full mb-8"
                    >
                      {plan.cta}
                      {!plan.custom && <ArrowRight className="h-4 w-4 ml-1" />}
                    </Button>
                  </Link>

                  <ul className="space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-sm">
                        <Check className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
