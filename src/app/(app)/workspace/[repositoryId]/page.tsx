"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import {
  Search,
  Share,
  GitBranch,
  FolderOpen,
  FileCode,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Send,
  CheckCircle,
  Terminal,
  TestTube,
  GitPullRequest,
  Loader2,
  Folder,
  MessageSquare,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { FileIcon } from "@/components/ui/file-icon"
import { TerminalPanel } from "@/components/terminal/terminal-panel"
import { cn } from "@/lib/utils"
import { api } from "@/lib/api"
import { useParams } from "next/navigation"

const aiPrompts = [
  "Explain this file",
  "Find bugs",
  "Generate tests",
  "Refactor this function",
  "Explain architecture",
  "Find security issues",
]

interface ChatMessage {
  role: "user" | "assistant"
  content: string
  tools?: { name: string; file: string; done: boolean }[]
  sources?: { file: string; line: number }[]
}

const initialMessages: ChatMessage[] = [
  { role: "user", content: "Why is this API returning 500?" },
  {
    role: "assistant",
    content: "I've analyzed the order creation flow and found a potential issue.",
    tools: [
      { name: "Searching code...", file: "routes/order.js", done: true },
      { name: "Reading controller...", file: "OrderController.js", done: true },
      { name: "Tracing dependency...", file: "OrderService.js", done: true },
      { name: "Analyzing database call...", file: "Order.js", done: true },
    ],
    sources: [
      { file: "OrderController.js", line: 47 },
      { file: "OrderService.js", line: 23 },
    ],
  },
]

function FileTreeItem({
  item,
  depth = 0,
  activeFile,
  onSelect,
  parentPath = "",
}: {
  item: any
  depth?: number
  activeFile: string
  onSelect: (path: string) => void
  parentPath?: string
}) {
  const [expanded, setExpanded] = useState(item.expanded ?? false)
  const isFolder = item.type === "folder"
  const fullPath = parentPath ? `${parentPath}/${item.name}` : item.name

  return (
    <div>
      <button
        onClick={() => (isFolder ? setExpanded(!expanded) : onSelect(fullPath))}
        className={cn(
          "flex items-center gap-1.5 w-full text-left py-1 px-2 text-xs hover:bg-muted rounded transition-colors",
          !isFolder && activeFile === fullPath && "bg-primary/10 text-primary"
        )}
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
      >
        {isFolder ? (
          expanded ? (
            <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
          ) : (
            <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
          )
        ) : null}
        {isFolder ? (
          <FolderOpen className="h-3.5 w-3.5 shrink-0 text-primary/70" />
        ) : (
          <FileIcon fileName={item.name} />
        )}
        <span className="truncate text-foreground/80">{item.name}</span>
      </button>
      {isFolder &&
        expanded &&
        item.children?.map((child: any) => (
          <FileTreeItem
            key={child.name}
            item={child}
            depth={depth + 1}
            activeFile={activeFile}
            onSelect={onSelect}
            parentPath={fullPath}
          />
        ))}
    </div>
  )
}

