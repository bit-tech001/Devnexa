"use client"

import React, { useState } from "react"
import {
  Save,
  Sparkles,
  CheckCircle,
  FileQuestion,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { CodeBlock } from "@/components/ui/code-block"
import { EmptyState } from "@/components/ui/empty-state"
import { CODE_LANGUAGES, LanguageIcon, languageLabel } from "@/components/ui/language-icon"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select"
import { api } from "@/lib/api"

const pipelineSteps = ["Analyzing prompt", "Selecting patterns", "Generating code", "Validating output"]

export default function PlaygroundPage() {
  const [prompt, setPrompt] = useState("Create a REST API for managing products with CRUD operations.")
  const [language, setLanguage] = useState("javascript")
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [outputCode, setOutputCode] = useState("")
  const [currentStep, setCurrentStep] = useState(0)
  const [explanation, setExplanation] = useState("")
  const [explaining, setExplaining] = useState(false)
  const [bannerVisible, setBannerVisible] = useState(true)

  const generate = async () => {
    if (!prompt.trim()) {
      toast.error("Describe what you want to build first")
      return
    }
    setGenerating(true)
    setGenerated(false)
    setCurrentStep(0)
    setExplanation("")

    try {
      setCurrentStep(1)
      const result = await api.createAiQuery({
        prompt: `Generate ${language} code: ${prompt}`,
        type: "code-generation",
      })
      setCurrentStep(3)
      setOutputCode(result.response || "// No code generated")
      setGenerated(true)
      toast.success("Code generated successfully")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate code")
    } finally {
      setGenerating(false)
    }
  }

  const explainCode = async () => {
    if (!outputCode) return
    setExplaining(true)
    setExplanation("")
    try {
      const result = await api.createAiQuery({
        prompt: `Explain this code briefly:\n\n${outputCode}`,
        type: "chat",
      })
      setExplanation(result.response || "No explanation available.")
    } catch {
      toast.error("Failed to explain code")
    } finally {
      setExplaining(false)
    }
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <Breadcrumbs items={[{ label: "Playground" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">AI Playground</h1>
        <p className="text-sm text-muted-foreground">Generate code with AI assistance.</p>
      </div>

      {bannerVisible && (
        <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-primary via-primary/90 to-accent p-4 sm:p-5 text-white shadow-md">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(255,255,255,0.18),transparent)]" />
          <div className="absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-white/10" />
          <button
            onClick={() => setBannerVisible(false)}
            className="absolute right-3 top-3 rounded-md p-1 text-white/70 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 shrink-0">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm sm:text-base">Experiment freely with AI</p>
              <p className="text-white/75 text-xs sm:text-sm leading-relaxed">
                Generations here are sandboxed — nothing touches your repositories until you copy it over.
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium shrink-0">
              <LanguageIcon language={language} size={16} />
              {languageLabel(language)}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-accent" />
                Prompt
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="playground-lang">Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger id="playground-lang">
                    <span className="flex items-center gap-2">
                      <LanguageIcon language={language} size={16} />
                      <span>{languageLabel(language)}</span>
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {CODE_LANGUAGES.map((lang) => (
                      <SelectItem key={lang.id} value={lang.id}>
                        <span className="flex items-center gap-2">
                          <LanguageIcon language={lang.id} size={16} />
                          <span>{lang.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="playground-prompt">What should the AI build?</Label>
                <Textarea
                  id="playground-prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[160px] text-sm"
                  placeholder="Describe what you want to build..."
                />
              </div>
              <Button className="w-full" onClick={generate} disabled={generating}>
                {generating ? (
                  <>
                    <Sparkles className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-2" />
                    Generate Code
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">AI Pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-xs">
                {pipelineSteps.map((step, i) => {
                  const done = generated || (generating && i < currentStep)
                  const active = generating && i === currentStep
                  return (
                    <div key={step} className="flex items-center gap-2">
                      {done ? (
                        <CheckCircle className="h-3.5 w-3.5 text-success shrink-0" />
                      ) : active ? (
                        <div className="h-3.5 w-3.5 rounded-full border-2 border-primary border-t-transparent animate-spin shrink-0" />
                      ) : (
                        <div className="h-3.5 w-3.5 rounded-full border-2 border-border shrink-0" />
                      )}
                      <span className={done || active ? "" : "text-muted-foreground"}>{step}...</span>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle className="text-sm flex items-center gap-2">
              Generated Code
              <span className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                <LanguageIcon language={language} size={14} />
                {languageLabel(language)}
              </span>
            </CardTitle>
            {generated && (
              <div className="flex gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={explainCode}
                  disabled={explaining}
                >
                  <FileQuestion className="h-3.5 w-3.5 mr-1" />
                  {explaining ? "Explaining..." : "Explain"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => {
                    navigator.clipboard.writeText(outputCode)
                    toast.success("Copied to clipboard")
                  }}
                >
                  <Save className="h-3.5 w-3.5 mr-1" />
                  Copy
                </Button>
              </div>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {generated ? (
              <CodeBlock code={outputCode} language={language} maxHeight="560px" />
            ) : (
              <EmptyState
                icon={Sparkles}
                title={generating ? "Generating your code..." : "No code yet"}
                description={generating ? "The AI is writing code based on your prompt." : "Describe what you want to build and click Generate Code."}
              />
            )}
            {explaining && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-3">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-accent" />
                <span>Analyzing code...</span>
              </div>
            )}
            {explanation && !explaining && (
              <div className="rounded-lg border border-border bg-muted/30 p-4">
                <div className="flex items-center gap-2 mb-2">
                  <FileQuestion className="h-3.5 w-3.5 text-accent" />
                  <span className="text-xs font-semibold">Explanation</span>
                </div>
                <div className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap">
                  {explanation}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
