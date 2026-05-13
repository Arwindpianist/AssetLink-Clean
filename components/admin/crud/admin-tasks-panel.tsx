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
import type { AdminZoneRow } from '@/components/admin/crud/admin-zones-panel'
import {
  DEFAULT_FLOOR_PLAN,
  listFloorCodes,
  normalizeFloorPlan,
  parseFloorPlan,
} from '@/lib/floor-plan'

export type AdminTaskRow = {
  id: string
  zoneId: string
  zoneTitle: string
  buildingId: string
  title: string
  sortOrder: number
  floorCode: string | null
  floorSortIndex: number | null
}

export function AdminTasksPanel() {
  const [buildings, setBuildings] = useState<AdminBuildingRow[]>([])
  const [zones, setZones] = useState<AdminZoneRow[]>([])
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('')
  const [selectedZoneId, setSelectedZoneId] = useState<string>('')
  const [rows, setRows] = useState<AdminTaskRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AdminTaskRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminTaskRow | null>(null)
  const [saving, setSaving] = useState(false)

  const [title, setTitle] = useState('')
  const [sortOrder, setSortOrder] = useState('0')
  const [taskFloorSelect, setTaskFloorSelect] = useState<string>('__none__')
  const [taskFloorSortStr, setTaskFloorSortStr] = useState('')

  const activeBuilding = buildings.find((b) => b.id === selectedBuildingId)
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
    if (res.ok) {
      const list = data.buildings ?? []
      setBuildings(list)
      setSelectedBuildingId((prev) => {
        if (prev && list.some((b) => b.id === prev)) return prev
        return list[0]?.id ?? ''
      })
    }
  }, [])

  const loadZonesForBuilding = useCallback(async (buildingId: string) => {
    if (!buildingId) {
      setZones([])
      setSelectedZoneId('')
      return
    }
    const res = await fetch(`/api/admin/zones?buildingId=${encodeURIComponent(buildingId)}`, {
      credentials: 'include',
    })
    const data = (await res.json()) as { zones?: AdminZoneRow[] }
    if (res.ok) {
      const list = data.zones ?? []
      setZones(list)
      setSelectedZoneId((prev) => {
        if (prev && list.some((z) => z.id === prev)) return prev
        return list[0]?.id ?? ''
      })
    }
  }, [])

  const loadTasks = useCallback(async (zoneId: string) => {
    if (!zoneId) {
      setRows([])
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/admin/tasks?zoneId=${encodeURIComponent(zoneId)}`, {
        credentials: 'include',
      })
      const data = (await res.json()) as { tasks?: AdminTaskRow[]; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Failed to load tasks')
        setRows([])
        return
      }
      setRows(data.tasks ?? [])
    } catch {
      setError('Network error')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadBuildings()
  }, [loadBuildings])

  useEffect(() => {
    void loadZonesForBuilding(selectedBuildingId)
  }, [selectedBuildingId, loadZonesForBuilding])

  useEffect(() => {
    void loadTasks(selectedZoneId)
  }, [selectedZoneId, loadTasks])

  const openCreate = () => {
    if (!selectedZoneId) {
      setError('Select a zone first')
      return
    }
    setEditing(null)
    setTitle('')
    const nextOrder =
      rows.length > 0 ? Math.max(...rows.map((r) => r.sortOrder), -1) + 1 : 0
    setSortOrder(String(nextOrder))
    setTaskFloorSelect('__none__')
    setTaskFloorSortStr('')
    setDialogOpen(true)
  }

  const openEdit = (t: AdminTaskRow) => {
    setEditing(t)
    setTitle(t.title)
    setSortOrder(String(t.sortOrder))
    setTaskFloorSelect(t.floorCode && t.floorCode.length > 0 ? t.floorCode : '__none__')
    setTaskFloorSortStr(t.floorSortIndex == null ? '' : String(t.floorSortIndex))
    setDialogOpen(true)
  }

  const save = async () => {
    if (!title.trim()) {
      setError('Title required')
      return
    }
    const so = Number(sortOrder)
    if (Number.isNaN(so)) {
      setError('Invalid sort order')
      return
    }
    const floorCode = taskFloorSelect === '__none__' ? null : taskFloorSelect
    let floorSortIndex: number | null = null
    if (taskFloorSortStr.trim().length > 0) {
      const si = Number.parseInt(taskFloorSortStr, 10)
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
        const res = await fetch(`/api/admin/tasks/${editing.id}`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: title.trim(),
            sortOrder: so,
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
        const res = await fetch('/api/admin/tasks', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            zoneId: selectedZoneId,
            title: title.trim(),
            sortOrder: so,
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
      await loadTasks(selectedZoneId)
      void loadZonesForBuilding(selectedBuildingId)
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
      const res = await fetch(`/api/admin/tasks/${deleteTarget.id}`, {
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
      await loadTasks(selectedZoneId)
      void loadZonesForBuilding(selectedBuildingId)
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
          <Label>Building</Label>
          <Select value={selectedBuildingId} onValueChange={setSelectedBuildingId}>
            <SelectTrigger className="w-[220px] font-mono text-sm">
              <SelectValue placeholder="Building" />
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
        <div className="space-y-2">
          <Label>Zone</Label>
          <Select value={selectedZoneId} onValueChange={setSelectedZoneId}>
            <SelectTrigger className="w-[260px] font-mono text-sm">
              <SelectValue placeholder="Zone" />
            </SelectTrigger>
            <SelectContent>
              {zones.map((z) => (
                <SelectItem key={z.id} value={z.id}>
                  {z.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="button" size="sm" onClick={() => openCreate()} className="active:scale-[0.99]">
          <Plus className="w-4 h-4 mr-2" />
          Add task
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        Tasks are completed in ascending sort order during a staff session. Optional floor fields
        override the zone floor for filters and signage.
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
              <TableHead>Title</TableHead>
              <TableHead className="hidden sm:table-cell">Zone</TableHead>
              <TableHead className="font-mono text-xs hidden sm:table-cell">Floor</TableHead>
              <TableHead className="text-right">Sort</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!selectedZoneId ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-sm">
                  Select a building and zone to list tasks.
                </TableCell>
              </TableRow>
            ) : loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-sm">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-sm">
                  No tasks in this zone yet.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.title}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground text-sm">
                    {t.zoneTitle}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground text-xs font-mono">
                    {t.floorCode ?? '—'}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{t.sortOrder}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(t)}
                      aria-label={`Edit ${t.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => setDeleteTarget(t)}
                      aria-label={`Delete ${t.title}`}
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
            <DialogTitle>{editing ? 'Edit task' : 'New task'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="t-title">Title</Label>
              <Input
                id="t-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-order">Sort order</Label>
              <Input
                id="t-order"
                inputMode="numeric"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Optional floor override for this task. Leave unset to inherit the zone floor in QR
              filters.
            </p>
            <div className="space-y-2">
              <Label>Floor (optional)</Label>
              <Select value={taskFloorSelect} onValueChange={setTaskFloorSelect}>
                <SelectTrigger className="font-mono text-sm">
                  <SelectValue placeholder="Floor" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Not set (use zone)</SelectItem>
                  {floorOptions.map((f) => (
                    <SelectItem key={f.code} value={f.code}>
                      {f.code} · {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-fs">Floor sort index (optional)</Label>
              <Input
                id="t-fs"
                inputMode="numeric"
                value={taskFloorSortStr}
                onChange={(e) => setTaskFloorSortStr(e.target.value)}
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
            <AlertDialogTitle>Delete task</AlertDialogTitle>
            <AlertDialogDescription>Remove {deleteTarget?.title} from this zone.</AlertDialogDescription>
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
