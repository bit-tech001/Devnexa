/**
 * Deterministic architecture builder.
 *
 * Derives the system diagram from the REAL indexed repository data
 * (file tree + file contents) instead of asking an LLM to invent it:
 *  - components  = top-level directory groups from actual file paths
 *  - dependencies = actual import statements resolved between files
 *  - externals    = most-imported third-party packages (+ package.json deps)
 *
 * Pure + synchronous, so analysis is real-time and never fails because
 * an AI provider is down. The AI layer (server/lib/ai.ts) is only used
 * for an optional one-line description with graceful fallback.
 */

export type ArchNodeType =
  | "frontend"
  | "gateway"
  | "service"
  | "database"
  | "cache"
  | "external";

export interface ArchNode {
  id: string;
  label: string;
  type: ArchNodeType;
  x: number;
  y: number;
  files: string[];
  fileCount: number;
}

export interface ArchEdge {
  from: string;
  to: string;
}

export interface FileTreeNode {
  name: string;
  type: "file" | "folder";
  children?: FileTreeNode[];
}

export interface ArchitectureResult {
  nodes: ArchNode[];
  edges: ArchEdge[];
  description: string;
  meta: {
    indexed: boolean;
    totalFiles: number;
    languages: Record<string, number>;
    frameworks: string[];
    entryPoints: string[];
    apiEndpoints: number;
    source: "static";
    generatedAt: string;
  };
}

const MAX_GROUPS = 8;
const MAX_EDGES = 28;
const MAX_EXTERNAL_NODES = 3;
const MAX_FILES_PER_NODE = 60;

const EXT_LANG: Record<string, string> = {
  js: "javascript",
  jsx: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  ts: "typescript",
  tsx: "typescript",
  py: "python",
  java: "java",
  go: "go",
  cs: "csharp",
  php: "php",
  rb: "ruby",
  rs: "rust",
  sql: "sql",
  json: "json",
  html: "html",
  css: "css",
};

const NODE_BUILTINS = new Set([
  "fs", "path", "os", "http", "https", "url", "util", "events",
  "crypto", "stream", "zlib", "child_process", "cluster", "worker_threads",
]);

function languageOf(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  return EXT_LANG[ext] ?? "other";
}

function flattenTree(nodes: FileTreeNode[] | null | undefined, prefix = ""): string[] {
  if (!nodes || !Array.isArray(nodes)) return [];
  const out: string[] = [];
  for (const n of nodes) {
    const full = prefix ? `${prefix}/${n.name}` : n.name;
    if (n.type === "file") out.push(full);
    else if (n.children) out.push(...flattenTree(n.children, full));
  }
  return out;
}

function groupOf(path: string): string {
  const segs = path.split("/").filter(Boolean);
  if (segs.length >= 3) return `${segs[0]}/${segs[1]}`;
  // A lone file directly under a top-level dir belongs to that dir's group
  // (avoids one-node-per-file noise like "server/index.ts").
  if (segs.length === 2) return segs[1].includes(".") ? segs[0] : `${segs[0]}/${segs[1]}`;
  if (segs.length === 1) return "(root)";
  return "(root)";
}

function isManifest(path: string): boolean {
  return /(^|\/)package\.json$/.test(path) || /\.lock$/.test(path) || /lock\.yaml$/.test(path);
}

function classifyGroup(group: string, files: string[]): ArchNodeType {
  const g = group.toLowerCase();
  const exts = files.map((f) => f.split(".").pop()?.toLowerCase() ?? "");
  const uiExts = exts.filter((e) => ["tsx", "jsx", "vue", "svelte", "css", "scss"].includes(e)).length;

  if (/schema|drizzle|prisma|migration|\.sql|knex|typeorm|sequelize/.test(g + " " + files.join(" "))) {
    if (/\.sql$/.test(files.join(" ")) || /schema|drizzle|prisma|migration/.test(g)) return "database";
  }
  if (/redis|cache|memcached/.test(g)) return "cache";
  if (/middleware|auth|gateway/.test(g)) return "gateway";
  if (
    /component|page|app\/|view|public|style|asset|static/.test(g) ||
    (uiExts > 0 && uiExts >= files.length * 0.3)
  ) {
    return "frontend";
  }
  return "service";
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "root";
}

