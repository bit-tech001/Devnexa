import {
  BookOpen,
  Braces,
  CodeXml,
  Cpu,
  Database,
  File,
  FileArchive,
  FileCode,
  FileImage,
  FileTerminal,
  FileText,
  Globe,
  Lock,
  Music,
  Package,
  Palette,
  Settings2,
  Video,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

interface FileMeta {
  icon: LucideIcon
  className: string
}

function metaFor(fileName: string): FileMeta {
  const base = fileName.split("/").pop() || fileName
  const lower = base.toLowerCase()

  // Basename overrides (config / special files)
  if (lower === "dockerfile" || lower.startsWith("dockerfile.")) return { icon: Package, className: "text-blue-500" }
  if (lower === "package.json" || lower === "package-lock.json" || lower === "pnpm-lock.yaml" || lower === "yarn.lock" || lower === "bun.lockb") return { icon: Package, className: "text-red-500" }
  if (lower.startsWith(".env")) return { icon: Settings2, className: "text-green-600" }
  if (lower === ".gitignore" || lower === ".gitattributes" || lower === ".dockerignore" || lower === ".eslintignore" || lower === ".prettierignore") return { icon: Settings2, className: "text-gray-400" }
  if (lower === "tsconfig.json" || lower.endsWith(".config.ts") || lower.endsWith(".config.js") || lower.endsWith(".config.mjs") || lower === "vite.config.ts" || lower === "next.config.ts" || lower === "next.config.mjs" || lower === "postcss.config.mjs" || lower === "drizzle.config.ts") return { icon: Settings2, className: "text-gray-500" }
  if (lower === "index.html") return { icon: Globe, className: "text-orange-500" }
  if (lower === "metadata.json") return { icon: Braces, className: "text-amber-500" }
  if (lower === "license" || lower === "licence") return { icon: BookOpen, className: "text-gray-500" }

  const dot = lower.lastIndexOf(".")
  const ext = dot >= 0 ? lower.slice(dot + 1) : ""

  switch (ext) {
    // TypeScript / JavaScript
    case "ts":
    case "mts":
    case "cts":
      return { icon: FileCode, className: "text-blue-600" }
    case "tsx":
      return { icon: CodeXml, className: "text-sky-500" }
    case "js":
    case "mjs":
    case "cjs":
      return { icon: FileCode, className: "text-yellow-500" }
    case "jsx":
      return { icon: CodeXml, className: "text-yellow-500" }
    // Data
    case "json":
    case "jsonc":
      return { icon: Braces, className: "text-amber-500" }
    case "sql":
      return { icon: Database, className: "text-amber-600" }
    case "csv":
    case "tsv":
      return { icon: FileText, className: "text-green-600" }
    // Styles / markup
    case "css":
    case "scss":
    case "sass":
    case "less":
      return { icon: Palette, className: "text-blue-500" }
    case "html":
    case "htm":
    case "xml":
    case "svg":
      return { icon: CodeXml, className: "text-orange-500" }
    case "vue":
    case "svelte":
    case "astro":
      return { icon: CodeXml, className: "text-emerald-500" }
    // Docs / text
    case "md":
    case "mdx":
    case "rst":
      return { icon: BookOpen, className: "text-gray-500" }
    case "txt":
    case "log":
      return { icon: FileText, className: "text-gray-500" }
    case "pdf":
      return { icon: FileText, className: "text-red-500" }
    case "doc":
    case "docx":
      return { icon: FileText, className: "text-blue-500" }
    // Languages
    case "py":
      return { icon: FileCode, className: "text-green-600" }
    case "java":
      return { icon: FileCode, className: "text-red-500" }
    case "kt":
    case "kts":
      return { icon: FileCode, className: "text-purple-500" }
    case "swift":
      return { icon: FileCode, className: "text-orange-500" }
    case "go":
      return { icon: FileCode, className: "text-cyan-500" }
    case "rs":
      return { icon: FileCode, className: "text-orange-700 dark:text-orange-300" }
    case "php":
      return { icon: FileCode, className: "text-indigo-500" }
    case "rb":
      return { icon: FileCode, className: "text-red-600" }
    case "c":
    case "h":
    case "cpp":
    case "hpp":
    case "cc":
      return { icon: FileCode, className: "text-slate-500" }
    case "cs":
      return { icon: FileCode, className: "text-violet-600" }
    case "sh":
    case "bash":
    case "zsh":
    case "ps1":
    case "bat":
      return { icon: FileTerminal, className: "text-gray-600" }
    case "yml":
    case "yaml":
    case "toml":
    case "ini":
      return { icon: Settings2, className: "text-gray-500" }
    // Media / archives
    case "png":
    case "jpg":
    case "jpeg":
    case "gif":
    case "webp":
    case "ico":
    case "avif":
      return { icon: FileImage, className: "text-purple-500" }
    case "mp3":
    case "wav":
    case "ogg":
    case "flac":
      return { icon: Music, className: "text-pink-500" }
    case "mp4":
    case "webm":
    case "mov":
      return { icon: Video, className: "text-pink-500" }
    case "zip":
    case "tar":
    case "gz":
    case "rar":
    case "7z":
      return { icon: FileArchive, className: "text-stone-500" }
    case "ttf":
    case "otf":
    case "woff":
    case "woff2":
      return { icon: FileText, className: "text-purple-400" }
    case "wasm":
      return { icon: Cpu, className: "text-indigo-500" }
    case "pem":
    case "key":
    case "crt":
      return { icon: Lock, className: "text-amber-600" }
    default:
      return { icon: File, className: "text-muted-foreground" }
  }
}

export function FileIcon({ fileName, className }: { fileName: string; className?: string }) {
  const meta = metaFor(fileName)
  const Icon = meta.icon
  return <Icon className={cn("h-3.5 w-3.5 shrink-0", meta.className, className)} aria-hidden="true" />
}
