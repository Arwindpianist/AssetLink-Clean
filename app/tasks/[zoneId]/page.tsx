'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, AlertTriangle, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ActionTile } from '@/components/tasks/action-tile'
import { DurationTimer } from '@/components/tasks/duration-timer'
import { useWorkStore, flushOutboxFromClient } from '@/lib/stores/work-store'
import type { ClientBuilding, ClientZone, Task } from '@/lib/types'

interface PageProps {
  params: Promise<{ zoneId: string }>
}

export default function TasksPage({ params }: PageProps) {
  const { zoneId } = use(params)
  const router = useRouter()
  const {
    activeSession,
    completeTask,
    endSession,
    syncPendingLogs,
    staffUserId,
    staffName,
  } = useWorkStore()

  const [zone, setZone] = useState<ClientZone | null>(null)
  const [buildingName, setBuildingName] = useState('')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [isFinishing, setIsFinishing] = useState(false)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoadError(null)
      try {
        const res = await fetch(`/api/zones/by-id/${encodeURIComponent(zoneId)}`, {
          credentials: 'include',
        })
        if (!res.ok) {
          if (!cancelled) setLoadError('Zone not found or access denied.')
          return
        }
        const data = (await res.json()) as { zone: ClientZone; building: ClientBuilding }
        if (!cancelled) {
          setZone(data.zone)
          setBuildingName(data.building.name)
        }
      } catch {
        if (!cancelled) setLoadError('Network error loading zone.')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [zoneId])

  useEffect(() => {
    if (!zone) return
    if (!activeSession || activeSession.zoneId !== zoneId) {
      router.replace('/scan')
    }
  }, [activeSession, zone, zoneId, router])

  if (loadError || !zone) {
    return (
      <main className="min-h-screen flex items-center justify-center p-4 bg-background">
        <div className="text-center max-w-sm">
          <p className="text-muted-foreground text-sm mb-4">{loadError ?? 'Loading zone…'}</p>
          <Button variant="outline" asChild>
            <Link href="/scan">Back to scanner</Link>
          </Button>
        </div>
      </main>
    )
  }

  if (!activeSession || activeSession.zoneId !== zoneId) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground text-sm font-mono">Redirecting…</p>
      </main>
    )
  }

  const sortedTasks: Task[] = [...zone.tasks].sort((a, b) => a.order - b.order)
  const orderedTaskIds = sortedTasks.map((t) => t.id)
  const completedCount = activeSession.completedTasks.length
  const totalTasks = sortedTasks.length
  const allComplete = completedCount === totalTasks

  const elapsedMins =
    (Date.now() - new Date(activeSession.startTime).getTime()) / 60000
  const isTooFast = elapsedMins < zone.benchmarkMins * 0.5

  const handleFinish = async () => {
    if (!staffUserId || !staffName) {
      setActionError('Profile not loaded: wait a moment after sign in, then retry.')
      return
    }

    if (isTooFast && !showConfirm) {
      setShowConfirm(true)
      return
    }

    setIsFinishing(true)
    endSession({ id: staffUserId, name: staffName })
    await syncPendingLogs()
    await flushOutboxFromClient()
    setIsFinishing(false)
    router.push('/admin')
  }

  const nextTaskId = sortedTasks.find((t) => !activeSession.completedTasks.includes(t.id))?.id

  return (
    <main className="min-h-screen p-4 pb-32 bg-background">
      <div className="max-w-md mx-auto pt-4">
        <div className="flex items-center justify-between mb-6">
          <Link
            href="/scan"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm"
          >
            Scanner
          </Link>
          <div className="flex items-center gap-2">
            <MapPin
              className={`w-4 h-4 ${
                activeSession.geofenceStatus === 'VALID'
                  ? 'text-primary'
                  : 'text-destructive'
              }`}
            />
            <span className="text-xs font-mono text-muted-foreground">
              {activeSession.geofenceStatus}
            </span>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-bold mb-1">{zone.title}</h1>
          <p className="text-muted-foreground text-sm">{buildingName}</p>
          {actionError && (
            <p className="text-sm text-destructive mt-2" role="alert">
              {actionError}
            </p>
          )}
        </div>

        <div className="mb-6">
          <DurationTimer
            startTime={activeSession.startTime}
            benchmarkMins={zone.benchmarkMins}
          />
        </div>

        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-2 bg-muted rounded-sm overflow-hidden">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${(completedCount / totalTasks) * 100}%` }}
            />
          </div>
          <span className="text-sm font-mono text-muted-foreground">
            {completedCount}/{totalTasks}
          </span>
        </div>

        <p className="text-xs font-mono text-primary mb-3">Sequential list: complete in order.</p>

        <div className="space-y-3 mb-8">
          {sortedTasks.map((task) => {
            const isCompleted = activeSession.completedTasks.includes(task.id)
            const isNext = task.id === nextTaskId
            return (
              <ActionTile
                key={task.id}
                task={task}
                isCompleted={isCompleted}
                isHighlighted={isNext && !isCompleted}
                isLocked={!isCompleted && !isNext}
                onToggle={() => completeTask(task.id, orderedTaskIds)}
              />
            )
          })}
        </div>

        {showConfirm && (
          <div className="p-4 border border-warning/50 bg-card rounded-md mb-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-warning">Confirm quality</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Elapsed under {Math.round(zone.benchmarkMins * 0.5)} minutes: confirm all tasks were
                  done properly.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="fixed bottom-0 left-0 right-0 p-4 bg-background border-t border-border">
          <div className="max-w-md mx-auto">
            <Button
              onClick={() => void handleFinish()}
              disabled={!allComplete || isFinishing}
              className="w-full min-h-14 text-lg active:scale-[0.99]"
              variant={showConfirm ? 'destructive' : 'default'}
            >
              {isFinishing ? (
                'Saving…'
              ) : showConfirm ? (
                'Confirm: finish session'
              ) : allComplete ? (
                <>
                  <CheckCircle2 className="w-5 h-5 mr-2" />
                  Finish session
                </>
              ) : (
                `Complete tasks: ${totalTasks - completedCount} remaining`
              )}
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}
