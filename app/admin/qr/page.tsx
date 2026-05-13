'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Printer, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { QrTile } from '@/components/admin/qr-tile'
import type { AdminBuildingRow } from '@/components/admin/crud/admin-buildings-panel'
import {
  DEFAULT_FLOOR_PLAN,
  listFloorCodes,
  normalizeFloorPlan,
  parseFloorPlan,
} from '@/lib/floor-plan'

type QrTaskRow = {
  id: string
  title: string
  sortOrder: number
  floorCode: string | null
  floorSortIndex: number | null
}

type ZoneWithTasks = {
  id: string
  qrSlug: string
  title: string
  blockIndex: number | null
  floorCode: string | null
  floorSortIndex: number | null
  tasks?: QrTaskRow[]
}

export default function AdminQrStudioPage() {
  const [origin, setOrigin] = useState('')
  const [buildings, setBuildings] = useState<AdminBuildingRow[]>([])
  const [buildingId, setBuildingId] = useState('')
  const [zones, setZones] = useState<ZoneWithTasks[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [buildingsError, setBuildingsError] = useState<string | null>(null)
  const [filterFloor, setFilterFloor] = useState('all')
  const [filterBlock, setFilterBlock] = useState('all')
  const [zoneSearch, setZoneSearch] = useState('')
  const [taskSearch, setTaskSearch] = useState('')

  useEffect(() => {
    setOrigin(typeof window !== 'undefined' ? window.location.origin : '')
  }, [])

  const loadBuildings = useCallback(async () => {
    setBuildingsError(null)
    try {
      const res = await fetch('/api/admin/buildings', { credentials: 'include' })
      const text = await res.text()
      let data: { buildings?: AdminBuildingRow[]; error?: string } = {}
      if (text.trim()) {
        try {
          data = JSON.parse(text) as { buildings?: AdminBuildingRow[]; error?: string }
        } catch {
          setBuildingsError(`Could not read server response (${res.status}).`)
          return
        }
      }
      if (!res.ok) {
        setBuildingsError(data.error ?? `Failed to load buildings (${res.status})`)
        return
      }
      const list = data.buildings ?? []
      setBuildings(list)
      setBuildingId((prev) => {
        if (prev && list.some((b) => b.id === prev)) return prev
        return list[0]?.id ?? ''
      })
    } catch {
      setBuildingsError('Network error while loading buildings')
    }
  }, [])

  const loadZones = useCallback(async (bid: string) => {
    if (!bid) {
      setZones([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(
        `/api/admin/zones?buildingId=${encodeURIComponent(bid)}&includeTasks=1`,
        { credentials: 'include' }
      )
      const text = await res.text()
      let data: { zones?: ZoneWithTasks[]; error?: string } = {}
      if (text.trim()) {
        try {
          data = JSON.parse(text) as { zones?: ZoneWithTasks[]; error?: string }
        } catch {
          setError(`Could not read server response (${res.status})`)
          setZones([])
          return
        }
      }
      if (!res.ok) {
        setError(data.error ?? 'Failed to load zones')
        setZones([])
        return
      }
      setZones(data.zones ?? [])
    } catch {
      setError('Network error')
      setZones([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadBuildings()
  }, [loadBuildings])

  useEffect(() => {
    void loadZones(buildingId)
  }, [buildingId, loadZones])

  useEffect(() => {
    setFilterFloor('all')
    setFilterBlock('all')
    setZoneSearch('')
    setTaskSearch('')
  }, [buildingId])

  const selectedBuilding = buildings.find((b) => b.id === buildingId)
  const hubUrl = origin && buildingId ? `${origin}/hub/${buildingId}` : ''

  const buildingFloorPlan = useMemo(() => {
    const p = parseFloorPlan(selectedBuilding?.floorPlan)
    return p ? normalizeFloorPlan(p) : DEFAULT_FLOOR_PLAN
  }, [selectedBuilding?.floorPlan])

  const floorFilterOptions = useMemo(
    () => listFloorCodes(buildingFloorPlan),
    [buildingFloorPlan]
  )

  const filteredZones = useMemo(() => {
    const zq = zoneSearch.trim().toLowerCase()
    return zones.filter((z) => {
      if (filterBlock !== 'all' && String(z.blockIndex ?? '') !== filterBlock) return false
      if (filterFloor !== 'all' && (z.floorCode ?? '') !== filterFloor) return false
      if (zq && !z.title.toLowerCase().includes(zq) && !z.qrSlug.toLowerCase().includes(zq)) {
        return false
      }
      return true
    })
  }, [zones, filterBlock, filterFloor, zoneSearch])

  const filteredTaskItems = useMemo(() => {
    const tq = taskSearch.trim().toLowerCase()
    const out: { zone: ZoneWithTasks; task: QrTaskRow }[] = []
    for (const z of zones) {
      if (filterBlock !== 'all' && String(z.blockIndex ?? '') !== filterBlock) continue
      for (const t of z.tasks ?? []) {
        const effFloor = t.floorCode ?? z.floorCode ?? ''
        if (filterFloor !== 'all' && effFloor !== filterFloor) continue
        if (tq) {
          const hitTask = t.title.toLowerCase().includes(tq)
          const hitZone = z.title.toLowerCase().includes(tq) || z.qrSlug.toLowerCase().includes(tq)
          if (!hitTask && !hitZone) continue
        }
        out.push({ zone: z, task: t })
      }
    }
    return out
  }, [zones, filterBlock, filterFloor, taskSearch])

  const printPage = () => {
    window.print()
  }

  return (
    <main className="qr-studio-print-root min-h-screen p-4 pb-12 bg-background print:bg-white">
      <div className="max-w-6xl mx-auto pt-4">
        <div className="print-hidden flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Link
              href="/admin/manage"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Manage data
            </Link>
            <div className="w-px h-6 bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <QrCode className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-bold">QR studio</h1>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => printPage()}>
            <Printer className="w-4 h-4 mr-2" />
            Print sheet
          </Button>
        </div>

        <p className="print-hidden text-sm text-muted-foreground mb-6 max-w-2xl">
          Encode full URLs so phone cameras open the app directly. Use the{' '}
          <strong className="text-foreground">building hub</strong> for lobby posters,{' '}
          <strong className="text-foreground">zone</strong> codes for each area, and{' '}
          <strong className="text-foreground">task</strong> codes for labels (still opens the zone
          flow; ref query is for documentation on site).
        </p>

        <div className="print-hidden flex flex-col gap-6 mb-8">
          <div className="flex flex-wrap items-end gap-4">
            <div className="space-y-2">
              <Label>Building</Label>
              <Select value={buildingId} onValueChange={setBuildingId}>
                <SelectTrigger className="w-[280px] font-mono text-sm">
                  <SelectValue placeholder="Select building" />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {buildingId ? (
              <div className="flex flex-wrap items-end gap-4">
                {buildingFloorPlan.blockCount > 1 ? (
                  <div className="space-y-2">
                    <Label>Block</Label>
                    <Select value={filterBlock} onValueChange={setFilterBlock}>
                      <SelectTrigger className="w-[200px] font-mono text-sm">
                        <SelectValue placeholder="All blocks" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All blocks</SelectItem>
                        {buildingFloorPlan.blockLabels.map((lbl, i) => (
                          <SelectItem key={i} value={String(i)}>
                            {lbl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : null}
                <div className="space-y-2">
                  <Label>Floor</Label>
                  <Select value={filterFloor} onValueChange={setFilterFloor}>
                    <SelectTrigger className="w-[220px] font-mono text-sm">
                      <SelectValue placeholder="All floors" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All floors</SelectItem>
                      {floorFilterOptions.map((f) => (
                        <SelectItem key={f.code} value={f.code}>
                          {f.code} · {f.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 min-w-[180px] flex-1 max-w-xs">
                  <Label htmlFor="qr-zone-q">Zone search</Label>
                  <Input
                    id="qr-zone-q"
                    value={zoneSearch}
                    onChange={(e) => setZoneSearch(e.target.value)}
                    className="font-mono text-sm"
                    placeholder="Title or slug"
                  />
                </div>
                <div className="space-y-2 min-w-[180px] flex-1 max-w-xs">
                  <Label htmlFor="qr-task-q">Task search</Label>
                  <Input
                    id="qr-task-q"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    className="font-mono text-sm"
                    placeholder="Task or zone"
                  />
                </div>
              </div>
            ) : null}
          </div>
          {buildingId && floorFilterOptions.length === 0 ? (
            <p className="text-xs text-muted-foreground max-w-xl">
              No floor codes yet for this building. Add total floors or special floors under Manage
              data, then link zones or tasks to floors.
            </p>
          ) : null}
        </div>

        {buildingsError && (
          <p
            className="text-sm text-destructive font-mono mb-4 whitespace-pre-wrap"
            role="alert"
          >
            {buildingsError}
          </p>
        )}
        {!buildingsError && error && (
          <p className="text-sm text-destructive font-mono mb-4" role="alert">
            {error}
          </p>
        )}

        {buildingsError ? null : !buildingId ? (
          <p className="text-muted-foreground text-sm">Create a building under Manage data first.</p>
        ) : loading ? (
          <p className="text-muted-foreground text-sm font-mono">Loading…</p>
        ) : (
          <Tabs defaultValue="hub" className="w-full gap-6">
            <TabsList className="print-hidden flex flex-wrap h-auto gap-1 p-1 w-full sm:w-auto justify-start">
              <TabsTrigger value="hub" className="font-mono text-xs sm:text-sm">
                Building hub
              </TabsTrigger>
              <TabsTrigger value="zones" className="font-mono text-xs sm:text-sm">
                Zones
              </TabsTrigger>
              <TabsTrigger value="tasks" className="font-mono text-xs sm:text-sm">
                Tasks
              </TabsTrigger>
            </TabsList>

            <TabsContent value="hub" className="mt-0">
              <p className="text-sm text-muted-foreground mb-4 max-w-xl print-hidden">
                One code for the whole condo. After scan, staff pick the zone they are working in.
              </p>
              {hubUrl && selectedBuilding && (
                <QrTile
                  title={selectedBuilding.name}
                  subtitle="Building hub"
                  url={hubUrl}
                  size={200}
                  className="max-w-xs mx-auto sm:mx-0"
                />
              )}
            </TabsContent>

            <TabsContent value="zones" className="mt-0">
              <p className="text-sm text-muted-foreground mb-4 print-hidden">
                Each code jumps straight to GPS check for that zone.
              </p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredZones.map((z) => {
                  const url =
                    origin && z.qrSlug ? `${origin}/scan/${encodeURIComponent(z.qrSlug)}` : ''
                  return (
                    <QrTile
                      key={z.id}
                      title={z.title}
                      subtitle={z.qrSlug}
                      url={url}
                    />
                  )
                })}
              </div>
              {!loading && filteredZones.length === 0 && (
                <p className="text-sm text-muted-foreground print-hidden">No zones match filters.</p>
              )}
            </TabsContent>

            <TabsContent value="tasks" className="mt-0">
              <p className="text-sm text-muted-foreground mb-4 print-hidden">
                Same entry as the zone scan; includes a ref task id for signage. Staff still complete
                the full zone checklist in order.
              </p>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filteredTaskItems.map(({ zone: z, task: t }) => {
                  const url =
                    origin && z.qrSlug
                      ? `${origin}/scan/${encodeURIComponent(z.qrSlug)}?refTask=${encodeURIComponent(t.id)}`
                      : ''
                  return (
                    <QrTile
                      key={t.id}
                      title={t.title}
                      subtitle={`${z.qrSlug} · order ${t.sortOrder}`}
                      url={url}
                    />
                  )
                })}
              </div>
              {!loading && zones.every((z) => !z.tasks?.length) && (
                <p className="text-sm text-muted-foreground">No tasks in zones for this building.</p>
              )}
              {!loading &&
                !zones.every((z) => !z.tasks?.length) &&
                filteredTaskItems.length === 0 && (
                  <p className="text-sm text-muted-foreground print-hidden">
                    No tasks match filters.
                  </p>
                )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </main>
  )
}
