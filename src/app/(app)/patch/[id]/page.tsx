"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  FileCode,
  Check,
  X,
  Download,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { diffCode } from "@/lib/mock-data"

export default function PatchReviewPage() {
  const [applied, setApplied] = useState(false)
  const [confirmApply, setConfirmApply] = useState(false)
  const [confirmReject, setConfirmReject] = useState(false)
  const [rejected, setRejected] = useState(false)

  const applyPatch = () => {
    setApplied(true)
    setConfirmApply(false)
    toast.success("Patch applied to OrderController.js")
  }

  const rejectPatch = () => {
    setRejected(true)
    setConfirmReject(false)
    toast.info("Patch rejected")
  }

  if (rejected) {
    return (
      <div className="space-y-6 max-w-5xl">
        <Breadcrumbs items={[{ label: "Debug", href: "/debug" }, { label: "Patch Review" }]} />
        <Card>
          <CardContent className="p-8 lg:p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted mx-auto mb-4">
              <X className="h-7 w-7 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-bold">Patch rejected</h2>
            <p className="text-sm text-muted-foreground mt-2">No changes were applied to your codebase.</p>
            <Link href="/debug">
              <Button variant="secondary" className="mt-6">Back to Debug</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center gap-3">
        <Link href="/debug">
          <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Back to debug">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="min-w-0">
          <Breadcrumbs items={[{ label: "Debug", href: "/debug" }, { label: "Patch Review" }]} />
          <h1 className="text-xl lg:text-2xl font-bold tracking-tight mt-1">Review proposed changes</h1>
          <p className="text-sm text-muted-foreground">Review the AI-generated patch before applying.</p>
        </div>
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <FileCode className="h-4 w-4 text-primary" />
              <span className="text-sm font-mono font-medium">OrderController.js</span>
            </div>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="text-success">+18 lines</span>
              <span className="text-error">-4 lines</span>
            </div>
          </div>
          <Badge variant="ai">AI Generated</Badge>
        </CardContent>
      </Card>

      {/* Diff viewer */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Changes</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="font-mono text-xs overflow-x-auto">
            {/* Context line */}
            <div className="px-4 py-1 bg-muted/30 text-muted-foreground border-b border-border">
              <span className="text-muted-foreground/50 mr-4">40</span>
              {"    const total = product.price * quantity;"}
            </div>

            {/* Removed lines */}
            {diffCode.removed.map((line, i) => (
              <div key={`r-${i}`} className="px-4 py-0.5 bg-error/5 border-l-2 border-error">
                <span className="text-error/50 mr-4 inline-block w-8 text-right">{line.line}</span>
                <span className="text-error/80 mr-2">-</span>
                <span className="text-foreground/70">{line.content || "\u00A0"}</span>
              </div>
            ))}

            <div className="h-1 bg-border" />

            {/* Added lines */}
            {diffCode.added.map((line, i) => (
              <div key={`a-${i}`} className="px-4 py-0.5 bg-success/5 border-l-2 border-success">
                <span className="text-success/50 mr-4 inline-block w-8 text-right">{line.line}</span>
                <span className="text-success mr-2">+</span>
                <span className="text-foreground/70">{line.content || "\u00A0"}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Explanation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">AI Explanation</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>
              <strong className="text-foreground">Problem:</strong> The original code performs a stock check
              and stock update non-atomically. In a concurrent environment, two requests could
              both pass the stock check simultaneously, leading to overselling.
            </p>
            <p>
              <strong className="text-foreground">Solution:</strong> Wrap the entire order creation flow in a
              MongoDB transaction. This ensures that the stock check, order creation, payment
              processing, and stock update all happen atomically. If any step fails, all changes
              are rolled back.
            </p>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2">
        <Button
          variant="outline"
          className="w-full sm:w-auto text-error hover:text-error hover:bg-error/5"
          onClick={() => setConfirmReject(true)}
          disabled={applied}
        >
          <X className="h-4 w-4 mr-2" />
          Reject
        </Button>
        <Button onClick={() => setConfirmApply(true)} disabled={applied} className="w-full sm:w-auto">
          {applied ? (
            <>
              <Check className="h-4 w-4 mr-2" />
              Patch Applied
            </>
          ) : (
            <>
              <Check className="h-4 w-4 mr-2" />
              Apply Patch
            </>
          )}
        </Button>
        <Button variant="secondary" className="w-full sm:w-auto" onClick={() => toast.success("Diff downloaded")}>
          <Download className="h-4 w-4 mr-2" />
          Download Diff
        </Button>
      </div>

      <ConfirmDialog
        open={confirmApply}
        onOpenChange={setConfirmApply}
        title="Apply this patch?"
        description="This will modify OrderController.js in your repository. The change is tracked by git and can be reverted."
        confirmLabel="Apply Patch"
        onConfirm={applyPatch}
      />
      <ConfirmDialog
        open={confirmReject}
        onOpenChange={setConfirmReject}
        title="Reject this patch?"
        description="The proposed changes will be discarded. You can generate a new patch anytime."
        confirmLabel="Reject"
        variant="destructive"
        onConfirm={rejectPatch}
      />
    </div>
  )
}
