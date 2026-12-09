import "dotenv/config";
import { db } from "./src/lib/db";
import { repositories } from "./src/lib/schema";
import { eq } from "drizzle-orm";

const repoId = process.argv[2];
const fileContents: Record<string, string> = {
  "src/app/page.tsx": `import { Header } from "@/components/Header";\nimport { api } from "@/lib/api";\nexport default function Page(){ return <Header/>; }`,
  "src/components/Header.tsx": `import { api } from "@/lib/api";\nexport function Header(){ return null; }`,
  "src/lib/api.ts": `import axios from "axios";\nexport const api = axios.create({});`,
  "server/index.ts": `import express from "express";\nimport { db } from "./db";\nconst app = express();`,
  "server/db.ts": `import { drizzle } from "drizzle-orm/postgres-js";\nexport const db = drizzle();`,
  "server/routes/users.ts": `import { Router } from "express";\nimport { db } from "../db";\nexport const router = Router();`,
  "prisma/schema.prisma": `model User { id String @id }`,
  "package.json": JSON.stringify({ dependencies: { next: "1", react: "1", express: "1", axios: "1", "drizzle-orm": "1" } }),
};
const fileTree = [
  { name: "src", type: "folder" as const, children: [
    { name: "app", type: "folder" as const, children: [{ name: "page.tsx", type: "file" as const }] },
    { name: "components", type: "folder" as const, children: [{ name: "Header.tsx", type: "file" as const }] },
    { name: "lib", type: "folder" as const, children: [{ name: "api.ts", type: "file" as const }] },
  ]},
  { name: "server", type: "folder" as const, children: [
    { name: "index.ts", type: "file" as const },
    { name: "db.ts", type: "file" as const },
    { name: "routes", type: "folder" as const, children: [{ name: "users.ts", type: "file" as const }] },
  ]},
  { name: "prisma", type: "folder" as const, children: [{ name: "schema.prisma", type: "file" as const }] },
  { name: "package.json", type: "file" as const },
];
async function main() {
await db.update(repositories).set({ fileTree, fileContents, status: "indexed", filesCount: 8 } as never).where(eq(repositories.id, repoId));
console.log("seeded", repoId);
}
main().then(() => process.exit(0));
