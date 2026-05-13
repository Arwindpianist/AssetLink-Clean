'use client'

import Link from 'next/link'
import { ArrowLeft, Database, LogOut, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AdminBuildingsPanel } from '@/components/admin/crud/admin-buildings-panel'
import { AdminZonesPanel } from '@/components/admin/crud/admin-zones-panel'
import { AdminTasksPanel } from '@/components/admin/crud/admin-tasks-panel'
import { AdminUsersPanel } from '@/components/admin/crud/admin-users-panel'

export default function AdminManagePage() {
  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    window.location.href = '/login'
  }

  return (
    <main className="min-h-screen p-4 pb-12 bg-background">
      <div className="max-w-6xl mx-auto pt-4">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Link>
            <div className="w-px h-6 bg-border hidden sm:block" />
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-bold">Data management</h1>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="active:scale-[0.99]">
              <Link href="/admin/qr">
                <QrCode className="w-4 h-4 mr-2" />
                QR studio
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              type="button"
              onClick={() => void handleLogout()}
              className="text-muted-foreground"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </Button>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-6 max-w-2xl">
          Full CRUD for condos (buildings), zones (floors and areas), cleaning tasks, and user
          accounts. Changes apply immediately for staff scanners and sessions.
        </p>

        <Tabs defaultValue="buildings" className="w-full gap-6">
          <TabsList className="flex flex-wrap h-auto gap-1 p-1 w-full sm:w-auto justify-start">
            <TabsTrigger value="buildings" className="font-mono text-xs sm:text-sm">
              Buildings
            </TabsTrigger>
            <TabsTrigger value="zones" className="font-mono text-xs sm:text-sm">
              Zones
            </TabsTrigger>
            <TabsTrigger value="tasks" className="font-mono text-xs sm:text-sm">
              Tasks
            </TabsTrigger>
            <TabsTrigger value="users" className="font-mono text-xs sm:text-sm">
              Users
            </TabsTrigger>
          </TabsList>
          <TabsContent value="buildings" className="mt-0">
            <AdminBuildingsPanel />
          </TabsContent>
          <TabsContent value="zones" className="mt-0">
            <AdminZonesPanel />
          </TabsContent>
          <TabsContent value="tasks" className="mt-0">
            <AdminTasksPanel />
          </TabsContent>
          <TabsContent value="users" className="mt-0">
            <AdminUsersPanel />
          </TabsContent>
        </Tabs>
      </div>
    </main>
  )
}
