'use client'

import type { WorkLog } from '@/lib/types'

export interface ZoneListItem {
  id: string
  title: string
}

interface ZoneHeatmapProps {
  logs: WorkLog[]
  zones: ZoneListItem[]
}

function getLastCleanedTime(zoneId: string, logs: WorkLog[]): Date | null {
  const zoneLogs = logs.filter((log) => log.zoneId === zoneId && log.endTime)
  if (zoneLogs.length === 0) return null

  return zoneLogs.reduce((latest, log) => {
    const logTime = new Date(log.endTime!).getTime()
    const latestTime = new Date(latest.endTime!).getTime()
    return logTime > latestTime ? log : latest
  }).endTime as Date
}

function getHeatColor(lastCleaned: Date | null): string {
  if (!lastCleaned) return 'bg-muted border-muted-foreground/20'

  const hoursAgo = (Date.now() - new Date(lastCleaned).getTime()) / (1000 * 60 * 60)

  if (hoursAgo < 2) return 'bg-primary/20 border-primary'
  if (hoursAgo < 6) return 'bg-primary/10 border-primary/50'
  if (hoursAgo < 12) return 'bg-warning/10 border-warning/50'
  return 'bg-destructive/10 border-destructive/50'
}

function formatLastCleaned(lastCleaned: Date | null): string {
  if (!lastCleaned) return 'Never'

  const hoursAgo = (Date.now() - new Date(lastCleaned).getTime()) / (1000 * 60 * 60)

  if (hoursAgo < 1) return `${Math.round(hoursAgo * 60)}m ago`
  if (hoursAgo < 24) return `${Math.round(hoursAgo)}h ago`
  return `${Math.round(hoursAgo / 24)}d ago`
}

export function ZoneHeatmap({ logs, zones }: ZoneHeatmapProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
      {zones.map((zone) => {
        const lastCleaned = getLastCleanedTime(zone.id, logs)
        const heatColor = getHeatColor(lastCleaned)

        return (
          <div
            key={zone.id}
            className={`p-3 border rounded-md transition-all hover:scale-[1.01] ${heatColor}`}
          >
            <h4 className="font-medium text-sm truncate mb-1">{zone.title}</h4>
            <p className="text-xs text-muted-foreground font-mono">
              {formatLastCleaned(lastCleaned)}
            </p>
          </div>
        )
      })}
    </div>
  )
}
