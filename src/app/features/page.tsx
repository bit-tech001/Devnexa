"use client"

import React from "react"
import Link from "next/link"
import { motion } from "framer-motion"
import {
  Brain,
  Bug,
  Code2,
  FlaskConical,
  GitPullRequest,
  Layers,
  Shield,
  Search,
  ArrowRight,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/layout/navbar"
import { Footer } from "@/components/layout/footer"

const features = [
  {
    icon: Brain,
    title: "Codebase Understanding",
    description:
      "Understand repositories, dependencies, functions, and architecture. CodePilot X indexes your entire codebase and builds a knowledge graph of how everything connects.",
    code: `// CodePilot X understands your project structure
Repository
  ├── Controllers (8 files, 2,400 LOC)
  │   └── orderController → OrderService → Order model
  ├── Services (5 files, 1,800 LOC)
  │   └── PaymentService → Stripe API
  ├── Routes (4 files, 320 LOC)
  └── Dependencies: 12 packages`,
    reverse: false,
  },
  {
    icon: Bug,
    title: "AI Debugging",
    description:
      "Find root causes instead of manually searching through hundreds of files. Paste an error, describe an issue, or point to a failing test.",
    code: `TypeError: Cannot read properties of undefined
  at OrderController.createOrder (orderController.js:47)
  at processTicksAndRejections (node:internal/process/task_queues:95)

Root Cause Analysis:
├── OrderController.js:47 → product.stock access
├── Race condition: stock check & update not atomic
├── Missing transaction wrapper
└── Affected: routes/order.js, middleware/auth.js`,
    reverse: true,
  },
  {
    icon: Code2,
    title: "Code Generation",
    description:
      "Generate production-ready features that fit your existing architecture. CodePilot X analyzes your patterns and conventions before writing code.",
    code: `// Generated REST API endpoints for Products
router.get('/api/products', async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  const products = await ProductService.findAll({
    page, limit, search
  });
  res.json(products);
});

router.post('/api/products', validate, async (req, res) => {
  const product = await ProductService.create(req.body);
  res.status(201).json(product);
});`,
    reverse: false,
  },
  {
    icon: FlaskConical,
    title: "Test Generation",
    description:
      "Create meaningful tests and verify changes automatically. Generate unit, integration, and end-to-end tests from your code.",
    code: `describe('OrderController', () => {
  it('should create order with valid data', async () => {
    const res = await request(app)
      .post('/api/orders')
      .send({ productId: mockId, quantity: 2 })
      .set('Authorization', token);
    expect(res.status).toBe(201);
    expect(res.body.order).toHaveProperty('_id');
  });

  it('should handle race conditions in stock', async () => {
    // Concurrent order test
    const results = await Promise.all([
      createOrder(productId, 1),
      createOrder(productId, 1),
    ]);
    expect(results.filter(r => r.ok).length).toBe(1);
  });
});`,
    reverse: true,
  },
  {
    icon: GitPullRequest,
    title: "Pull Request Review",
    description:
      "Analyze PRs and identify bugs, security risks, and performance issues before they reach production.",
    code: `PR #142: Fix order creation race condition

Findings:
├── 🐛 Bug (2): Missing transaction rollback
├── 🔒 Security (1): API key in source code
├── ⚡ Performance (1): N+1 query detected
└── 💡 Suggestions (3): Code style improvements

Files Changed: 4
Lines Added: +127
Lines Removed: -43`,
    reverse: false,
  },
  {
    icon: Layers,
    title: "Architecture Analysis",
    description:
      "Understand how your systems communicate. Visualize dependencies, data flows, and service relationships.",
    code: `Architecture Overview:
┌─────────────┐
│   Frontend   │ ──→ React + TypeScript
└──────┬──────┘
       │
┌──────▼──────┐
│  API Gateway │ ──→ Express + Rate Limiting
└──────┬──────┘
       ├──→ Auth Service ──→ Redis + PostgreSQL
       ├──→ Order Service ──→ PostgreSQL + Email
       └──→ Payment Service ──→ Stripe API`,
    reverse: true,
  },
  {
    icon: Shield,
    title: "Security Analysis",
    description:
      "Identify suspicious patterns and potential vulnerabilities. Scan for hardcoded secrets, injection risks, and more.",
    code: `Security Scan Results:
├── CRITICAL: Hardcoded API secret (authController.js:23)
├── HIGH: JWT not validated for expiration
├── HIGH: SQL injection risk (routes/order.js:67)
├── MEDIUM: Weak random token generation
└── LOW: Missing rate limiting on search

Scan completed: 156 files analyzed
Vulnerabilities found: 8
Risk score: High (62/100)`,
    reverse: false,
  },
  {
    icon: Search,
    title: "Code Search",
    description:
      "Search your entire codebase using natural language. Find functions, patterns, and implementations instantly.",
    code: `Query: "Find all database queries that lack pagination"

Results (3 found):
├── UserService.js:45 — findAll() returns all users
├── OrderService.js:78 — getOrders() no limit
└── ProductService.js:23 — search() unlimited

Suggested Fix:
Add pagination parameters to prevent
unbounded result sets.`,
    reverse: true,
  },
]

export default function FeaturesPage() {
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
                FEATURES
              </Badge>
              <h1 className="text-4xl lg:text-5xl font-bold tracking-tight">
                Everything your codebase needs.
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
                A comprehensive AI-powered platform for understanding, debugging, and building software.
              </p>
            </motion.div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-24 space-y-32">
          {features.map((feature) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 32 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.6 }}
              className={`grid grid-cols-1 lg:grid-cols-2 gap-12 items-center ${
                feature.reverse ? "lg:flex-row-reverse" : ""
              }`}
            >
              <div className={feature.reverse ? "lg:order-2" : ""}>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 mb-6">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <h2 className="text-2xl lg:text-3xl font-bold tracking-tight mb-4">
                  {feature.title}
                </h2>
                <p className="text-muted-foreground leading-relaxed mb-6">
                  {feature.description}
                </p>
                <Link href="/signup">
                  <Button variant="ghost" className="text-primary hover:text-primary-dark">
                    Get started <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </Link>
              </div>
              <div className={`${feature.reverse ? "lg:order-1" : ""}`}>
                <div className="rounded-xl border border-border bg-sidebar/50 p-6 font-mono text-sm leading-relaxed overflow-x-auto">
                  <pre className="text-foreground/80 whitespace-pre-wrap">{feature.code}</pre>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  )
}
