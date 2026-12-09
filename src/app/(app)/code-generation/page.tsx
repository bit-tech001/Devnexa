"use client"

import React, { useState } from "react"
import {
  Code2,
  Sparkles,
  Loader2,
  Copy,
  Check,
  FileCode,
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
  SelectValue,
} from "@/components/ui/select"
import { api } from "@/lib/api"

export default function CodeGenerationPage() {
  const [prompt, setPrompt] = useState("")
  const [language, setLanguage] = useState("typescript")
  const [framework, setFramework] = useState("react")
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState(false)
  const [outputCode, setOutputCode] = useState("")
  const [copied, setCopied] = useState(false)

  const generate = async () => {
    if (!prompt.trim()) {
      toast.error("Describe what you want to generate")
      return
    }
    setGenerating(true)
    setGenerated(false)
    try {
      const fullPrompt = `Generate ${language} code using ${framework}: ${prompt}`
      const result = await api.createAiQuery({
        prompt: fullPrompt,
        type: "code-generation",
      })
      setOutputCode(result.response || "// No code generated")
      setGenerated(true)
      toast.success("Code generated successfully")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to generate code")
    } finally {
      setGenerating(false)
    }
  }

  const copyCode = () => {
    navigator.clipboard.writeText(outputCode)
    setCopied(true)
    toast.success("Copied to clipboard")
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <Breadcrumbs items={[{ label: "Code Generation" }]} />
        <h1 className="text-2xl font-bold tracking-tight mt-1">Code Generation</h1>
        <p className="text-sm text-muted-foreground">Generate production-ready code with AI assistance.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Code2 className="h-4 w-4 text-accent" />
                Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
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
                <Label>Framework</Label>
                <Select value={framework} onValueChange={setFramework}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="react">
                      <span className="flex items-center gap-2">
                        <LanguageIcon language="react" size={16} />
                        <span>React</span>
                      </span>
                    </SelectItem>
                    <SelectItem value="next">
                      <span className="flex items-center gap-2">
                        <LanguageIcon language="next" size={16} />
                        <span>Next.js</span>
                      </span>
                    </SelectItem>
                    <SelectItem value="express">
                      <span className="flex items-center gap-2">
                        <LanguageIcon language="express" size={16} />
                        <span>Express</span>
                      </span>
                    </SelectItem>
                    <SelectItem value="fastapi">
                      <span className="flex items-center gap-2">
                        <LanguageIcon language="fastapi" size={16} />
                        <span>FastAPI</span>
                      </span>
                    </SelectItem>
                    <SelectItem value="gin">
                      <span className="flex items-center gap-2">
                        <LanguageIcon language="gin" size={16} />
                        <span>Gin</span>
                      </span>
                    </SelectItem>
                    <SelectItem value="none">None</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="cg-prompt">What to generate?</Label>
                <Textarea
                  id="cg-prompt"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  className="min-h-[120px] text-sm"
                  placeholder="e.g., A user authentication middleware with JWT validation..."
                />
              </div>
              <Button className="w-full" onClick={generate} disabled={generating}>
                {generating ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Generating...</>
                ) : (
                  <><Sparkles className="h-4 w-4 mr-2" /> Generate</>
                )}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <Card className="h-full">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <CardTitle className="text-sm flex items-center gap-2">
                Generated Code
                <span className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  <LanguageIcon language={language} size={14} />
                  {languageLabel(language)}
                </span>
              </CardTitle>
              {generated && (
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={copyCode}>
                  {copied ? <Check className="h-3.5 w-3.5 mr-1" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                  {copied ? "Copied" : "Copy"}
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {generated ? (
                <CodeBlock code={outputCode} language={language} maxHeight="560px" />
              ) : (
                <EmptyState
                  icon={FileCode}
                  title={generating ? "Generating..." : "No code yet"}
                  description={generating ? "AI is writing your code." : "Configure and click Generate to create code."}
                />
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
