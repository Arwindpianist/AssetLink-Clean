'use client'

import { MapPin, Clock, User } from 'lucide-react'
import type { WorkLog } from '@/lib/types'

interface LiveFeedProps {
  logs: WorkLog[]
}

function formatTimeAgo(date: Date): string {
  const now = Date.now()
  const diff = now - new Date(date).getTime()
  const mins = Math.floor(diff / 60000)

  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function LiveFeed({ logs }: LiveFeedProps) {
  if (logs.length === 0) {
    return (
      <div className="p-8 border border-border bg-card rounded-md text-center">
        <p className="text-muted-foreground text-sm">
          No work logs yet: scan a zone to create the first entry.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {logs.map((log) => {
        const benchmark = log.benchmarkMins ?? 0
        const variance =
          benchmark > 0 && log.durationMins
            ? Math.round(((log.durationMins / benchmark - 1) * 100))
            : 0

        return (
          <div
            key={log.id}
            className="p-4 border border-border bg-card rounded-md hover:border-muted-foreground transition-colors"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-semibold truncate">{log.zoneName}</h3>
                  <MapPin
                    className={`w-4 h-4 shrink-0 ${
                      log.geofenceStatus === 'VALID' ? 'text-primary' : 'text-destructive'
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="w-3 h-3 shrink-0" />
                  <span>{log.userName}</span>
                </div>
                {log.auditStatus === 'FLAGGED' && (
                  <p className="text-xs font-mono text-warning mt-1">Audit: FLAGGED</p>
                )}
              </div>

              <div className="text-right shrink-0">
                <div className="flex items-center gap-2 justify-end mb-1">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="font-mono font-semibold">{log.durationMins || 0}m</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {log.endTime ? formatTimeAgo(log.endTime) : 'In progress'}
                </p>
              </div>
            </div>

            {benchmark > 0 && log.durationMins && (
              <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Benchmark: {benchmark}m</span>
                <span
                  className={`text-xs font-mono ${
                    variance < -30
                      ? 'text-warning'
                      : variance > 20
                        ? 'text-destructive'
                        : 'text-primary'
                  }`}
                >
                  {variance > 0 ? '+' : ''}
                  {variance}%
                </span>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
