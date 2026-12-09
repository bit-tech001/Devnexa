"use client"

import React from "react"
import { CodeBlock } from "@/components/ui/code-block"

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  // Renders **bold**, `code`, [link](url). Safe: no dangerouslySetInnerHTML.
  const parts: React.ReactNode[] = []
  const re = /(\*\*.+?\*\*|`[^`]+?`|\[[^\]]+?\]\(https?:\/\/[^\s)]+?\))/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index))
    const tok = m[0]
    if (tok.startsWith("**")) {
      parts.push(<strong key={`${keyPrefix}-${k++}`} className="font-semibold">{tok.slice(2, -2)}</strong>)
    } else if (tok.startsWith("`")) {
      parts.push(
        <code key={`${keyPrefix}-${k++}`} className="rounded bg-muted px-1 py-0.5 font-mono text-[12px]">
          {tok.slice(1, -1)}
        </code>
      )
    } else {
      const label = tok.slice(1, tok.indexOf("]"))
      const url = tok.slice(tok.indexOf("(") + 1, -1)
      parts.push(
        <a key={`${keyPrefix}-${k++}`} href={url} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">
          {label}
        </a>
      )
    }
    last = m.index + tok.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

function renderBlockLines(lines: string[], keyPrefix: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (/^#{1,4}\s/.test(line)) {
      const level = line.match(/^(#{1,4})\s/)![1].length
      const text = line.replace(/^#{1,4}\s/, "")
      const cls = level === 1 ? "text-base font-bold mt-1" : level === 2 ? "text-sm font-bold mt-1" : "text-sm font-semibold mt-1"
      out.push(<div key={`${keyPrefix}-h${i}`} className={cls}>{renderInline(text, `${keyPrefix}-h${i}`)}</div>)
      i++
    } else if (/^\s*>\s?/.test(line)) {
      const quotes: string[] = []
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quotes.push(lines[i].replace(/^\s*>\s?/, ""))
        i++
      }
      out.push(
        <div key={`${keyPrefix}-q${i}`} className="border-l-2 border-primary/40 pl-2 text-muted-foreground italic my-1">
          {quotes.map((q, j) => <div key={j}>{renderInline(q, `${keyPrefix}-q${i}-${j}`)}</div>)}
        </div>
      )
    } else if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const items: string[] = []
      const ordered = /^\s*\d+\.\s+/.test(line)
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ""))
        i++
      }
      out.push(
        ordered ? (
          <ol key={`${keyPrefix}-l${i}`} className="list-decimal ml-5 space-y-0.5 my-1">
            {items.map((it, j) => <li key={j}>{renderInline(it, `${keyPrefix}-l${i}-${j}`)}</li>)}
          </ol>
        ) : (
          <ul key={`${keyPrefix}-l${i}`} className="list-disc ml-5 space-y-0.5 my-1">
            {items.map((it, j) => <li key={j}>{renderInline(it, `${keyPrefix}-l${i}-${j}`)}</li>)}
          </ul>
        )
      )
    } else if (line.trim() === "") {
      out.push(<div key={`${keyPrefix}-s${i}`} className="h-2" />)
      i++
    } else {
      out.push(<p key={`${keyPrefix}-p${i}`} className="my-0.5 leading-relaxed">{renderInline(line, `${keyPrefix}-p${i}`)}</p>)
      i++
    }
  }
  return out
}

export function MarkdownLite({ content }: { content: string }) {
  const sections = React.useMemo(() => {
    const out: Array<{ type: "code"; language?: string; code: string } | { type: "text"; text: string }> = []
    const fence = /```(\w*)\n([\s\S]*?)(?:```|$)/g
    let last = 0
    let m: RegExpExecArray | null
    while ((m = fence.exec(content)) !== null) {
      if (m.index > last) out.push({ type: "text", text: content.slice(last, m.index) })
      out.push({ type: "code", language: m[1] || undefined, code: m[2].replace(/\n$/, "") })
      last = m.index + m[0].length
    }
    if (last < content.length) out.push({ type: "text", text: content.slice(last) })
    if (out.length === 0) out.push({ type: "text", text: content })
    return out
  }, [content])

  return (
    <div className="break-words">
      {sections.map((s, i) =>
        s.type === "code" ? (
          <div key={i} className="my-2">
            <CodeBlock code={s.code} language={s.language} showLineNumbers={s.code.split("\n").length > 3} />
          </div>
        ) : (
          <div key={i}>{renderBlockLines(s.text.split("\n"), `s${i}`)}</div>
        )
      )}
    </div>
  )
}
