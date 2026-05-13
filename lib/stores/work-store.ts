'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { ActiveSession, GeofenceStatus, WorkLog } from '@/lib/types'
import { enqueueWorkLogBody, dequeueWorkLog } from '@/lib/offline-queue'

interface WorkState {
  staffName: string
  staffUserId: string
  setStaff: (userId: string, name: string) => void

  activeSession: ActiveSession | null
  pendingLogs: WorkLog[]
  completedLogs: WorkLog[]

  startSession: (
    zoneId: string,
    zoneName: string,
    buildingId: string,
    geofenceStatus: GeofenceStatus,
    opts?: { scanLat?: number; scanLng?: number; distanceMeters?: number }
  ) => void

  completeTask: (taskId: string, orderedTaskIds: string[]) => void

  endSession: (user: { id: string; name: string }) => WorkLog | null

  addCompletedLog: (log: WorkLog) => void
  syncPendingLogs: () => Promise<void>
  clearSession: () => void
}

function workLogToApiBody(log: WorkLog): Record<string, unknown> {
  const geofenceStatus =
    log.geofenceStatus === 'PENDING' ? 'ERROR' : log.geofenceStatus

  return {
    zoneId: log.zoneId,
    startTime: new Date(log.startTime).toISOString(),
    endTime: log.endTime
      ? new Date(log.endTime).toISOString()
      : new Date().toISOString(),
    durationMins: log.durationMins ?? 0,
    completedTaskIds: log.completedTasks,
    geofenceStatus,
    scanLat: log.scanLat,
    scanLng: log.scanLng,
    distanceMeters: log.distanceMeters,
  }
}

async function requestBackgroundSync(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  try {
    const reg = await navigator.serviceWorker.ready
    type RegistrationWithSync = ServiceWorkerRegistration & {
      sync?: { register: (tag: string) => Promise<void> }
    }
    const syncManager = (reg as RegistrationWithSync).sync
    if (syncManager && typeof syncManager.register === 'function') {
      await syncManager.register('sync-worklogs')
    }
  } catch {
    // Background Sync not supported or not allowed
  }
}

function mapServerLog(L: {
  id: string
  userId: string
  userName: string
  zoneId: string
  zoneName: string
  buildingId: string
  benchmarkMins?: number
  startTime: string
  endTime: string | null
  durationMins: number | null
  completedTasks: string[]
  geofenceStatus: GeofenceStatus
  auditStatus?: string
  isSynced?: boolean
}): WorkLog {
  return {
    id: L.id,
    userId: L.userId,
    userName: L.userName,
    zoneId: L.zoneId,
    zoneName: L.zoneName,
    buildingId: L.buildingId,
    benchmarkMins: L.benchmarkMins,
    startTime: new Date(L.startTime),
    endTime: L.endTime ? new Date(L.endTime) : undefined,
    durationMins: L.durationMins ?? undefined,
    completedTasks: L.completedTasks,
    geofenceStatus: L.geofenceStatus,
    auditStatus: L.auditStatus,
    isSynced: true,
  }
}

