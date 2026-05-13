'use client'

import { useEffect } from 'react'

export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV !== 'production') return

    const register = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js', {
          scope: '/',
          updateViaCache: 'none',
        })
        console.info('[PWA] Service worker registered', reg.scope)
      } catch (e) {
        console.warn('[PWA] Service worker registration failed', e)
      }
    }

    void register()
  }, [])

  return null
}
