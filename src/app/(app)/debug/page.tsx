"use client"

import React, { useState } from "react"
import {
  Bug,
  AlertTriangle,
  FileCode,
  CheckCircle,
  Download,
  Loader2,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { CodeBlock } from "@/components/ui/code-block"
import { api } from "@/lib/api"

interface DebugResult {
  rootCause: string
  affectedFiles: Array<{ file: string; impact: string }>
  suggestedFix: string
}

export default function DebugPage() {
  const [trace, setTrace] = useState(`TypeError: Cannot read properties of undefined (reading 'stock')
    at OrderController.createOrder (src/controllers/orderController.js:47:28)
    at processTicksAndRejections (node:internal/process/task_queues:95:5)`)
  const [analyzing, setAnalyzing] = useState(false)
  const [result, setResult] = useState<DebugResult | null>(null)

  const analyze = async () => {
    if (!trace.trim()) {
      toast.error("Enter an error trace to analyze")
      return
    }
    setAnalyzing(true)
    setResult(null)
    try {
      const query = await api.createAiQuery({
        prompt: `Debug this error:\n\n${trace}`,
        type: "debug",
      })
      try {
        const parsed = JSON.parse(query.response)
        setResult(parsed)
      } catch {
        setResult({
          rootCause: query.response || "Analysis complete",
          affectedFiles: [{ file: "unknown", impact: "See root cause above" }],
          suggestedFix: "// Review the analysis above for the suggested fix",
        })
      }
      toast.success("Analysis complete")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Analysis failed")
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Breadcrumbs items={[{ label: "Debug" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Debug an issue</h1>
        <p className="text-sm text-muted-foreground">Describe the error or paste a stack trace to analyze.</p>
      </div>

      <Card>
        <CardContent className="p-6 space-y-4">
          <Textarea
            placeholder="Describe the error or paste a stack trace..."
            className="min-h-[120px] font-mono text-sm"
            value={trace}
            onChange={(e) => setTrace(e.target.value)}
          />
          <Button onClick={analyze} disabled={analyzing} className="w-full sm:w-auto">
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Bug className="h-4 w-4 mr-2" />
                Analyze Issue
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-6 animate-fade-in">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-warning" />
                Root Cause
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{result.rootCause}</p>
            </CardContent>
          </Card>

          {result.affectedFiles.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Affected Files</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {result.affectedFiles.map((item) => (
                    <div key={item.file} className="flex items-center justify-between py-2 px-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <FileCode className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-mono">{item.file}</span>
                      </div>
                      <Badge variant="secondary">{item.impact}</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-success" />
                Suggested Fix
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <CodeBlock code={result.suggestedFix} language="javascript" maxHeight="420px" />
              <div className="flex flex-col sm:flex-row gap-2">
                <Button variant="secondary" className="w-full sm:w-auto" onClick={() => {
                  navigator.clipboard.writeText(result.suggestedFix)
                  toast.success("Fix copied to clipboard")
                }}>
                  <Download className="h-4 w-4 mr-2" />
                  Copy Fix
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
