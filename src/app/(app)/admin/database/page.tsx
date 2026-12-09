"use client"

import React, { useEffect, useMemo, useState } from "react"
import { Database, Search, RefreshCw, Loader2, ChevronLeft, ChevronRight, Eye } from "lucide-react"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Breadcrumbs } from "@/components/ui/breadcrumbs"
import { EmptyState } from "@/components/ui/empty-state"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { api } from "@/lib/api"

const PAGE_SIZE = 25

function formatCell(value: any): string {
  if (value === null || value === undefined) return "—"
  if (typeof value === "object") {
    const s = JSON.stringify(value)
    return s.length > 80 ? s.slice(0, 80) + "…" : s
  }
  const s = String(value)
  return s.length > 60 ? s.slice(0, 60) + "…" : s
}

export default function DatabaseExplorerPage() {
  const [overview, setOverview] = useState<Array<{ table: string; count: number }>>([])
  const [activeTable, setActiveTable] = useState<string>("repositories")
  const [search, setSearch] = useState("")
  const [debouncedSearch, setDebouncedSearch] = useState("")
  const [page, setPage] = useState(0)
  const [data, setData] = useState<{ total: number; columns: string[]; rows: any[] } | null>(null)
  const [loadingOverview, setLoadingOverview] = useState(true)
  const [loadingRows, setLoadingRows] = useState(false)
  const [selectedRow, setSelectedRow] = useState<any | null>(null)

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(0)
    }, 400)
    return () => clearTimeout(t)
  }, [search])

  const loadOverview = async () => {
    setLoadingOverview(true)
    try {
      const rows = await api.getDbOverview()
      setOverview(rows)
      if (rows.length > 0 && !rows.some((r) => r.table === activeTable)) {
        setActiveTable(rows[0].table)
      }
    } catch {
      toast.error("Failed to load database overview. Is the API server running on :5000?")
    } finally {
      setLoadingOverview(false)
    }
  }

  const loadRows = async () => {
    if (!activeTable) return
    setLoadingRows(true)
    try {
      const res = await api.getDbTable(activeTable, {
        search: debouncedSearch || undefined,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      })
      setData(res)
    } catch {
      toast.error(`Failed to load table ${activeTable}`)
    } finally {
      setLoadingRows(false)
    }
  }

  useEffect(() => {
    loadOverview()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    loadRows()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTable, debouncedSearch, page])

  const totalPages = useMemo(() => {
    if (!data) return 1
    return Math.max(1, Math.ceil(data.total / PAGE_SIZE))
  }, [data])

  const totalRows = overview.reduce((n, t) => n + t.count, 0)

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", href: "/dashboard" }, { label: "Database" }]} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Database Explorer</h1>
            <p className="text-sm text-muted-foreground">
              All your data in this workspace, scoped to your logged-in user • read-only
            </p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={() => { loadOverview(); loadRows() }}>
          <RefreshCw className="h-4 w-4 mr-2" /> Refresh
        </Button>
      </div>

      {/* Overview cards */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">
            Tables {loadingOverview ? "" : <Badge variant="secondary" className="ml-2">{overview.length} tables • {totalRows} rows</Badge>}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingOverview ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading counts…
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {overview.map((t) => (
                <button
                  key={t.table}
                  onClick={() => { setActiveTable(t.table); setPage(0) }}
                  className={`rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    activeTable === t.table
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:bg-muted"
                  }`}
                >
                  <span className="font-mono font-medium">{t.table}</span>
                  <Badge variant={t.count > 0 ? "default" : "secondary"} className="ml-2">{t.count}</Badge>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rows */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-sm font-mono">{activeTable}</CardTitle>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search in ${activeTable}…`}
                className="pl-9"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingRows ? (
            <div className="flex items-center gap-2 py-8 justify-center text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading rows…
            </div>
          ) : !data || data.rows.length === 0 ? (
            <EmptyState
              title="No rows"
              description={debouncedSearch ? `No match for "${debouncedSearch}" in ${activeTable}.` : `You have no data in ${activeTable} yet.`}
            />
          ) : (
            <>
              <ScrollArea className="w-full">
                <div className="min-w-[720px]">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        {data.columns.map((c) => (
                          <th key={c} className="px-2 py-2 font-mono font-medium whitespace-nowrap">{c}</th>
                        ))}
                        <th className="px-2 py-2 w-16">View</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((row, i) => (
                        <tr key={row.id || i} className="border-b last:border-0 hover:bg-muted/50">
                          {data.columns.map((c) => (
                            <td key={c} className="px-2 py-2 max-w-[220px] truncate font-mono" title={JSON.stringify(row[c])}>
                              {formatCell(row[c])}
                            </td>
                          ))}
                          <td className="px-2 py-2">
                            <Button variant="ghost" size="sm" onClick={() => setSelectedRow(row)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </ScrollArea>

              <div className="flex items-center justify-between pt-4 text-sm text-muted-foreground">
                <span>{data.total} row(s){debouncedSearch ? ` matching "${debouncedSearch}"` : ""}</span>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span>Page {page + 1} / {totalPages}</span>
                  <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedRow} onOpenChange={(o) => !o && setSelectedRow(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">{activeTable} • row detail</DialogTitle>
          </DialogHeader>
          <pre className="rounded-lg bg-muted p-4 text-xs overflow-x-auto">
            {selectedRow ? JSON.stringify(selectedRow, null, 2) : ""}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  )
}
