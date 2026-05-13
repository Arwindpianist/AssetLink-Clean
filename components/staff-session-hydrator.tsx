'use client'

import { useEffect } from 'react'
import { useWorkStore, flushOutboxFromClient } from '@/lib/stores/work-store'

export function StaffSessionHydrator() {
  const setStaff = useWorkStore((s) => s.setStaff)

  useEffect(() => {
    let cancelled = false

    const run = async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' })
        if (!res.ok || cancelled) return
        const data = (await res.json()) as {
          user?: { id: string; name: string }
        }
        if (data.user && !cancelled) {
          setStaff(data.user.id, data.user.name)
        }
      } catch {
        // ignore
      }
    }

    void run()
    void flushOutboxFromClient()

    const onOnline = () => {
      void flushOutboxFromClient()
      void useWorkStore.getState().syncPendingLogs()
    }

    window.addEventListener('online', onOnline)
    return () => {
      cancelled = true
      window.removeEventListener('online', onOnline)
    }
  }, [setStaff])

  return null
}