const IMPORT_RE =
  /(?:import\s+(?:[^'"]+\s+from\s+)?["']([^"']+)["'])|(?:require\(\s*["']([^"']+)["']\s*\))|(?:import\(\s*["']([^"']+)["']\s*\))/g;

const ALIAS_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".py", ".go", ".json"];

function stripExtension(p: string): string {
  return p.replace(/\.[a-z0-9]+$/i, "");
}

/**
 * Resolve bundler path aliases (`@/...`, `~/...`) against indexed files.
 *
 * The old implementation compared the raw specifier with `endsWith`,
 * which never matched because indexed paths carry file extensions
 * (`@/components/Header` vs `src/components/Header.tsx`) — so every
 * aliased import was silently dropped and Next.js-style repos showed
 * components with zero internal dependencies.
 */
function resolveAlias(spec: string, knownFiles: Set<string>): string | null {
  const stripped = spec.replace(/^@\/|^~\//, "");
  const candidates = [
    stripped,
    ...ALIAS_EXTENSIONS.map((ext) => stripped + ext),
    ...ALIAS_EXTENSIONS.map((ext) => `${stripped}/index${ext}`),
    // `@/*` commonly maps to `./src/*` (see tsconfig paths)
    `src/${stripped}`,
    ...ALIAS_EXTENSIONS.map((ext) => `src/${stripped}${ext}`),
    ...ALIAS_EXTENSIONS.map((ext) => `src/${stripped}/index${ext}`),
  ];
  for (const c of candidates) {
    if (knownFiles.has(c)) return c;
  }
  // Extension-insensitive suffix match as a last resort
  // (`@/components/Header` -> `src/components/Header.tsx`).
  for (const f of knownFiles) {
    const bare = stripExtension(f);
    if (bare === stripped || bare.endsWith(`/${stripped}`)) return f;
  }
  return null;
}

function resolveRelative(fromFile: string, spec: string, knownFiles: Set<string>): string | null {
  const dir = fromFile.split("/").slice(0, -1).join("/");
  const base = (dir ? dir + "/" : "") + spec;
  const parts = base.split("/");
  const norm: string[] = [];
  for (const p of parts) {
    if (p === "" || p === ".") continue;
    if (p === "..") norm.pop();
    else norm.push(p);
  }
  const joined = norm.join("/");
  const candidates = [
    joined,
    joined + ".ts",
    joined + ".tsx",
    joined + ".js",
    joined + ".jsx",
    joined + ".py",
    joined + ".go",
    joined + ".json",
    joined + "/index.ts",
    joined + "/index.js",
  ];
  for (const c of candidates) {
    if (knownFiles.has(c)) return c;
  }
  // Prefix match (extensionless / aliased paths like @/...)
  for (const f of knownFiles) {
    if (f === joined || f.startsWith(joined + ".")) return f;
  }
  return null;
}

export function buildArchitecture(
  fileTree: FileTreeNode[] | null | undefined,
  fileContents: Record<string, string> | null | undefined
): ArchitectureResult {
  const generatedAt = new Date().toISOString();
  const contents: Record<string, string> = fileContents ?? {};
  let paths = Object.keys(contents);
  if (paths.length === 0) paths = flattenTree(fileTree);

  if (paths.length === 0) {
    return {
      nodes: [],
      edges: [],
      description: "This repository has no indexed files yet. Reindex it from Repositories to generate a live architecture diagram.",
      meta: {
        indexed: false,
        totalFiles: 0,
        languages: {},
        frameworks: [],
        entryPoints: [],
        apiEndpoints: 0,
        source: "static",
        generatedAt,
      },
    };
  }

  const knownFiles = new Set(paths.map((p) => p.replace(/^\.\//, "")));

  // Languages
  const languages: Record<string, number> = {};
  for (const p of paths) {
    const lang = languageOf(p);
    if (lang !== "other") languages[lang] = (languages[lang] ?? 0) + 1;
  }

  // Frameworks from package.json / dependency manifests
  const frameworks: string[] = [];
  const pkgKey = paths.find((p) => /(^|\/)package\.json$/.test(p));
  let pkgDeps: string[] = [];
  if (pkgKey && contents[pkgKey]) {
    try {
      const pkg = JSON.parse(contents[pkgKey]);
      pkgDeps = Object.keys({ ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) });
      const has = (...names: string[]) => names.some((n) => pkgDeps.includes(n));
      if (has("next")) frameworks.push("Next.js");
      if (has("react")) frameworks.push("React");
      if (has("express")) frameworks.push("Express");
      if (has("@nestjs/common")) frameworks.push("NestJS");
      if (has("drizzle-orm")) frameworks.push("Drizzle ORM");
      if (has("prisma", "@prisma/client")) frameworks.push("Prisma");
      if (has("mongoose")) frameworks.push("Mongoose");
      if (has("redis", "ioredis")) frameworks.push("Redis");
      if (has("socket.io")) frameworks.push("Socket.IO");
    } catch {
      // malformed package.json — ignore
    }
  }
  const allCode = Object.values(contents).join("\n");
  if (/from\s+["']django|import\s+django/.test(allCode)) frameworks.push("Django");
  if (/from\s+flask\s+import|import\s+flask/.test(allCode)) frameworks.push("Flask");
  if (/from\s+fastapi\s+import/.test(allCode)) frameworks.push("FastAPI");

  // Entry points + API endpoints (real detections, also surfaced in meta)
  const entryPoints = paths.filter((p) =>
    /(^|\/)(index|main|app|server)\.(js|ts|jsx|tsx|py|go|java)$/.test(p)
  );
  const apiMatches = allCode.match(
    /\b(app|router|server)\s*\.\s*(get|post|put|patch|delete)\s*\(\s*["'`]([^"'`]+)["'`]/g
  );
  const apiEndpoints = apiMatches ? apiMatches.length : 0;

  // Group files -> components (cap + merge tail into "other").
  // Dependency manifests (package.json, lockfiles) are not components —
  // their deps already surface via framework detection + external edges —
  // so they are excluded from grouping instead of becoming a junk node.
  const byGroup = new Map<string, string[]>();
  for (const p of paths) {
    if (isManifest(p)) continue;
    const g = groupOf(p);
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g)!.push(p);
  }
  const sorted = [...byGroup.entries()].sort((a, b) => b[1].length - a[1].length);
  const kept = sorted.slice(0, MAX_GROUPS - 1);
  const tail = sorted.slice(MAX_GROUPS - 1);
  const groups = new Map<string, string[]>(kept);
  if (tail.length > 0) {
    groups.set("(other)", tail.flatMap(([, files]) => files));
  }
  // Degenerate repo (only manifests): keep a single group so the
  // diagram still shows something instead of an empty canvas.
  if (groups.size === 0) {
    groups.set("(root)", [...paths]);
  }

  const fileToGroup = new Map<string, string>();
  for (const [g, files] of groups) for (const f of files) fileToGroup.set(f, g);

  // Edges from real imports + external package usage
  const edgeCounts = new Map<string, number>();
  const externalCounts = new Map<string, number>();
  const addEdge = (from: string, to: string) => {
    if (from === to) return;
    const key = `${from}→${to}`;
    edgeCounts.set(key, (edgeCounts.get(key) ?? 0) + 1);
  };

  for (const [file, content] of Object.entries(contents)) {
    if (!content || typeof content !== "string") continue;
    if (isManifest(file)) continue; // dependency manifests are not import sites
    IMPORT_RE.lastIndex = 0;
    let m: RegExpExecArray | null;
    let guard = 0;
    while ((m = IMPORT_RE.exec(content)) !== null && guard++ < 200) {
      const spec = m[1] ?? m[2] ?? m[3];
      if (!spec) continue;
      const fromGroup = fileToGroup.get(file);
      if (!fromGroup) continue;
      if (spec.startsWith(".") || spec.startsWith("@/") || spec.startsWith("~/")) {
        const target = spec.startsWith(".")
          ? resolveRelative(file, spec, knownFiles)
          : resolveAlias(spec, knownFiles);
        if (target) {
          const toGroup = fileToGroup.get(target);
          if (toGroup) addEdge(fromGroup, toGroup);
        }
      } else if (!spec.startsWith("@types") && !NODE_BUILTINS.has(spec.split("/")[0])) {
        const pkg = spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0];
        externalCounts.set(pkg, (externalCounts.get(pkg) ?? 0) + 1);
      }
    }
  }

  const topExternals = [...externalCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_EXTERNAL_NODES)
    .map(([pkg]) => pkg);

  // Nodes
  const groupTypes = new Map<string, ArchNodeType>();
  for (const [g, files] of groups) groupTypes.set(g, classifyGroup(g, files));

  interface PendingNode {
    id: string;
    label: string;
    type: ArchNodeType;
    files: string[];
  }
  const pending: PendingNode[] = [...groups.entries()].map(([g, files]) => ({
    id: `c-${slug(g)}`,
    label: g,
    type: groupTypes.get(g)!,
    files: [...files].sort(),
  }));
  for (const pkg of topExternals) {
    pending.push({ id: `ext-${slug(pkg)}`, label: pkg, type: "external", files: [] });
  }

  // External edges (group -> external package)
  for (const [file, content] of Object.entries(contents)) {
    const fromGroup = fileToGroup.get(file);
    if (!fromGroup || !content || typeof content !== "string") continue;
    if (isManifest(file)) continue;
    for (const pkg of topExternals) {
      const esc = pkg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (new RegExp(`["']${esc}(?:\\/[^"']*)?["']`).test(content)) {
        addEdge(fromGroup, `ext-${slug(pkg)}`);
      }
    }
  }

  // Edge keys use group names — translate to node ids for the frontend,
  // which matches edges by node.id.
  const groupId = (g: string) => (g.startsWith("ext-") ? g : `c-${slug(g)}`);
  const edges: ArchEdge[] = [...edgeCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_EDGES)
    .map(([key]) => {
      const [from, to] = key.split("→");
      return { from: groupId(from), to: groupId(to) };
    });

  // Deterministic layered layout: frontend top … data/external bottom
  const LAYER_Y: Record<ArchNodeType, number> = {
    frontend: 80,
    gateway: 170,
    service: 260,
    database: 350,
    cache: 350,
    external: 350,
  };
  const layers = new Map<number, PendingNode[]>();
  const order: ArchNodeType[] = ["frontend", "gateway", "service", "database", "cache", "external"];
  for (const t of order) {
    const inLayer = pending
      .filter((n) => n.type === t)
      .sort((a, b) => b.files.length - a.files.length);
    if (inLayer.length > 0) layers.set(LAYER_Y[t], inLayer);
  }
  const nodes: ArchNode[] = [];
  for (const [y, list] of layers) {
    list.forEach((n, i) => {
      const x = list.length === 1 ? 400 : 100 + (i * 600) / (list.length - 1);
      nodes.push({
        id: n.id,
        label: n.label,
        type: n.type,
        x: Math.round(x),
        y,
        files: n.files.slice(0, MAX_FILES_PER_NODE),
        fileCount: n.files.length,
      });
    });
  }

  const langSummary =
    Object.entries(languages)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([l, n]) => `${l} (${n})`)
      .join(", ") || "no source files";

  const description =
    `${paths.length} files across ${groups.size} components · ${edges.length} dependencies detected from real imports. ` +
    `Languages: ${langSummary}.` +
    (frameworks.length > 0 ? ` Frameworks: ${frameworks.join(", ")}.` : "") +
    (apiEndpoints > 0 ? ` API endpoints: ~${apiEndpoints}.` : "") +
    (topExternals.length > 0 ? ` Key dependencies: ${topExternals.join(", ")}.` : "");

  return {
    nodes,
    edges,
    description,
    meta: {
      indexed: true,
      totalFiles: paths.length,
      languages,
      frameworks,
      entryPoints,
      apiEndpoints,
      source: "static",
      generatedAt,
    },
  };
}
