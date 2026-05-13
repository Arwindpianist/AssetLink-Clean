'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { AdminBuildingRow } from '@/components/admin/crud/admin-buildings-panel'
import {
  blockLabelAt,
  DEFAULT_FLOOR_PLAN,
  listFloorCodes,
  normalizeFloorPlan,
  parseFloorPlan,
} from '@/lib/floor-plan'

export type AdminZoneRow = {
  id: string
  buildingId: string
  buildingName: string
  qrSlug: string
  title: string
  benchmarkMins: number
  sortOrder: number
  blockIndex: number | null
  floorCode: string | null
  floorSortIndex: number | null
  taskCount: number
}

export function AdminZonesPanel() {
  const [buildings, setBuildings] = useState<AdminBuildingRow[]>([])
  const [buildingFilter, setBuildingFilter] = useState<string>('all')
  const [rows, setRows] = useState<AdminZoneRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AdminZoneRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminZoneRow | null>(null)
  const [saving, setSaving] = useState(false)

  const [formBuildingId, setFormBuildingId] = useState('')
  const [qrSlug, setQrSlug] = useState('')
  const [title, setTitle] = useState('')
  const [benchmarkMins, setBenchmarkMins] = useState('15')
  const [sortOrder, setSortOrder] = useState('0')
  const [blockSelect, setBlockSelect] = useState<string>('__none__')
  const [floorSelect, setFloorSelect] = useState<string>('__none__')
  const [floorSortStr, setFloorSortStr] = useState('')

  const activeBuildingId = editing?.buildingId ?? formBuildingId
  const activeBuilding = buildings.find((b) => b.id === activeBuildingId)
  const activeFloorPlan = useMemo(() => {
    const p = parseFloorPlan(activeBuilding?.floorPlan)
    return p ? normalizeFloorPlan(p) : DEFAULT_FLOOR_PLAN
  }, [activeBuilding?.floorPlan])
  const floorOptions = useMemo(
    () => listFloorCodes(activeFloorPlan),
    [activeFloorPlan]
  )

  const loadBuildings = useCallback(async () => {
    const res = await fetch('/api/admin/buildings', { credentials: 'include' })
    const data = (await res.json()) as { buildings?: AdminBuildingRow[] }
    if (res.ok) setBuildings(data.buildings ?? [])
  }, [])

  const loadZones = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const q =
        buildingFilter === 'all' ? '' : `?buildingId=${encodeURIComponent(buildingFilter)}`
      const res = await fetch(`/api/admin/zones${q}`, { credentials: 'include' })
      const data = (await res.json()) as { zones?: AdminZoneRow[]; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Failed to load zones')
        return
      }
      setRows(data.zones ?? [])
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }, [buildingFilter])

  useEffect(() => {
    void loadBuildings()
  }, [loadBuildings])

  useEffect(() => {
    void loadZones()
  }, [loadZones])

  useEffect(() => {
    if (editing) return
    setBlockSelect('__none__')
    setFloorSelect('__none__')
    setFloorSortStr('')
  }, [formBuildingId, editing])

  const formatBlockCell = (z: AdminZoneRow) => {
    if (z.blockIndex == null) return '—'
    const plan = parseFloorPlan(buildings.find((b) => b.id === z.buildingId)?.floorPlan)
    const label = blockLabelAt(plan ? normalizeFloorPlan(plan) : null, z.blockIndex)
    return label ?? `#${z.blockIndex}`
  }

  const openCreate = () => {
    setEditing(null)
    setFormBuildingId(buildings[0]?.id ?? '')
    setQrSlug('')
    setTitle('')
    setBenchmarkMins('15')
    setSortOrder('0')
    setBlockSelect('__none__')
    setFloorSelect('__none__')
    setFloorSortStr('')
    setDialogOpen(true)
  }

  const openEdit = (z: AdminZoneRow) => {
    setEditing(z)
    setFormBuildingId(z.buildingId)
    setQrSlug(z.qrSlug)
    setTitle(z.title)
    setBenchmarkMins(String(z.benchmarkMins))
    setSortOrder(String(z.sortOrder))
    setBlockSelect(z.blockIndex == null ? '__none__' : String(z.blockIndex))
    setFloorSelect(z.floorCode && z.floorCode.length > 0 ? z.floorCode : '__none__')
    setFloorSortStr(z.floorSortIndex == null ? '' : String(z.floorSortIndex))
    setDialogOpen(true)
  }

  const save = async () => {
    const bm = Number(benchmarkMins)
    const so = Number(sortOrder)
    if (!formBuildingId || !qrSlug.trim() || !title.trim() || Number.isNaN(bm) || Number.isNaN(so)) {
      setError('Fill all required fields with valid numbers')
      return
    }
    const blockIndex = blockSelect === '__none__' ? null : Number.parseInt(blockSelect, 10)
    if (blockSelect !== '__none__' && !Number.isFinite(blockIndex)) {
      setError('Invalid block selection')
      return
    }
    const floorCode = floorSelect === '__none__' ? null : floorSelect
    let floorSortIndex: number | null = null
    if (floorSortStr.trim().length > 0) {
      const si = Number.parseInt(floorSortStr, 10)
      if (Number.isNaN(si)) {
        setError('Floor sort must be a whole number or empty')
        return
      }
      floorSortIndex = si
    }
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const res = await fetch(`/api/admin/zones/${editing.id}`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            qrSlug: qrSlug.trim(),
            title: title.trim(),
            benchmarkMins: bm,
            sortOrder: so,
            blockIndex,
            floorCode,
            floorSortIndex,
          }),
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Update failed')
          setSaving(false)
          return
        }
      } else {
        const res = await fetch('/api/admin/zones', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            buildingId: formBuildingId,
            qrSlug: qrSlug.trim(),
            title: title.trim(),
            benchmarkMins: bm,
            sortOrder: so,
            blockIndex,
            floorCode,
            floorSortIndex,
          }),
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Create failed')
          setSaving(false)
          return
        }
      }
      setDialogOpen(false)
      setEditing(null)
      await loadZones()
      await loadBuildings()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/zones/${deleteTarget.id}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = (await res.json()) as { error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Delete failed')
        setSaving(false)
        return
      }
      setDeleteTarget(null)
      await loadZones()
      await loadBuildings()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <Label>Filter by building</Label>
          <Select value={buildingFilter} onValueChange={setBuildingFilter}>
            <SelectTrigger className="w-[240px] font-mono text-sm">
              <SelectValue placeholder="Building" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All buildings</SelectItem>
              {buildings.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="button" size="sm" onClick={() => openCreate()} className="active:scale-[0.99]">
          <Plus className="w-4 h-4 mr-2" />
          Add zone
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Staff open scans at{' '}
        <code className="text-xs bg-muted px-1 py-0.5 rounded-sm">/scan/&lt;QR_SLUG&gt;</code>. Slugs
        are stored in uppercase.
      </p>

      {error && (
        <p className="text-sm text-destructive font-mono" role="alert">
          {error}
        </p>
      )}

      <div className="border border-border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Building</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="font-mono text-xs">QR slug</TableHead>
              <TableHead className="font-mono text-xs hidden lg:table-cell">Block</TableHead>
              <TableHead className="font-mono text-xs hidden lg:table-cell">Floor</TableHead>
              <TableHead className="text-right">Bench (min)</TableHead>
              <TableHead className="text-right">Order</TableHead>
              <TableHead className="text-right">Tasks</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="text-muted-foreground text-sm">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-muted-foreground text-sm">
                  No zones. Pick a building filter or create a zone.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((z) => (
                <TableRow key={z.id}>
                  <TableCell className="text-sm">{z.buildingName}</TableCell>
                  <TableCell className="font-medium">{z.title}</TableCell>
                  <TableCell className="font-mono text-xs">{z.qrSlug}</TableCell>
                  <TableCell className="font-mono text-xs hidden lg:table-cell text-muted-foreground">
                    {formatBlockCell(z)}
                  </TableCell>
                  <TableCell className="font-mono text-xs hidden lg:table-cell text-muted-foreground">
                    {z.floorCode ?? '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{z.benchmarkMins}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{z.sortOrder}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{z.taskCount}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(z)}
                      aria-label={`Edit ${z.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => setDeleteTarget(z)}
                      aria-label={`Delete ${z.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(o) => {
          setDialogOpen(o)
          if (!o) setEditing(null)
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit zone' : 'New zone'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {!editing && (
              <div className="space-y-2">
                <Label>Building</Label>
                <Select value={formBuildingId} onValueChange={setFormBuildingId}>
                  <SelectTrigger className="w-full font-mono text-sm">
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
            )}
            <div className="space-y-2">
              <Label htmlFor="z-slug">QR slug</Label>
              <Input
                id="z-slug"
                value={qrSlug}
                onChange={(e) => setQrSlug(e.target.value)}
                className="font-mono text-sm"
                placeholder="e.g. RH-LOBBY"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="z-title">Area title</Label>
              <Input
                id="z-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="font-mono text-sm"
                placeholder="Lobby and reception"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="z-bench">Benchmark (minutes)</Label>
                <Input
                  id="z-bench"
                  inputMode="numeric"
                  value={benchmarkMins}
                  onChange={(e) => setBenchmarkMins(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="z-order">Sort order</Label>
                <Input
                  id="z-order"
                  inputMode="numeric"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Optional block and floor tie this zone to the building floor plan (set under Buildings).
              Used for QR studio filters.
            </p>
            <div className="space-y-2">
              <Label>Block</Label>
              <Select value={blockSelect} onValueChange={setBlockSelect}>
                <SelectTrigger className="font-mono text-sm">
                  <SelectValue placeholder="Block" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Not set</SelectItem>
                  {activeFloorPlan.blockLabels.map((lbl, i) => (
                    <SelectItem key={i} value={String(i)}>
                      {lbl}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Floor</Label>
              <Select value={floorSelect} onValueChange={setFloorSelect}>
                <SelectTrigger className="font-mono text-sm">
                  <SelectValue placeholder="Floor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Not set</SelectItem>
                  {floorOptions.map((f) => (
                    <SelectItem key={f.code} value={f.code}>
                      {f.code} · {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="z-fs">Floor sort index (optional)</Label>
              <Input
                id="z-fs"
                inputMode="numeric"
                value={floorSortStr}
                onChange={(e) => setFloorSortStr(e.target.value)}
                className="font-mono text-sm"
                placeholder="Leave blank for default"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={() => void save()} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete zone</AlertDialogTitle>
            <AlertDialogDescription>
              Deletes all tasks in {deleteTarget?.title}. Blocked if work logs still reference this
              zone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => void confirmDelete()}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
