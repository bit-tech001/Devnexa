import type React from "react"
import {
  TypescriptOriginal,
  JavascriptOriginal,
  PythonOriginal,
  GoOriginal,
  RustOriginal,
  JavaOriginal,
  CsharpOriginal,
  CplusplusOriginal,
  PhpOriginal,
  RubyOriginal,
  SwiftOriginal,
  KotlinOriginal,
  Html5Original,
  Css3Original,
  MysqlOriginal,
  BashOriginal,
  ReactOriginal,
  NextjsOriginal,
  ExpressOriginal,
  FastapiOriginal,
  NodejsOriginal,
} from "devicons-react"
import { FileCode } from "lucide-react"
import { cn } from "@/lib/utils"

type IconComponent = React.FunctionComponent<React.SVGProps<SVGElement> & { size?: number | string }>

const LANGUAGE_ICONS: Record<string, IconComponent> = {
  typescript: TypescriptOriginal,
  javascript: JavascriptOriginal,
  python: PythonOriginal,
  go: GoOriginal,
  rust: RustOriginal,
  java: JavaOriginal,
  csharp: CsharpOriginal,
  cpp: CplusplusOriginal,
  cplusplus: CplusplusOriginal,
  php: PhpOriginal,
  ruby: RubyOriginal,
  swift: SwiftOriginal,
  kotlin: KotlinOriginal,
  html: Html5Original,
  css: Css3Original,
  sql: MysqlOriginal,
  shell: BashOriginal,
  bash: BashOriginal,
  react: ReactOriginal,
  next: NextjsOriginal,
  express: ExpressOriginal,
  fastapi: FastapiOriginal,
  node: NodejsOriginal,
}

export interface CodeLanguage {
  id: string
  label: string
}

export const CODE_LANGUAGES: CodeLanguage[] = [
  { id: "typescript", label: "TypeScript" },
  { id: "javascript", label: "JavaScript" },
  { id: "python", label: "Python" },
  { id: "go", label: "Go" },
  { id: "rust", label: "Rust" },
  { id: "java", label: "Java" },
  { id: "csharp", label: "C#" },
  { id: "cpp", label: "C++" },
  { id: "php", label: "PHP" },
  { id: "ruby", label: "Ruby" },
  { id: "swift", label: "Swift" },
  { id: "kotlin", label: "Kotlin" },
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "sql", label: "SQL" },
  { id: "shell", label: "Shell" },
]

export function languageLabel(id: string): string {
  return CODE_LANGUAGES.find((l) => l.id === id)?.label ?? id
}

export function LanguageIcon({ language, className, size = 16 }: { language: string; className?: string; size?: number | string }) {
  const Icon = LANGUAGE_ICONS[language.toLowerCase()]
  if (!Icon) {
    return <FileCode className={cn("h-4 w-4 shrink-0 text-muted-foreground", className)} aria-hidden="true" />
  }
  return <Icon size={size} className={cn("shrink-0", className)} aria-hidden="true" />
}
