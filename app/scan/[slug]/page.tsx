'use client'

import { Suspense, useCallback, useEffect, useState } from 'react'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { QrCode, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GeofenceStatusDisplay } from '@/components/scan/geofence-status'
import { validateGeofence, getCurrentPosition } from '@/lib/geofence'
import { useWorkStore } from '@/lib/stores/work-store'
import type { ClientBuilding, ClientZone, GeofenceStatus } from '@/lib/types'

type ZonePayload = {
  zone: ClientZone
  building: ClientBuilding
}

function ScanSlugFallback() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background">
      <p className="text-muted-foreground text-sm font-mono">Loading…</p>
    </main>
  )
}

function ScanSlugContent() {
  const params = useParams()
  const searchParams = useSearchParams()
  const slug = typeof params.slug === 'string' ? decodeURIComponent(params.slug) : ''
  const refTaskId = searchParams.get('refTask')
  const router = useRouter()
  const { startSession, activeSession } = useWorkStore()

  const [payload, setPayload] = useState<ZonePayload | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [geofenceStatus, setGeofenceStatus] = useState<GeofenceStatus>('PENDING')
  const [distance, setDistance] = useState<number | undefined>()
  const [scanLat, setScanLat] = useState<number | undefined>()
  const [scanLng, setScanLng] = useState<number | undefined>()

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoadError(null)
      setPayload(null)
      setGeofenceStatus('PENDING')
      setDistance(undefined)
      setScanLat(undefined)
      setScanLng(undefined)
      try {
        const res = await fetch(`/api/zones/by-slug/${encodeURIComponent(slug)}`, {
          credentials: 'include',
        })
        if (!res.ok) {
          if (res.status === 404) {
            setLoadError(`Unknown zone slug: ${slug}`)
          } else {
            setLoadError('Could not load zone: try again or re-scan.')
          }
          return
        }
        const data = (await res.json()) as ZonePayload
        if (!cancelled) setPayload(data)
      } catch {
        if (!cancelled) setLoadError('Network error: check connection then retry.')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [slug])

  const runGps = useCallback(async (building: ClientBuilding) => {
    setGeofenceStatus('PENDING')
    setDistance(undefined)
    setScanLat(undefined)
    setScanLng(undefined)
    try {
      const position = await getCurrentPosition()
      setScanLat(position.coords.latitude)
      setScanLng(position.coords.longitude)
      const result = validateGeofence(
        position.coords.latitude,
        position.coords.longitude,
        building.lat,
        building.lng,
        building.geofenceRadiusMeters
      )
      setDistance(result.distanceMeters)
      setGeofenceStatus(result.isValid ? 'VALID' : 'INVALID')
    } catch {
      setGeofenceStatus('ERROR')
    }
  }, [])

  useEffect(() => {
    if (!payload?.building) return
    void runGps(payload.building)
  }, [payload, runGps])

  const handleStartTasks = () => {
    if (!payload) return
    const { zone } = payload
    startSession(zone.id, zone.title, zone.buildingId, geofenceStatus, {
      scanLat,
      scanLng,
      distanceMeters: distance,
    })
    router.push(`/tasks/${zone.id}`)
  }

  useEffect(() => {
    if (!payload || !activeSession) return
    if (activeSession.zoneId === payload.zone.id) {
      router.replace(`/tasks/${payload.zone.id}`)
    }
  }, [payload, activeSession, router])

  const handleRetryGps = () => {
    if (payload?.building) void runGps(payload.building)
  }

  const refTaskTitle =
    refTaskId && payload
      ? payload.zone.tasks.find((t) => t.id === refTaskId)?.title
      : undefined

  if (activeSession && payload && activeSession.zoneId !== payload.zone.id) {
    return (
      <main className="min-h-screen p-4 bg-background">
        <div className="max-w-md mx-auto pt-8">
          <Link
            href="/scan"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm"
          >
            Back to scanner
          </Link>
          <div className="p-5 border border-border bg-card rounded-md">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-warning shrink-0" />
              <div>
                <h2 className="font-semibold">Another session is active</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Complete or abandon the session for: {activeSession.zoneName}.
                </p>
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <Button asChild className="flex-1 min-h-14">
                <Link href={`/tasks/${activeSession.zoneId}`}>Resume</Link>
              </Button>
              <Button variant="outline" onClick={() => useWorkStore.getState().clearSession()}>
                Abandon
              </Button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (activeSession && payload && activeSession.zoneId === payload.zone.id) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground text-sm font-mono">Opening tasks…</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen p-4 bg-background">
      <div className="max-w-md mx-auto pt-6">
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm"
        >
          Back to scanner
        </Link>

        <h1 className="text-lg font-semibold mb-1">Scan result</h1>
        <p className="text-xs font-mono text-muted-foreground mb-4 break-all">Slug: {slug}</p>

        {loadError && (
          <div className="p-4 border border-destructive/50 bg-card rounded-md mb-4">
            <p className="text-destructive text-sm">{loadError}</p>
            <Button variant="outline" className="mt-3" asChild>
              <Link href="/scan">Return to scanner</Link>
            </Button>
          </div>
        )}

        {payload && !loadError && (
          <div className="space-y-4">
            {refTaskId && (
              <div className="p-3 border border-primary/40 bg-primary/5 rounded-md text-sm">
                <p className="font-mono text-xs text-primary">QR ref task</p>
                <p className="mt-1 text-foreground">
                  {refTaskTitle ?? 'Unknown task id (checklist still follows full zone order).'}
                </p>
              </div>
            )}

            <div className="p-4 border border-border bg-card rounded-md">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 border border-primary bg-primary/10 rounded-md flex items-center justify-center shrink-0">
                  <QrCode className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold truncate">{payload.zone.title}</h2>
                  <p className="text-sm text-muted-foreground truncate">{payload.building.name}</p>
                  <div className="flex gap-4 mt-2 text-xs font-mono text-muted-foreground">
                    <span>Tasks: {payload.zone.tasks.length}</span>
                    <span>Target: ~{payload.zone.benchmarkMins} min</span>
                  </div>
                </div>
              </div>
            </div>

            <GeofenceStatusDisplay
              status={geofenceStatus}
              distance={distance}
              buildingName={payload.building.name}
              radiusMeters={payload.building.geofenceRadiusMeters}
            />

            <div className="flex gap-3">
              <Button
                onClick={handleStartTasks}
                disabled={geofenceStatus === 'PENDING'}
                className="flex-1 min-h-14 text-base active:scale-[0.99]"
              >
                {geofenceStatus === 'INVALID' ? 'Start anyway: flagged review' : 'Start zone tasks'}
              </Button>
              <Button type="button" variant="outline" className="min-h-14" onClick={handleRetryGps}>
                Retry GPS
              </Button>
            </div>

            {geofenceStatus === 'INVALID' && (
              <p className="text-xs text-muted-foreground text-center">
                Outside radius: session will be flagged for audit.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  )
}

export default function ScanSlugPage() {
  return (
    <Suspense fallback={<ScanSlugFallback />}>
      <ScanSlugContent />
    </Suspense>
  )
}
