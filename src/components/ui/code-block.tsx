"use client"

import React, { useState } from "react"
import { Check, Copy } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface CodeBlockProps {
  code: string
  language?: string
  className?: string
  showLineNumbers?: boolean
  maxHeight?: string
}

/** Lightweight code block with copy button and minimal token tinting. */
export function CodeBlock({
  code,
  language,
  className,
  showLineNumbers = true,
  maxHeight,
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false)
  const lines = code.split("\n")

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      const ta = document.createElement("textarea")
      ta.value = code
      document.body.appendChild(ta)
      ta.select()
      document.execCommand("copy")
      document.body.removeChild(ta)
    }
    setCopied(true)
    toast.success("Copied to clipboard")
    setTimeout(() => setCopied(false), 2000)
  }

  const tint = (line: string) => {
    // Minimal keyword/string/comment tinting without a heavy highlighter dep
    const parts = line.split(/(\/\/.*$|\/\*.*\*\/|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)/)
    return parts.map((part, i) => {
      if (/^\/\//.test(part) || /^\/\*/.test(part))
        return <span key={i} className="text-muted-foreground/70 italic">{part}</span>
      if (/^["'`]/.test(part))
        return <span key={i} className="text-emerald-700 dark:text-emerald-300">{part}</span>
      const kw = part.split(/(\b(?:const|let|var|function|return|if|else|for|while|await|async|import|from|export|new|try|catch|throw|class|interface|type|require|module)\b)/g)
      return (
        <React.Fragment key={i}>
          {kw.map((k, j) =>
            /^(const|let|var|function|return|if|else|for|while|await|async|import|from|export|new|try|catch|throw|class|interface|type|require|module)$/.test(k) ? (
              <span key={j} className="text-primary font-medium">{k}</span>
            ) : (
              <span key={j}>{k}</span>
            )
          )}
        </React.Fragment>
      )
    })
  }

  return (
    <div className={cn("relative rounded-lg border border-border bg-sidebar overflow-hidden", className)}>
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-muted/40">
        <span className="text-[11px] font-mono text-muted-foreground">{language ?? "code"}</span>
        <button
          onClick={copy}
          className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Copy code"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <div className="overflow-auto" style={maxHeight ? { maxHeight } : undefined}>
        <div className="flex font-mono text-xs leading-relaxed">
          {showLineNumbers && (
            <div className="py-3 px-3 text-right text-muted-foreground/40 select-none border-r border-border shrink-0">
              {lines.map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
          )}
          <pre className="py-3 px-4 flex-1 overflow-x-auto">
            <code className="text-foreground/80">
              {lines.map((line, i) => (
                <div key={i}>{line ? tint(line) : "\u00A0"}</div>
              ))}
            </code>
          </pre>
        </div>
      </div>
    </div>
  )
}
