import {
  LayoutDashboard,
  GitBranch,
  Play,
  MessageSquare,
  Bug,
  Code2,
  FlaskConical,
  GitPullRequest,
  Network,
  Shield,
  Bell,
  BarChart3,
  Users,
  Settings,
  HelpCircle,
  User,
  Wrench,
  Workflow,
  Database,
  LayoutDashboardIcon,
  Lock,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
}

export const mainNav: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Repositories", href: "/repositories", icon: GitBranch },
  { label: "Playground", href: "/playground", icon: Play },
  { label: "AI Chat", href: "/ai-chat", icon: MessageSquare },
  { label: "Debug", href: "/debug", icon: Bug },
  { label: "Code Generation", href: "/code-generation", icon: Code2 },
  { label: "Tests", href: "/tests", icon: FlaskConical },
  { label: "PR Reviews", href: "/pr-reviews", icon: GitPullRequest },
  { label: "Auto Fixes", href: "/auto-fixes", icon: Wrench },
  { label: "CI/CD Pipelines", href: "/pipelines", icon: Workflow },
  { label: "Architecture", href: "/architecture", icon: Network },
  { label: "Security", href: "/security", icon: Shield },
  { label: "Team Dashboard", href: "/team-dashboard", icon: BarChart3 },
  { label: "Team", href: "/team", icon: Users },
  { label: "Enterprise", href: "/enterprise", icon: Lock },
  { label: "Notifications", href: "/notifications", icon: Bell },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Database", href: "/admin/database", icon: Database },
]

export const bottomNav: NavItem[] = [
  { label: "Profile", href: "/profile", icon: User },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Help", href: "#", icon: HelpCircle },
]

export const mobileNav: NavItem[] = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Repos", href: "/repositories", icon: GitBranch },
  { label: "AI Chat", href: "/ai-chat", icon: MessageSquare },
  { label: "Debug", href: "/debug", icon: Bug },
  { label: "Settings", href: "/settings", icon: Settings },
]
