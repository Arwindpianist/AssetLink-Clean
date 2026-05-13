'use client'

import { useCallback, useEffect, useState } from 'react'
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
import { Separator } from '@/components/ui/separator'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DEFAULT_FLOOR_PLAN,
  normalizeFloorPlan,
  parseFloorPlan,
  type FloorPlanV1,
} from '@/lib/floor-plan'

export type AdminBuildingRow = {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  geofenceRadiusMeters: number
  floorPlan?: unknown
  zoneCount: number
  userCount: number
}

export function AdminBuildingsPanel() {
  const [rows, setRows] = useState<AdminBuildingRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AdminBuildingRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminBuildingRow | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [radius, setRadius] = useState('50')
  const [floorPlan, setFloorPlan] = useState<FloorPlanV1>(DEFAULT_FLOOR_PLAN)

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/admin/buildings', { credentials: 'include' })
      const data = (await res.json()) as { buildings?: AdminBuildingRow[]; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Failed to load buildings')
        return
      }
      setRows(data.buildings ?? [])
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setAddress('')
    setLat('')
    setLng('')
    setRadius('50')
    setFloorPlan({ ...DEFAULT_FLOOR_PLAN })
    setDialogOpen(true)
  }

  const openEdit = (b: AdminBuildingRow) => {
    setEditing(b)
    setName(b.name)
    setAddress(b.address)
    setLat(String(b.lat))
    setLng(String(b.lng))
    setRadius(String(b.geofenceRadiusMeters))
    const fp = parseFloorPlan(b.floorPlan)
    setFloorPlan(fp ? normalizeFloorPlan(fp) : { ...DEFAULT_FLOOR_PLAN })
    setDialogOpen(true)
  }

  const save = async () => {
    const latN = Number(lat)
    const lngN = Number(lng)
    const radN = Number(radius)
    if (!name.trim() || Number.isNaN(latN) || Number.isNaN(lngN) || Number.isNaN(radN)) {
      setError('Name and valid coordinates are required')
      return
    }
    const specials = floorPlan.specialFloors
      .map((s) => ({
        code: s.code.trim(),
        label: s.label.trim(),
        sortOrder: Number.isFinite(s.sortOrder) ? s.sortOrder : 0,
      }))
      .filter((s) => s.code.length > 0 && s.label.length > 0)
    const fpPayload = normalizeFloorPlan({ ...floorPlan, specialFloors: specials })
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const res = await fetch(`/api/admin/buildings/${editing.id}`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            address: address.trim(),
            lat: latN,
            lng: lngN,
            geofenceRadiusMeters: radN,
            floorPlan: fpPayload,
          }),
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Update failed')
          setSaving(false)
          return
        }
      } else {
        const res = await fetch('/api/admin/buildings', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: name.trim(),
            address: address.trim(),
            lat: latN,
            lng: lngN,
            geofenceRadiusMeters: radN,
            floorPlan: fpPayload,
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
      await load()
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
      const res = await fetch(`/api/admin/buildings/${deleteTarget.id}`, {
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
      await load()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  const formatPlanSummary = (raw: unknown) => {
    const p = parseFloorPlan(raw)
    if (!p) return '—'
    const n = normalizeFloorPlan(p)
    return `${n.totalFloors} fl · ${n.blockCount} blk`
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground max-w-xl">
          Condos (buildings): set floors, blocks, and numbering for QR filters and zone links. GPS
          center and geofence radius apply to staff scans. Deleting a building removes all zones and
          tasks under it.
        </p>
        <Button type="button" size="sm" onClick={() => openCreate()} className="active:scale-[0.99]">
          <Plus className="w-4 h-4 mr-2" />
          Add building
        </Button>
      </div>

      {error && (
        <p className="text-sm text-destructive font-mono" role="alert">
          {error}
        </p>
      )}

      <div className="border border-border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead className="hidden md:table-cell">Address</TableHead>
              <TableHead className="font-mono text-xs">Lat / Lng</TableHead>
              <TableHead className="font-mono text-xs">Radius m</TableHead>
              <TableHead className="font-mono text-xs">Floors</TableHead>
              <TableHead className="text-right">Zones</TableHead>
              <TableHead className="text-right">Users</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-muted-foreground text-sm">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-muted-foreground text-sm">
                  No buildings yet. Create one to add zones and tasks.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.name}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-xs max-w-[200px] truncate">
                    {b.address || '—'}
                  </TableCell>
                  <TableCell className="font-mono text-xs whitespace-nowrap">
                    {b.lat.toFixed(5)}, {b.lng.toFixed(5)}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{b.geofenceRadiusMeters}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatPlanSummary(b.floorPlan)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{b.zoneCount}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{b.userCount}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(b)}
                      aria-label={`Edit ${b.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      onClick={() => setDeleteTarget(b)}
                      aria-label={`Delete ${b.name}`}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit building' : 'New building'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-2">
              <Label htmlFor="b-name">Name</Label>
              <Input
                id="b-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="b-addr">Address</Label>
              <Input
                id="b-addr"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="b-lat">Latitude</Label>
                <Input
                  id="b-lat"
                  inputMode="decimal"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="b-lng">Longitude</Label>
                <Input
                  id="b-lng"
                  inputMode="decimal"
                  value={lng}
                  onChange={(e) => setLng(e.target.value)}
                  className="font-mono text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="b-rad">Geofence radius (meters)</Label>
              <Input
                id="b-rad"
                inputMode="numeric"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                className="font-mono text-sm"
              />
            </div>

            <Separator className="my-2" />
            <p className="text-xs font-semibold text-foreground">Floors and blocks</p>
            <p className="text-xs text-muted-foreground">
              Total floors drives numeric codes when scheme is &quot;1 to N&quot;. Add basement,
              podium, or roof levels under special floors.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="fp-tf">Total typical floors</Label>
                <Input
                  id="fp-tf"
                  inputMode="numeric"
                  value={floorPlan.totalFloors}
                  onChange={(e) =>
                    setFloorPlan((f) => ({
                      ...f,
                      totalFloors: Math.min(250, Math.max(0, parseInt(e.target.value, 10) || 0)),
                    }))
                  }
                  className="font-mono text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fp-bc">Number of blocks</Label>
                <Input
                  id="fp-bc"
                  inputMode="numeric"
                  value={floorPlan.blockCount}
                  onChange={(e) => {
                    const bc = Math.min(64, Math.max(1, parseInt(e.target.value, 10) || 1))
                    setFloorPlan((f) => {
                      let labels = [...f.blockLabels]
                      while (labels.length < bc) labels.push(`Block ${labels.length + 1}`)
                      labels = labels.slice(0, bc)
                      return normalizeFloorPlan({ ...f, blockCount: bc, blockLabels: labels })
                    })
                  }}
                  className="font-mono text-sm"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Floor numbering</Label>
              <Select
                value={floorPlan.numberingScheme}
                onValueChange={(v) =>
                  setFloorPlan((f) => ({
                    ...f,
                    numberingScheme: v as FloorPlanV1['numberingScheme'],
                  }))
                }
              >
                <SelectTrigger className="font-mono text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STARTS_AT_1">Floors 1 to N (plus specials)</SelectItem>
                  <SelectItem value="NO_AUTO">Special and manual codes only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Block names</Label>
              <div className="space-y-2">
                {floorPlan.blockLabels.map((lbl, i) => (
                  <Input
                    key={i}
                    value={lbl}
                    onChange={(e) =>
                      setFloorPlan((f) => {
                        const next = [...f.blockLabels]
                        next[i] = e.target.value
                        return { ...f, blockLabels: next }
                      })
                    }
                    className="font-mono text-sm"
                    placeholder={`Block ${i + 1}`}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Special floors</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="text-xs h-7"
                  onClick={() =>
                    setFloorPlan((f) => ({
                      ...f,
                      specialFloors: [
                        ...f.specialFloors,
                        { code: '', label: '', sortOrder: f.specialFloors.length },
                      ],
                    }))
                  }
                >
                  Add row
                </Button>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto border border-border rounded-md p-2">
                {floorPlan.specialFloors.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No special rows (optional).</p>
                ) : (
                  floorPlan.specialFloors.map((row, i) => (
                    <div key={i} className="grid grid-cols-12 gap-2 items-end">
                      <div className="col-span-3 space-y-1">
                        <span className="text-[10px] text-muted-foreground">Code</span>
                        <Input
                          value={row.code}
                          onChange={(e) =>
                            setFloorPlan((f) => {
                              const sp = [...f.specialFloors]
                              sp[i] = { ...sp[i], code: e.target.value }
                              return { ...f, specialFloors: sp }
                            })
                          }
                          className="font-mono text-xs h-8"
                          placeholder="B1"
                        />
                      </div>
                      <div className="col-span-5 space-y-1">
                        <span className="text-[10px] text-muted-foreground">Label</span>
                        <Input
                          value={row.label}
                          onChange={(e) =>
                            setFloorPlan((f) => {
                              const sp = [...f.specialFloors]
                              sp[i] = { ...sp[i], label: e.target.value }
                              return { ...f, specialFloors: sp }
                            })
                          }
                          className="font-mono text-xs h-8"
                          placeholder="Basement 1"
                        />
                      </div>
                      <div className="col-span-2 space-y-1">
                        <span className="text-[10px] text-muted-foreground">Sort</span>
                        <Input
                          inputMode="numeric"
                          value={row.sortOrder}
                          onChange={(e) =>
                            setFloorPlan((f) => {
                              const sp = [...f.specialFloors]
                              sp[i] = {
                                ...sp[i],
                                sortOrder: parseInt(e.target.value, 10) || 0,
                              }
                              return { ...f, specialFloors: sp }
                            })
                          }
                          className="font-mono text-xs h-8"
                        />
                      </div>
                      <div className="col-span-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive text-xs h-8"
                          onClick={() =>
                            setFloorPlan((f) => ({
                              ...f,
                              specialFloors: f.specialFloors.filter((_, j) => j !== i),
                            }))
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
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
            <AlertDialogTitle>Delete building</AlertDialogTitle>
            <AlertDialogDescription>
              This removes all zones and tasks for {deleteTarget?.name}. Work logs that reference
              those zones may block deletion: remove or adjust logs first if needed.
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
