import { cn } from "@/lib/utils"

const MARK_DARK = "#0e1626"
const MARK_BLUE = "#2277ff"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("h-8 w-8 shrink-0", className)} aria-hidden="true">
      <defs>
        <clipPath id="devnexa-mark-clip">
          <rect x="4" y="4" width="40" height="40" rx="10" />
        </clipPath>
      </defs>
      <rect x="4" y="4" width="40" height="40" rx="10" fill={MARK_DARK} />
      <g clipPath="url(#devnexa-mark-clip)">
        <rect x="-14" y="15.5" width="76" height="6.5" fill="#ffffff" transform="rotate(45 24 24)" />
        <rect x="-14" y="24" width="76" height="11" rx="5.5" fill={MARK_BLUE} transform="rotate(45 24 24)" />
      </g>
    </svg>
  )
}

export function LogoWordmark({ theme = "light", className }: { theme?: "light" | "dark"; className?: string }) {
  return (
    <span className={cn("text-lg font-extrabold tracking-tight", className)}>
      <span className={theme === "dark" ? "text-white" : "text-foreground"}>Dev</span>
      <span className="text-[#2277ff]">nexa</span>
    </span>
  )
}

export function Logo({
  theme = "light",
  markClassName,
  wordClassName,
  className,
  showWordmark = true,
}: {
  theme?: "light" | "dark"
  markClassName?: string
  wordClassName?: string
  className?: string
  showWordmark?: boolean
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark className={markClassName} />
      {showWordmark && <LogoWordmark theme={theme} className={wordClassName} />}
    </span>
  )
}
