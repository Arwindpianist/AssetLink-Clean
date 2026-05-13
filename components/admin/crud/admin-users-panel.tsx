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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { AdminBuildingRow } from '@/components/admin/crud/admin-buildings-panel'
import type { UserRole } from '@/lib/types'

const NONE = '__none__'

export type AdminUserRow = {
  id: string
  email: string
  name: string
  role: UserRole
  buildingId: string | null
  buildingName: string | null
}

export function AdminUsersPanel() {
  const [selfId, setSelfId] = useState<string | null>(null)
  const [buildings, setBuildings] = useState<AdminBuildingRow[]>([])
  const [rows, setRows] = useState<AdminUserRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<AdminUserRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminUserRow | null>(null)
  const [saving, setSaving] = useState(false)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState<UserRole>('STAFF')
  const [buildingId, setBuildingId] = useState<string>(NONE)
  const [editPassword, setEditPassword] = useState('')

  const loadMe = useCallback(async () => {
    const res = await fetch('/api/auth/me', { credentials: 'include' })
    if (!res.ok) return
    const data = (await res.json()) as { user?: { id: string } }
    if (data.user) setSelfId(data.user.id)
  }, [])

  const loadBuildings = useCallback(async () => {
    const res = await fetch('/api/admin/buildings', { credentials: 'include' })
    const data = (await res.json()) as { buildings?: AdminBuildingRow[] }
    if (res.ok) setBuildings(data.buildings ?? [])
  }, [])

  const loadUsers = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const res = await fetch('/api/admin/users', { credentials: 'include' })
      const data = (await res.json()) as { users?: AdminUserRow[]; error?: string }
      if (!res.ok) {
        setError(data.error ?? 'Failed to load users')
        return
      }
      setRows(data.users ?? [])
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadMe()
    void loadBuildings()
  }, [loadMe, loadBuildings])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const openCreate = () => {
    setEditing(null)
    setEmail('')
    setPassword('')
    setName('')
    setRole('STAFF')
    setBuildingId(buildings[0]?.id ?? NONE)
    setEditPassword('')
    setDialogOpen(true)
  }

  const openEdit = (u: AdminUserRow) => {
    setEditing(u)
    setEmail(u.email)
    setPassword('')
    setName(u.name)
    setRole(u.role)
    setBuildingId(u.buildingId ?? NONE)
    setEditPassword('')
    setDialogOpen(true)
  }

  const save = async () => {
    if (!name.trim()) {
      setError('Name required')
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (editing) {
        const body: Record<string, unknown> = {
          name: name.trim(),
          role,
          buildingId: buildingId === NONE ? null : buildingId,
        }
        if (editPassword.trim().length >= 8) {
          body.password = editPassword.trim()
        }
        const res = await fetch(`/api/admin/users/${editing.id}`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        const data = (await res.json()) as { error?: string }
        if (!res.ok) {
          setError(data.error ?? 'Update failed')
          setSaving(false)
          return
        }
      } else {
        if (!email.trim() || password.length < 8) {
          setError('Valid email and password (8+ characters) required')
          setSaving(false)
          return
        }
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
            name: name.trim(),
            role,
            buildingId: buildingId === NONE ? null : buildingId,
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
      await loadUsers()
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
      const res = await fetch(`/api/admin/users/${deleteTarget.id}`, {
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
      await loadUsers()
    } catch {
      setError('Network error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground max-w-xl">
          Staff and managers sign in with email. Assign a building so scans and sessions stay in
          context. You cannot delete your own account here.
        </p>
        <Button type="button" size="sm" onClick={() => openCreate()} className="active:scale-[0.99]">
          <Plus className="w-4 h-4 mr-2" />
          Add user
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
              <TableHead>Email</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="font-mono text-xs">Role</TableHead>
              <TableHead>Building</TableHead>
              <TableHead className="w-[100px] text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-sm">
                  Loading…
                </TableCell>
              </TableRow>
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground text-sm">
                  No users.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-mono text-xs">{u.email}</TableCell>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell className="font-mono text-xs">{u.role}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {u.buildingName ?? '—'}
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEdit(u)}
                      aria-label={`Edit ${u.email}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive"
                      disabled={u.id === selfId}
                      onClick={() => setDeleteTarget(u)}
                      aria-label={`Delete ${u.email}`}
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
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit user' : 'New user'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {!editing && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="u-email">Email</Label>
                  <Input
                    id="u-email"
                    type="email"
                    autoComplete="off"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="font-mono text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="u-pass">Password</Label>
                  <Input
                    id="u-pass"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">Minimum 8 characters.</p>
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="u-name">Name</Label>
              <Input
                id="u-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="font-mono text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger className="w-full font-mono text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="STAFF">STAFF</SelectItem>
                  <SelectItem value="MANAGER">MANAGER</SelectItem>
                  <SelectItem value="ADMIN">ADMIN</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Building</Label>
              <Select value={buildingId} onValueChange={setBuildingId}>
                <SelectTrigger className="w-full font-mono text-sm">
                  <SelectValue placeholder="Optional" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>None</SelectItem>
                  {buildings.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {editing && (
              <div className="space-y-2">
                <Label htmlFor="u-newpass">New password (optional)</Label>
                <Input
                  id="u-newpass"
                  type="password"
                  autoComplete="new-password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  className="font-mono text-sm"
                  placeholder="Leave blank to keep current"
                />
              </div>
            )}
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
            <AlertDialogTitle>Delete user</AlertDialogTitle>
            <AlertDialogDescription>
              Remove access for {deleteTarget?.email}. Blocked if work logs still reference this user.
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
