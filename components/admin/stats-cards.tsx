'use client'

import { Activity, Clock, Users, CheckCircle2 } from 'lucide-react'
import type { WorkLog } from '@/lib/types'

interface StatsCardsProps {
  logs: WorkLog[]
}

export function StatsCards({ logs }: StatsCardsProps) {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const todayLogs = logs.filter(
    (log) => log.endTime && new Date(log.endTime) >= todayStart
  )

  const totalTasksToday = todayLogs.length
  const totalMinutesToday = todayLogs.reduce(
    (sum, log) => sum + (log.durationMins || 0),
    0
  )

  const variances = todayLogs.map((log) => {
    const b = log.benchmarkMins
    if (!b || !log.durationMins) return 0
    return (log.durationMins / b - 1) * 100
  })
  const avgVariance =
    variances.length > 0
      ? Math.round(variances.reduce((a, b) => a + b, 0) / variances.length)
      : 0

  const uniqueStaff = new Set(todayLogs.map((log) => log.userId)).size

  const stats = [
    {
      label: 'Tasks today',
      value: totalTasksToday,
      icon: CheckCircle2,
      color: 'text-primary',
    },
    {
      label: 'Minutes logged',
      value: totalMinutesToday,
      icon: Clock,
      suffix: 'm',
      color: 'text-foreground',
    },
    {
      label: 'Avg variance',
      value: avgVariance,
      icon: Activity,
      prefix: avgVariance > 0 ? '+' : '',
      suffix: '%',
      color:
        avgVariance < -30
          ? 'text-warning'
          : avgVariance > 20
            ? 'text-destructive'
            : 'text-primary',
    },
    {
      label: 'Active staff',
      value: uniqueStaff,
      icon: Users,
      color: 'text-foreground',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {stats.map((stat) => (
        <div key={stat.label} className="p-4 border border-border bg-card rounded-md">
          <div className="flex items-center gap-2 mb-2">
            <stat.icon className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">{stat.label}</span>
          </div>
          <p className={`text-2xl font-mono font-bold ${stat.color}`}>
            {stat.prefix}
            {stat.value}
            {stat.suffix}
          </p>
        </div>
      ))}
    </div>
  )
}
