'use client'

import * as React from 'react'
import Link from 'next/link'
import QRCode from 'react-qr-code'
import { motion } from 'framer-motion'
import {
  BellRing,
  CheckCheck,
  ChevronRight,
  DatabaseZap,
  MapPinned,
  RefreshCcw,
  ScanLine,
  ShieldCheck,
  WifiOff,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useGeofencePlayground } from '@/hooks/use-geofence-playground'
import { cn } from '@/lib/utils'

type Stage = 'scan' | 'verify' | 'tasks'
type SyncState = 'local' | 'cloud'
type LogCode = 'SYS' | 'SCAN' | 'GPS' | 'TASK' | 'WARN'

interface FeatureCard {
  title: string
  description: string
  icon: React.ComponentType<{ className?: string }>
}

interface TaskItem {
  id: string
  label: string
}

interface LogEntry {
  id: string
  code: LogCode
  message: string
  timestamp: string
}

const featureCards: FeatureCard[] = [
  {
    title: 'Clear Proof of Work',
    description: 'Each completed area has a digital record tied to place, time, and task list.',
    icon: MapPinned,
  },
  {
    title: 'Better Supervisor Visibility',
    description: 'See cleaning progress across common areas and buildings without chasing updates.',
    icon: WifiOff,
  },
  {
    title: 'More Consistent Service',
    description: 'Standardized checklists help teams deliver the same standard across every shift.',
    icon: BellRing,
  },
]

const taskLibrary: TaskItem[] = [
  { id: 'wipe-equipment', label: 'Wipe equipment' },
  { id: 'clean-mirrors', label: 'Clean mirrors' },
  { id: 'mop-floor', label: 'Mop floor' },
]

const stageLabels: Array<{ id: Stage; label: string }> = [
  { id: 'scan', label: 'Scan QR' },
  { id: 'verify', label: 'Verify GPS' },
  { id: 'tasks', label: 'Complete Tasks' },
]

const panelClassName =
  'rounded-[4px] border-4 border-white/15 bg-[#0a0a0a] text-white shadow-none'

const layoutSpring = {
  type: 'spring',
  stiffness: 420,
  damping: 36,
  mass: 0.7,
} as const

const initialLogs: LogEntry[] = [
  {
    id: 'boot-1',
    code: 'SYS',
    message: 'System Ready: Awaiting QR event.',
    timestamp: 'BOOT',
  },
  {
    id: 'boot-2',
    code: 'SYS',
    message: 'Cloud Mirror: Idle.',
    timestamp: 'BOOT',
  },
]

function formatCoordinate(value: number | null): string {
  if (value === null) return '--.------'
  return value.toFixed(6)
}

function getStageIndex(stage: Stage): number {
  return stageLabels.findIndex((item) => item.id === stage)
}

function getNextPendingTaskId(completedTaskIds: string[]): string {
  return taskLibrary.find((task) => !completedTaskIds.includes(task.id))?.id ?? taskLibrary[0].id
}

function createLogEntry(code: LogCode, message: string): LogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    code,
    message,
    timestamp: new Intl.DateTimeFormat('en-MY', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(new Date()),
  }
}

function getLogCodeClassName(code: LogCode): string {
  if (code === 'WARN') return 'text-[#ff6467]'
  if (code === 'GPS') return 'text-[#00ff41]'
  if (code === 'TASK') return 'text-[#ffffff]'
  if (code === 'SCAN') return 'text-[#9dffb4]'
  return 'text-white/70'
}