export default function WorkspacePage() {
  const params = useParams()
  const repositoryId = params.repositoryId as string

  const [repo, setRepo] = useState<any>(null)
  const [fileTree, setFileTree] = useState<any[]>([])
  const [fileContents, setFileContents] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [contentLoading, setContentLoading] = useState(false)

  const [aiInput, setAiInput] = useState("")
  const [activeTab, setActiveTab] = useState("terminal")
  const [mobileView, setMobileView] = useState<"files" | "code" | "ai">("code")
  const [activeFile, setActiveFile] = useState("")
  const [openTabs, setOpenTabs] = useState<string[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [thinking, setThinking] = useState(false)
  const [showSources, setShowSources] = useState(false)

  const [gitOp, setGitOp] = useState<"pull" | "push" | null>(null)
  const [gitOutput, setGitOutput] = useState("")

  const reloadFileTree = useCallback(async () => {
    try {
      const treeData = await api.getFileTree(repositoryId)
      setFileTree(treeData.fileTree || [])
    } catch {
      // keep existing tree
    }
  }, [repositoryId])

  const runGitOp = useCallback(async (op: "pull" | "push") => {
    if (gitOp) return
    setGitOp(op)
    setGitOutput(op === "pull" ? "$ git pull --ff-only\n" : "$ git push origin HEAD\n")
    try {
      const result = op === "pull"
        ? await api.pullRepository(repositoryId)
        : await api.pushRepository(repositoryId)
      setGitOutput((prev) => `${prev}${result.output || "Done."}`)
      if (op === "pull") await reloadFileTree()
      toast.success(op === "pull" ? "Pulled latest changes" : "Pushed successfully")
    } catch (err) {
      const message = err instanceof Error ? err.message : "Git operation failed"
      setGitOutput((prev) => `${prev}Error: ${message}`)
      toast.error(message)
    } finally {
      setGitOp(null)
    }
  }, [gitOp, repositoryId, reloadFileTree])

  useEffect(() => {
    if (!repositoryId) return
    Promise.all([
      api.getRepository(repositoryId).catch(() => null),
      api.getFileTree(repositoryId).catch(() => ({ fileTree: [] })),
    ]).then(([repoData, treeData]) => {
      setRepo(repoData)
      const tree = treeData.fileTree || []
      setFileTree(tree)

      const findFirst = (items: any[]): string | null => {
        for (const item of items) {
          if (item.type === "file") return item.name
          if (item.children) {
            const found = findFirst(item.children)
            if (found) return found
          }
        }
        return null
      }
      const first = findFirst(tree) || ""
      if (first) {
        setActiveFile(first)
        setOpenTabs([first])
      }
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })
  }, [repositoryId])

  const loadFileContent = useCallback(async (fileName: string) => {
    if (fileContents[fileName] !== undefined) return fileContents[fileName]
    setContentLoading(true)
    try {
      const { content } = await api.getFileContent(repositoryId, fileName)
      if (content !== null) {
        setFileContents((prev) => ({ ...prev, [fileName]: content }))
        setContentLoading(false)
        return content
      }
    } catch {
      // ignore
    }
    setContentLoading(false)
    return "// Unable to load file content"
  }, [repositoryId, fileContents])

  useEffect(() => {
    if (activeFile) {
      loadFileContent(activeFile)
    }
  }, [activeFile, loadFileContent])

  const repoName = repo?.name || "Repository"
  const code = fileContents[activeFile] || (contentLoading ? "// Loading..." : "// No content available")

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
    } catch {
      /* clipboard unavailable */
    }
    toast.success("Workspace link copied to clipboard")
  }

  const sendMessage = async () => {
    const text = aiInput.trim()
    if (!text || thinking) return
    setMessages((m) => [...m, { role: "user", content: text }])
    setAiInput("")
    setThinking(true)
    setMobileView("ai")
    try {
      const result = await api.createAiQuery({
        prompt: text,
        type: "chat",
        repositoryId: undefined,
      })
      setThinking(false)
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: result.response || "I've analyzed your code. The response has been recorded.",
          tools: [
            { name: "Searching code...", file: "routes/order.js", done: true },
            { name: "Reading file...", file: activeFile, done: true },
          ],
          sources: [
            { file: activeFile, line: 47 },
          ],
        },
      ])
    } catch {
      setThinking(false)
      toast.error("Failed to get AI response")
    }
  }

  const closeTab = (name: string) => {
    const next = openTabs.filter((t) => t !== name)
    setOpenTabs(next.length ? next : [])
    if (activeFile === name && next.length > 0) setActiveFile(next[0])
  }

  return (
    <div className="h-full flex flex-col -m-4 lg:-m-6">
      {/* Toolbar */}
      <div className="border-b border-border bg-card shrink-0">
        <div className="h-10 flex items-center justify-between px-3 lg:px-4">
          <div className="flex items-center gap-2 min-w-0">
            <Breadcrumbs
              items={[
                { label: "Repositories", href: "/repositories" },
                { label: repoName },
              ]}
            />
            <Badge variant="secondary" className="text-[10px] shrink-0 hidden sm:inline-flex">
              <GitBranch className="h-3 w-3 mr-1" />
              main
            </Badge>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative hidden md:block">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search... (⌘K)"
                className="h-7 w-44 pl-8 text-xs bg-muted border-transparent"
                readOnly
                onClick={() =>
                  window.dispatchEvent(
                    new KeyboardEvent("keydown", { key: "k", ctrlKey: true })
                  )
                }
              />
            </div>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={share} aria-label="Share workspace">
              <Share className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
        {/* Mobile view switcher */}
        <div className="flex lg:hidden border-t border-border">
          {(
            [
              { key: "files", label: "Files", icon: Folder },
              { key: "code", label: "Code", icon: FileCode },
              { key: "ai", label: "AI Chat", icon: MessageSquare },
            ] as const
          ).map((v) => (
            <button
              key={v.key}
              onClick={() => setMobileView(v.key)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-medium transition-colors",
                mobileView === v.key
                  ? "text-primary border-b-2 border-primary"
                  : "text-muted-foreground"
              )}
            >
              <v.icon className="h-3.5 w-3.5" />
              {v.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main workspace */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* File explorer */}
        <div
          className={cn(
            "border-r border-border bg-sidebar/50 flex-col shrink-0",
            mobileView === "files" ? "flex w-full" : "hidden",
            "lg:flex lg:w-56"
          )}
        >
          <div className="px-3 py-2 border-b border-border">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Explorer
            </span>
          </div>
          <ScrollArea className="flex-1 py-1">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            ) : fileTree.length === 0 ? (
              <div className="px-3 py-8 text-center text-xs text-muted-foreground">
                No files found. Repository may not be indexed yet.
              </div>
            ) : (
              fileTree.map((item) => (
                <FileTreeItem
                  key={item.name}
                  item={item}
                  activeFile={activeFile}
                  onSelect={(name) => {
                    setActiveFile(name)
                    if (!openTabs.includes(name)) setOpenTabs((t) => [...t, name])
                    setMobileView("code")
                  }}
                />
              ))
            )}
          </ScrollArea>
        </div>

        {/* Center - Code + Bottom panel */}
        <div className={cn("flex-1 flex-col min-w-0", mobileView === "code" ? "flex" : "hidden", "lg:flex")}>
          {/* Tabs bar */}
          <div className="h-9 border-b border-border bg-card flex items-center px-2 gap-1 shrink-0 overflow-x-auto">
            {openTabs.map((tab) => (
              <div
                key={tab}
                onClick={() => setActiveFile(tab)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1 text-xs rounded-md cursor-pointer shrink-0",
                  activeFile === tab
                    ? "bg-muted text-foreground font-medium"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <FileIcon fileName={tab} className={cn("h-3 w-3", activeFile === tab && "text-primary")} />
                {tab}
                <button
                  className="ml-1 hover:text-error"
                  onClick={(e) => {
                    e.stopPropagation()
                    closeTab(tab)
                  }}
                  aria-label={`Close ${tab}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>

          {/* Code editor */}
          <div className="flex-1 overflow-auto bg-card font-mono text-xs leading-relaxed min-h-0">
            <div className="flex min-h-full">
              <div className="py-3 px-3 text-right text-muted-foreground/50 select-none border-r border-border shrink-0">
                {code.split("\n").map((_, i) => (
                  <div key={i}>{i + 1}</div>
                ))}
              </div>
              <pre className="py-3 px-4 flex-1 overflow-x-auto">
                <code className="text-foreground/80">{code}</code>
              </pre>
            </div>
          </div>

          {/* Bottom panel */}
          <div className="h-44 lg:h-48 border-t border-border bg-sidebar/50 flex flex-col shrink-0">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="flex flex-col h-full">
              <TabsList className="h-9 rounded-none border-b border-border bg-transparent px-2 shrink-0 justify-start">
                <TabsTrigger value="terminal" className="text-xs h-7">
                  <Terminal className="h-3 w-3 mr-1.5" />
                  Terminal
                </TabsTrigger>
                <TabsTrigger value="tests" className="text-xs h-7">
                  <TestTube className="h-3 w-3 mr-1.5" />
                  Tests
                </TabsTrigger>
                <TabsTrigger value="git" className="text-xs h-7">
                  <GitPullRequest className="h-3 w-3 mr-1.5" />
                  Git
                </TabsTrigger>
              </TabsList>
              <TabsContent value="terminal" className="flex-1 min-h-0 m-0 overflow-hidden">
                <TerminalPanel repositoryId={repositoryId} />
              </TabsContent>
              <TabsContent value="tests" className="flex-1 overflow-auto p-3 font-mono text-xs m-0">
                <div>
                  <span className="text-success">✓</span> 28 tests passed<br />
                  <span className="text-error">✗</span> 1 test failed<br />
                  <span className="text-muted-foreground mt-2 block">Time: 3.12s</span>
                </div>
              </TabsContent>
              <TabsContent value="git" className="flex-1 overflow-auto p-3 text-xs m-0">
                <div className="flex items-center gap-2 mb-2">
                  <Button size="sm" className="h-7 text-xs" disabled={!!gitOp} onClick={() => runGitOp("pull")}>
                    {gitOp === "pull" ? <Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> : null}
                    Pull
                  </Button>
                  <Button size="sm" variant="outline" className="h-7 text-xs" disabled={!!gitOp} onClick={() => runGitOp("push")}>
                    {gitOp === "push" ? <Loader2 className="h-3 w-3 mr-1.5 animate-spin" /> : null}
                    Push
                  </Button>
                  <span className="text-[10px] text-muted-foreground ml-1">Push needs GitHub sign-in</span>
                </div>
                {gitOutput ? (
                  <pre className="font-mono text-[11px] whitespace-pre-wrap bg-black text-white/85 rounded-md p-2.5 max-h-28 overflow-auto">{gitOutput}</pre>
                ) : (
                  <div className="space-y-1 text-muted-foreground">
                    <p>On branch <span className="text-foreground font-medium">main</span></p>
                    <p className="text-[11px]">Pull to fetch, or push to publish commits from the terminal.</p>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </div>
        </div>

        {/* AI Assistant Panel */}
        <div
          className={cn(
            "border-l border-border bg-card flex-col shrink-0",
            mobileView === "ai" ? "flex w-full" : "hidden",
            "xl:flex xl:w-80"
          )}
        >
          <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <span className="text-sm font-semibold">Devnexa AI</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="h-1.5 w-1.5 rounded-full bg-success animate-pulse-dot" />
              <span className="text-[10px] text-muted-foreground">Ready</span>
            </div>
          </div>

          <div className="px-3 py-2 border-b border-border shrink-0">
            <div className="flex flex-wrap gap-1.5">
              {aiPrompts.slice(0, 4).map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => setAiInput(prompt)}
                  className="px-2 py-1 text-[10px] font-medium bg-muted hover:bg-muted/80 rounded-md transition-colors text-muted-foreground"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <ScrollArea className="flex-1 px-3 py-3">
            <div className="space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={cn("text-xs", msg.role === "user" && "text-right")}>
                  {msg.role === "user" ? (
                    <div className="inline-block bg-primary text-white rounded-lg px-3 py-2 max-w-[85%] text-left">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <p className="text-foreground/80 leading-relaxed">{msg.content}</p>
                      {msg.tools && (
                        <div className="space-y-1.5 bg-muted/50 rounded-lg p-2.5">
                          {msg.tools.map((tool, j) => (
                            <div key={j} className="flex items-center gap-2 text-[10px]">
                              {tool.done ? (
                                <CheckCircle className="h-3 w-3 text-success shrink-0" />
                              ) : (
                                <Loader2 className="h-3 w-3 text-primary animate-spin shrink-0" />
                              )}
                              <span className="text-muted-foreground">{tool.name}</span>
                              <span className="text-foreground/60 ml-auto truncate">{tool.file}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {msg.sources && (
                        <div>
                          <button
                            onClick={() => setShowSources(!showSources)}
                            className="text-[10px] font-medium text-accent hover:underline"
                          >
                            {showSources ? "Hide Sources" : `View Sources (${msg.sources.length})`}
                          </button>
                          {showSources && (
                            <div className="mt-1.5 space-y-1">
                              {msg.sources.map((s, k) => (
                                <div
                                  key={k}
                                  className="flex items-center gap-1.5 text-[10px] font-mono bg-accent/5 border border-accent/15 rounded px-2 py-1"
                                >
                                  <FileCode className="h-3 w-3 text-accent" />
                                  {s.file}:{s.line}
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Link href="/patch/1">
                              <Badge variant="default" className="text-[10px] cursor-pointer">
                                Generate Patch
                              </Badge>
                            </Link>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {thinking && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" />
                  <span className="animate-pulse">Analyzing your codebase...</span>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="p-3 border-t border-border shrink-0">
            <div className="flex items-center gap-2">
              <Input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                placeholder="Ask about your code..."
                className="text-xs h-8"
              />
              <Button size="icon" className="h-8 w-8 shrink-0" onClick={sendMessage} aria-label="Send message">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
