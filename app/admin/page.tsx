'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, RefreshCw, QrCode, LogOut, Database, Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LiveFeed } from '@/components/admin/live-feed'
import { ZoneHeatmap, type ZoneListItem } from '@/components/admin/zone-heatmap'
import { StatsCards } from '@/components/admin/stats-cards'
import { useWorkStore, flushOutboxFromClient } from '@/lib/stores/work-store'
import type { WorkLog } from '@/lib/types'

type ApiLogRow = {
  id: string
  userId: string
  userName: string
  zoneId: string
  zoneName: string
  buildingId: string
  benchmarkMins: number
  startTime: string
  endTime: string | null
  durationMins: number | null
  completedTasks: string[]
  geofenceStatus: WorkLog['geofenceStatus']
  auditStatus?: string
  isSynced: boolean
}

function mapApiLog(row: ApiLogRow): WorkLog {
  return {
    id: row.id,
    userId: row.userId,
    userName: row.userName,
    zoneId: row.zoneId,
    zoneName: row.zoneName,
    buildingId: row.buildingId,
    benchmarkMins: row.benchmarkMins,
    startTime: new Date(row.startTime),
    endTime: row.endTime ? new Date(row.endTime) : undefined,
    durationMins: row.durationMins ?? undefined,
    completedTasks: row.completedTasks,
    geofenceStatus: row.geofenceStatus,
    auditStatus: row.auditStatus,
    isSynced: row.isSynced,
  }
}

function mergeLogsById(...batches: WorkLog[][]): WorkLog[] {
  const map = new Map<string, WorkLog>()
  for (const batch of batches) {
    for (const log of batch) {
      map.set(log.id, log)
    }
  }
  return [...map.values()].sort((a, b) => {
    const aTime = a.endTime ? new Date(a.endTime).getTime() : 0
    const bTime = b.endTime ? new Date(b.endTime).getTime() : 0
    return bTime - aTime
  })
}

export default function AdminPage() {
  const { pendingLogs, completedLogs } = useWorkStore()
  const [apiLogs, setApiLogs] = useState<WorkLog[]>([])
  const [zones, setZones] = useState<ZoneListItem[]>([])
  const [isRefreshing, setIsRefreshing] = useState(false)

  const loadData = useCallback(async () => {
    const [logsRes, zonesRes] = await Promise.all([
      fetch('/api/work-logs', { credentials: 'include' }),
      fetch('/api/zones', { credentials: 'include' }),
    ])

    if (logsRes.ok) {
      const data = (await logsRes.json()) as { logs: ApiLogRow[] }
      setApiLogs(data.logs.map(mapApiLog))
    }

    if (zonesRes.ok) {
      const z = (await zonesRes.json()) as {
        zones: { id: string; title: string }[]
      }
      setZones(z.zones.map((x) => ({ id: x.id, title: x.title })))
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleRefresh = async () => {
    setIsRefreshing(true)
    await flushOutboxFromClient()
    await useWorkStore.getState().syncPendingLogs()
    await loadData()
    setIsRefreshing(false)
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
    window.location.href = '/login'
  }

  const mergedForStats = mergeLogsById(pendingLogs, completedLogs, apiLogs)

  const feedLogs = mergeLogsById(apiLogs, pendingLogs).slice(0, 10)

  return (
    <main className="min-h-screen p-4 pb-8 bg-background">
      <div className="max-w-6xl mx-auto pt-4">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Scanner
            </Link>
            <div className="w-px h-6 bg-border hidden sm:block" />
            <h1 className="text-xl font-bold">Admin dashboard</h1>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => void handleRefresh()}
              disabled={isRefreshing}
              className="active:scale-[0.99]"
            >
              <RefreshCw
                className={`w-4 h-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`}
              />
              Refresh
            </Button>
            <Button asChild size="sm" variant="outline" className="active:scale-[0.99]">
              <Link href="/admin/qr">
                <QrCode className="w-4 h-4 mr-2" />
                QR studio
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="active:scale-[0.99]">
              <Link href="/admin/manage">
                <Database className="w-4 h-4 mr-2" />
                Manage data
              </Link>
            </Button>
            <Button asChild size="sm" className="active:scale-[0.99]">
              <Link href="/scan">
                <Camera className="w-4 h-4 mr-2" />
                New scan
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

        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4">Today: summary</h2>
          <StatsCards logs={mergedForStats} />
        </section>

        <div className="grid lg:grid-cols-3 gap-8">
          <section className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Live feed</h2>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-primary rounded-sm animate-pulse" />
                <span className="text-xs text-muted-foreground font-mono">
                  {feedLogs.length} shown
                </span>
              </div>
            </div>
            <LiveFeed logs={feedLogs.slice(0, 10)} />
          </section>

          <section>
            <h2 className="text-lg font-semibold mb-4">Zone status</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Color shows time since last clean for each zone.
            </p>
            <ZoneHeatmap logs={mergedForStats} zones={zones} />

            <div className="mt-4 p-3 border border-border bg-card rounded-md">
              <p className="text-xs font-semibold mb-2">Legend</p>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-primary/20 border border-primary rounded-sm" />
                  <span className="text-muted-foreground">Under 2 hours</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-primary/10 border border-primary/50 rounded-sm" />
                  <span className="text-muted-foreground">2 to 6 hours</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-warning/10 border border-warning/50 rounded-sm" />
                  <span className="text-muted-foreground">6 to 12 hours</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-destructive/10 border border-destructive/50 rounded-sm" />
                  <span className="text-muted-foreground">Over 12 hours</span>
                </div>
              </div>
            </div>
          </section>
        </div>

        {pendingLogs.length > 0 && (
          <div className="mt-8 p-4 border border-warning/50 bg-card rounded-md">
            <p className="text-warning font-semibold text-sm">
              {pendingLogs.length} log(s): pending sync to database
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              Offline queue and background sync will POST when the device is online.
            </p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => void handleRefresh()}>
              Retry sync now
            </Button>
          </div>
        )}
      </div>
    </main>
  )
}