export function LandingPage() {
  const geofence = useGeofencePlayground()
  const [stage, setStage] = React.useState<Stage>('scan')
  const [syncState, setSyncState] = React.useState<SyncState>('cloud')
  const [logs, setLogs] = React.useState<LogEntry[]>(initialLogs)
  const [completedTaskIds, setCompletedTaskIds] = React.useState<string[]>([])
  const [activeTaskId, setActiveTaskId] = React.useState<string>(taskLibrary[0].id)
  const syncTimerRef = React.useRef<number | null>(null)

  const completedCount = completedTaskIds.length
  const isChecklistReady = stage === 'tasks' && geofence.isValid
  const latestLogId = logs[logs.length - 1]?.id

  const queueSyncIndicator = React.useCallback(() => {
    setSyncState('local')

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current)
    }

    syncTimerRef.current = window.setTimeout(() => {
      setSyncState('cloud')
    }, 800)
  }, [])

  const appendLog = React.useCallback(
    (code: LogCode, message: string) => {
      queueSyncIndicator()
      setLogs((currentLogs) => [...currentLogs, createLogEntry(code, message)].slice(-8))
    },
    [queueSyncIndicator]
  )

  React.useEffect(() => {
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current)
      }
    }
  }, [])

  const resetSimulation = React.useCallback(() => {
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current)
      syncTimerRef.current = null
    }

    geofence.reset()
    setStage('scan')
    setSyncState('cloud')
    setCompletedTaskIds([])
    setActiveTaskId(taskLibrary[0].id)
    setLogs(initialLogs)
  }, [geofence])

  const handleScan = React.useCallback(async () => {
    if (geofence.status === 'requesting') return

    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current)
      syncTimerRef.current = null
    }

    geofence.reset()
    setStage('verify')
    setCompletedTaskIds([])
    setActiveTaskId(taskLibrary[0].id)
    queueSyncIndicator()
    setLogs([...initialLogs, createLogEntry('SCAN', 'QR Scanned: Gym')])

    const result = await geofence.requestLocation()

    if (!result.ok) {
      setStage('scan')
      appendLog('WARN', `GPS Blocked: ${result.error}`)
      return
    }

    const { snapshot } = result

    if (!snapshot.isValid) {
      appendLog('WARN', `GPS Verified: Invalid. Distance ${snapshot.distanceMeters}m.`)
      return
    }

    setStage('tasks')
    appendLog('GPS', 'GPS Verified: Valid')
  }, [appendLog, geofence, queueSyncIndicator])

  const handleTaskComplete = React.useCallback(
    (taskId: string) => {
      if (!isChecklistReady || completedTaskIds.includes(taskId)) return

      const nextCompletedTaskIds = [...completedTaskIds, taskId]

      setCompletedTaskIds(nextCompletedTaskIds)
      setActiveTaskId(getNextPendingTaskId(nextCompletedTaskIds))
      appendLog('TASK', `Task Completed: ${nextCompletedTaskIds.length}/${taskLibrary.length}`)
    },
    [appendLog, completedTaskIds, isChecklistReady]
  )

  const statusLabel =
    geofence.status === 'requesting'
      ? 'Requesting GPS'
      : geofence.error
        ? 'Awaiting Permission'
        : isChecklistReady
          ? 'Checklist Unlocked'
          : 'Awaiting Scan'

  return (
    <main className="min-h-screen bg-background text-white">
      <header className="sticky top-0 z-50 border-b-4 border-white/15 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="font-mono text-sm uppercase tracking-[0.24em] text-primary">
            CondoClean / AssetLink-Clean
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-white/80 md:flex">
            <a className="transition-colors hover:text-primary" href="#system-specs">
              Why CondoClean
            </a>
            <a className="transition-colors hover:text-primary" href="#playground">
              See the Demo
            </a>
          </nav>

          <Button
            asChild
            className="h-12 rounded-[4px] border-4 border-primary bg-primary px-5 text-sm font-semibold text-black hover:bg-primary"
          >
            <a href="#contact">Contact</a>
          </Button>
        </div>
      </header>

      <section className="border-b-4 border-white/15">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:px-8 lg:py-20">
          <div className="space-y-8">
            <div className="space-y-4">
              <div className="font-mono text-sm uppercase tracking-[0.24em] text-primary">
                Built for JMBs, MCs, managers, and cleaning operators
              </div>
              <h1 className="max-w-4xl text-4xl font-semibold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Know What Was Cleaned. When It Was Done. Who Did It.
              </h1>
              <p className="max-w-2xl text-base leading-7 text-white/72 sm:text-lg">
                CondoClean helps residence bodies, property managers, and cleaning company owners
                track cleaning work with real-time check-ins, location verification, and clear
                task records across shared facilities and residential sites.
              </p>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button
                asChild
                className="h-14 rounded-[4px] border-4 border-primary bg-primary px-6 text-base font-semibold text-black hover:bg-primary"
              >
                <a href="#playground">See the Demo</a>
              </Button>

              <Button
                asChild
                variant="outline"
                className="h-14 rounded-[4px] border-4 border-white bg-transparent px-6 text-base font-semibold text-white hover:bg-white hover:text-black"
              >
                <a href="mailto:condoclean@arwindpianist.com">Request a Walkthrough</a>
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className={cn(panelClassName, 'p-4')}>
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                  Proof of Work
                </div>
                <div className="mt-3 text-3xl font-semibold">Per Task</div>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Staff check in by area and complete task lists with a clear digital record of
                  what was done.
                </p>
              </div>

              <div className={cn(panelClassName, 'p-4')}>
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                  Visibility
                </div>
                <div className="mt-3 text-3xl font-semibold">Live</div>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Managers and supervisors can see cleaning progress without waiting for manual
                  reports or chat updates.
                </p>
              </div>

              <div className={cn(panelClassName, 'p-4')}>
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                  Consistency
                </div>
                <div className="mt-3 text-3xl font-semibold">Every Shift</div>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Standardized checklists reduce missed steps and help maintain the same cleaning
                  standard across every site.
                </p>
              </div>
            </div>
          </div>

          <div className={cn(panelClassName, 'grid gap-4 p-5')}>
            <div className="flex items-center justify-between border-b-4 border-white/10 pb-4">
              <div>
                <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                  Why Teams Choose CondoClean
                </div>
                <p className="mt-2 text-sm text-white/70">
                  Designed for residential properties and cleaning operators who need stronger
                  accountability without making staff workflows harder.
                </p>
              </div>
              <ShieldCheck className="h-8 w-8 text-primary" />
            </div>

            <div className="grid gap-3 text-sm text-white/76">
              <div className="flex items-center justify-between rounded-[4px] border-4 border-white/10 px-4 py-3">
                <span>Built For</span>
                <span className="font-mono text-primary">JMBs / MCs / Managers</span>
              </div>
              <div className="flex items-center justify-between rounded-[4px] border-4 border-white/10 px-4 py-3">
                <span>Best For</span>
                <span className="font-mono text-primary">Shared Areas / Multi-Site Oversight</span>
              </div>
              <div className="flex items-center justify-between rounded-[4px] border-4 border-white/10 px-4 py-3">
                <span>What You Gain</span>
                <span className="font-mono text-primary">Clear Records / Faster Supervision</span>
              </div>
              <div className="flex items-center justify-between rounded-[4px] border-4 border-white/10 px-4 py-3">
                <span>Staff Experience</span>
                <span className="font-mono text-primary">Simple Scan / Verify / Complete</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="system-specs" className="border-b-4 border-white/15">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="font-mono text-sm uppercase tracking-[0.24em] text-primary">
              Why CondoClean
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              A simpler way to manage cleaning accountability.
            </h2>
            <p className="mt-4 text-base leading-7 text-white/72">
              Whether you oversee one residence or multiple teams, CondoClean helps you reduce
              complaints, improve consistency, and see what is happening without extra admin work.
            </p>
          </div>

          <div className="mt-8 grid gap-5 lg:grid-cols-3">
            {featureCards.map((feature) => {
              const Icon = feature.icon

              return (
                <article key={feature.title} className={cn(panelClassName, 'p-6')}>
                  <div className="flex items-center justify-between">
                    <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                      {feature.title}
                    </div>
                    <Icon className="h-6 w-6 text-primary" />
                  </div>
                  <p className="mt-6 text-lg font-semibold text-white">{feature.description}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section id="playground" className="border-b-4 border-white/15">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <div className="font-mono text-sm uppercase tracking-[0.24em] text-primary">
              See the Demo
            </div>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              See CondoClean in action.
            </h2>
            <p className="mt-4 text-base leading-7 text-white/72">
              This live demo shows how a cleaner checks into a location, verifies presence,
              completes assigned tasks, and updates management in real time.
            </p>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
            <section className={cn(panelClassName, 'overflow-hidden p-4 sm:p-5')}>
              <div className="mx-auto max-w-[360px] rounded-[4px] border-4 border-primary bg-black p-3">
                <div className="flex items-center justify-between border-b-4 border-white/10 pb-3">
                  <div>
                    <div className="font-mono text-xs uppercase tracking-[0.22em] text-primary">
                      Staff Device
                    </div>
                    <div className="mt-1 text-sm text-white/72">Cleaner check-in for the gym area</div>
                  </div>

                  <div className="relative grid grid-cols-2 overflow-hidden rounded-[4px] border-4 border-white/10 bg-[#050505] text-[11px] font-semibold uppercase tracking-[0.14em]">
                    {[
                      { id: 'local' as const, label: 'Local Saved' },
                      { id: 'cloud' as const, label: 'Synced to Cloud' },
                    ].map((item) => (
                      <div key={item.id} className="relative px-3 py-2 text-center">
                        {syncState === item.id && (
                          <motion.div
                            layoutId="sync-state-pill"
                            transition={layoutSpring}
                            className="absolute inset-0 bg-primary"
                          />
                        )}
                        <span
                          className={cn(
                            'relative z-10',
                            syncState === item.id ? 'text-black' : 'text-white/68'
                          )}
                        >
                          {item.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 grid gap-3">
                  <div className="grid grid-cols-3 gap-2 rounded-[4px] border-4 border-white/10 p-2">
                    {stageLabels.map((item) => {
                      const isActive = item.id === stage
                      const isUnlocked = getStageIndex(item.id) <= getStageIndex(stage)

                      return (
                        <div key={item.id} className="relative rounded-[4px] px-2 py-3 text-center">
                          {isActive && (
                            <motion.div
                              layoutId="playground-stage-pill"
                              transition={layoutSpring}
                              className="absolute inset-0 rounded-[2px] bg-primary"
                            />
                          )}

                          <div
                            className={cn(
                              'relative z-10 text-[10px] font-semibold uppercase tracking-[0.18em]',
                              isActive
                                ? 'text-black'
                                : isUnlocked
                                  ? 'text-white'
                                  : 'text-white/38'
                            )}
                          >
                            {item.label}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="rounded-[4px] border-4 border-white/10 bg-white p-5">
                    <QRCode size={160} value="condoclean://zone/gym?building=demo-tower-a" />
                    <div className="mt-4 border-t-4 border-black pt-3 font-mono text-sm text-black">
                      GYM-01 / QR VALIDATION
                    </div>
                  </div>

                  <Button
                    onClick={() => void handleScan()}
                    disabled={geofence.status === 'requesting'}
                    className="h-14 rounded-[4px] border-4 border-primary bg-primary text-base font-semibold text-black hover:bg-primary disabled:opacity-60"
                  >
                    <ScanLine className="h-5 w-5" />
                    {geofence.status === 'requesting' ? 'Checking location' : 'Start Demo Check-In'}
                  </Button>

                  <div className="rounded-[4px] border-4 border-white/10 p-4">
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                        Location Check
                      </div>
                      <div className="font-mono text-xs uppercase tracking-[0.18em] text-white/68">
                        {statusLabel}
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3 text-sm text-white/76">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-[4px] border-4 border-white/10 p-3">
                          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                            Latitude
                          </div>
                          <div className="mt-2 font-mono text-base text-white">
                            {formatCoordinate(geofence.userCoords?.latitude ?? null)}
                          </div>
                        </div>
                        <div className="rounded-[4px] border-4 border-white/10 p-3">
                          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                            Longitude
                          </div>
                          <div className="mt-2 font-mono text-base text-white">
                            {formatCoordinate(geofence.userCoords?.longitude ?? null)}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-[4px] border-4 border-white/10 p-3">
                        <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                          Target Building
                        </div>
                        <div className="mt-2 grid gap-1 font-mono text-sm text-white">
                          <div>Lat: {formatCoordinate(geofence.targetCoords?.latitude ?? null)}</div>
                          <div>Lng: {formatCoordinate(geofence.targetCoords?.longitude ?? null)}</div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-[4px] border-4 border-white/10 p-3">
                          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                            Distance
                          </div>
                          <div className="mt-2 font-mono text-xl text-primary">
                            {geofence.distanceMeters ?? '--'}m
                          </div>
                        </div>
                        <div className="rounded-[4px] border-4 border-white/10 p-3">
                          <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                            Fence Radius
                          </div>
                          <div className="mt-2 font-mono text-xl text-white">
                            {geofence.radiusMeters}m
                          </div>
                        </div>
                      </div>

                      {geofence.error && (
                        <div className="rounded-[4px] border-4 border-[#ff6467] bg-[#240708] p-3 text-sm text-[#ff9fa2]">
                          {geofence.error}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-[4px] border-4 border-white/10 p-4">
                    <div className="flex items-center justify-between">
                      <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                        Assigned Tasks
                      </div>
                      <div className="font-mono text-xs uppercase tracking-[0.18em] text-white/68">
                        {completedCount}/{taskLibrary.length} complete
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3">
                      {taskLibrary.map((task) => {
                        const isCompleted = completedTaskIds.includes(task.id)
                        const isActive = activeTaskId === task.id && !isCompleted && isChecklistReady

                        return (
                          <button
                            key={task.id}
                            type="button"
                            onClick={() => handleTaskComplete(task.id)}
                            disabled={!isChecklistReady || isCompleted}
                            className="relative flex min-h-14 items-center justify-between overflow-hidden rounded-[4px] border-4 border-white/10 px-4 py-3 text-left disabled:cursor-not-allowed"
                          >
                            {isActive && (
                              <motion.div
                                layoutId="active-task-frame"
                                transition={layoutSpring}
                                className="absolute inset-0 bg-primary"
                              />
                            )}

                            <span
                              className={cn(
                                'relative z-10 text-base font-medium',
                                isActive
                                  ? 'text-black'
                                  : isCompleted
                                    ? 'text-white'
                                    : isChecklistReady
                                      ? 'text-white/86'
                                      : 'text-white/42'
                              )}
                            >
                              {task.label}
                            </span>

                            <span className="relative z-10">
                              {isCompleted ? (
                                <CheckCheck className="h-5 w-5 text-primary" />
                              ) : (
                                <ChevronRight
                                  className={cn(
                                    'h-5 w-5',
                                    isActive ? 'text-black' : 'text-white/48'
                                  )}
                                />
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <Button
                    onClick={resetSimulation}
                    variant="outline"
                    className="h-14 rounded-[4px] border-4 border-white bg-transparent text-base font-semibold text-white hover:bg-white hover:text-black"
                  >
                    <RefreshCcw className="h-5 w-5" />
                    Reset Simulation
                  </Button>
                </div>
              </div>
            </section>

            <section className={cn(panelClassName, 'p-4 sm:p-5')}>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b-4 border-white/10 pb-4">
                <div>
                  <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                    Manager View
                  </div>
                  <h3 className="mt-2 text-2xl font-semibold text-white">
                    Live updates as work is completed
                  </h3>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  <div className="rounded-[4px] border-4 border-white/10 px-4 py-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                      Sync State
                    </div>
                    <div className="mt-2 font-mono text-sm text-primary">
                      {syncState === 'local' ? 'Local Saved' : 'Synced to Cloud'}
                    </div>
                  </div>
                  <div className="rounded-[4px] border-4 border-white/10 px-4 py-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                      Zone
                    </div>
                    <div className="mt-2 font-mono text-sm text-white">Gym</div>
                  </div>
                  <div className="rounded-[4px] border-4 border-white/10 px-4 py-3">
                    <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-white/58">
                      Progress
                    </div>
                    <div className="mt-2 font-mono text-sm text-white">
                      {completedCount}/{taskLibrary.length}
                    </div>
                  </div>
                </div>
              </div>

              <div
                aria-live="polite"
                className="mt-5 overflow-hidden rounded-[4px] border-4 border-primary bg-black"
              >
                <div className="border-b-4 border-primary/35 px-4 py-3 font-mono text-xs uppercase tracking-[0.22em] text-primary">
                  Live Activity Feed
                </div>

                <div className="grid gap-1 p-2 font-mono text-sm">
                  {logs.map((log) => {
                    const isLatest = log.id === latestLogId

                    return (
                      <div
                        key={log.id}
                        className="relative grid grid-cols-[72px_52px_minmax(0,1fr)] gap-3 overflow-hidden rounded-[4px] px-3 py-3"
                      >
                        {isLatest && (
                          <motion.div
                            layoutId="latest-log-row"
                            transition={layoutSpring}
                            className="absolute inset-0 border-4 border-primary bg-primary/10"
                          />
                        )}

                        <span className="relative z-10 text-white/54">{log.timestamp}</span>
                        <span
                          className={cn(
                            'relative z-10 uppercase tracking-[0.16em]',
                            getLogCodeClassName(log.code)
                          )}
                        >
                          {log.code}
                        </span>
                        <span className="relative z-10 truncate text-white/88">{log.message}</span>
                      </div>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 grid gap-4 lg:grid-cols-2">
                <div className="rounded-[4px] border-4 border-white/10 p-4">
                  <div className="flex items-center gap-3">
                    <DatabaseZap className="h-5 w-5 text-primary" />
                    <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                      Offline-Safe Saving
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-white/72">
                    Each step is saved immediately, then synced after the connection settles. This
                    helps staff keep working in lifts, basements, and parking levels.
                  </p>
                </div>

                <div className="rounded-[4px] border-4 border-white/10 p-4">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <div className="font-mono text-xs uppercase tracking-[0.2em] text-primary">
                      Manager Visibility
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-white/72">
                    Every check-in and completed task appears as a clear progress update so
                    supervisors know what has been done without chasing the team.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </section>

      <section id="contact">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className={cn(panelClassName, 'grid gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_auto]')}>
            <div>
              <div className="font-mono text-sm uppercase tracking-[0.24em] text-primary">
                Contact
              </div>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white">
                Ready to improve cleaning visibility across your properties?
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-white/72">
                If you manage a residence, supervise cleaning teams, or run a cleaning company,
                CondoClean can help you improve accountability, consistency, and reporting.
                Contact:
                <a
                  href="mailto:condoclean@arwindpianist.com"
                  className="ml-2 font-mono text-primary transition-colors hover:text-white"
                >
                  condoclean@arwindpianist.com
                </a>
                .
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
              <Button
                asChild
                className="h-14 rounded-[4px] border-4 border-primary bg-primary px-6 text-base font-semibold text-black hover:bg-primary"
              >
                <a href="#playground">See the Demo</a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-14 rounded-[4px] border-4 border-white bg-transparent px-6 text-base font-semibold text-white hover:bg-white hover:text-black"
              >
                <a href="mailto:condoclean@arwindpianist.com">Email CondoClean</a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-14 rounded-[4px] border-4 border-white bg-transparent px-6 text-base font-semibold text-white hover:bg-white hover:text-black"
              >
                <Link href="/login">Open Protected App</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