export const useWorkStore = create<WorkState>()(
  persist(
    (set, get) => ({
      staffName: '',
      staffUserId: '',
      setStaff: (userId, name) => set({ staffUserId: userId, staffName: name }),

      activeSession: null,
      pendingLogs: [],
      completedLogs: [],

      startSession: (zoneId, zoneName, buildingId, geofenceStatus, opts) => {
        set({
          activeSession: {
            zoneId,
            zoneName,
            buildingId,
            startTime: new Date(),
            completedTasks: [],
            geofenceStatus,
            scanLat: opts?.scanLat,
            scanLng: opts?.scanLng,
            distanceMeters: opts?.distanceMeters,
          },
        })
      },

      completeTask: (taskId, orderedTaskIds) => {
        const { activeSession } = get()
        if (!activeSession) return

        const completed = [...activeSession.completedTasks]
        const isDone = completed.includes(taskId)

        if (isDone) {
          let lastInOrder: string | undefined
          for (let i = orderedTaskIds.length - 1; i >= 0; i -= 1) {
            const id = orderedTaskIds[i]
            if (id && completed.includes(id)) {
              lastInOrder = id
              break
            }
          }
          if (lastInOrder !== taskId) return
          set({
            activeSession: {
              ...activeSession,
              completedTasks: completed.filter((id) => id !== taskId),
            },
          })
          return
        }

        const nextId = orderedTaskIds.find((id) => !completed.includes(id))
        if (taskId !== nextId) return

        set({
          activeSession: {
            ...activeSession,
            completedTasks: [...completed, taskId],
          },
        })
      },

      endSession: (user) => {
        const { activeSession, pendingLogs } = get()
        if (!activeSession) return null

        const endTime = new Date()
        const durationMins = Math.round(
          (endTime.getTime() - new Date(activeSession.startTime).getTime()) / 60000
        )

        const workLog: WorkLog = {
          id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
          userId: user.id,
          userName: user.name,
          zoneId: activeSession.zoneId,
          zoneName: activeSession.zoneName,
          buildingId: activeSession.buildingId,
          startTime: new Date(activeSession.startTime),
          endTime,
          durationMins,
          completedTasks: activeSession.completedTasks,
          geofenceStatus: activeSession.geofenceStatus,
          isSynced: false,
          scanLat: activeSession.scanLat,
          scanLng: activeSession.scanLng,
          distanceMeters: activeSession.distanceMeters,
        }

        set({
          activeSession: null,
          pendingLogs: [...pendingLogs, workLog],
        })

        return workLog
      },

      addCompletedLog: (log) => {
        const { completedLogs } = get()
        set({
          completedLogs: [log, ...completedLogs],
        })
      },

      syncPendingLogs: async () => {
        const { pendingLogs, completedLogs } = get()
        if (pendingLogs.length === 0) return

        const stillPending: WorkLog[] = []
        const addedToCompleted: WorkLog[] = []

        for (const log of pendingLogs) {
          const body = workLogToApiBody(log)
          const bodyText = JSON.stringify(body)

          try {
            const res = await fetch('/api/work-logs', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: bodyText,
            })

            if (!res.ok) {
              const qid = log.syncQueueId ?? (await enqueueWorkLogBody(bodyText))
              stillPending.push({ ...log, syncQueueId: qid })
              await requestBackgroundSync()
              continue
            }

            if (log.syncQueueId) {
              await dequeueWorkLog(log.syncQueueId)
            }

            const json = (await res.json()) as {
              log?: {
                id: string
                userId: string
                userName: string
                zoneId: string
                zoneName: string
                buildingId: string
                benchmarkMins?: number
                startTime: string
                endTime: string | null
                durationMins: number | null
                completedTasks: string[]
                geofenceStatus: GeofenceStatus
                auditStatus?: string
                isSynced?: boolean
              }
            }

            if (json.log) {
              addedToCompleted.push(mapServerLog(json.log))
            } else {
              addedToCompleted.push({ ...log, isSynced: true })
            }
          } catch {
            const qid = log.syncQueueId ?? (await enqueueWorkLogBody(bodyText))
            stillPending.push({ ...log, syncQueueId: qid })
            await requestBackgroundSync()
          }
        }

        set({
          pendingLogs: stillPending,
          completedLogs: [...addedToCompleted, ...completedLogs],
        })
      },

      clearSession: () => {
        set({ activeSession: null })
      },
    }),
    {
      name: 'assetlink-work-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        activeSession: state.activeSession,
        pendingLogs: state.pendingLogs,
        completedLogs: state.completedLogs,
        staffName: state.staffName,
        staffUserId: state.staffUserId,
      }),
    }
  )
)

export async function flushOutboxFromClient(): Promise<void> {
  const { listQueuedWorkLogs } = await import('@/lib/offline-queue')
  const rows = await listQueuedWorkLogs()
  for (const row of rows) {
    try {
      const res = await fetch('/api/work-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: row.bodyText,
      })
      if (res.ok) {
        await dequeueWorkLog(row.id)
      }
    } catch {
      // still offline
    }
  }
}
