'use client'

import { use, useEffect, useState } from 'react'
import Link from 'next/link'
import { Building2, ChevronRight, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'

type ZoneRow = {
  id: string
  title: string
  qrSlug: string
  benchmarkMins: number
  sortOrder: number
}

type BuildingPayload = {
  id: string
  name: string
  address: string
  geofenceRadiusMeters: number
}

export default function BuildingHubPage({
  params,
}: {
  params: Promise<{ buildingId: string }>
}) {
  const { buildingId } = use(params)
  const [building, setBuilding] = useState<BuildingPayload | null>(null)
  const [zones, setZones] = useState<ZoneRow[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setError(null)
      try {
        const res = await fetch(`/api/zones/by-building/${encodeURIComponent(buildingId)}`, {
          credentials: 'include',
        })
        const data = (await res.json()) as {
          building?: BuildingPayload
          zones?: ZoneRow[]
          error?: string
        }
        if (!res.ok) {
          if (!cancelled) setError(data.error ?? 'Could not load building')
          return
        }
        if (!cancelled) {
          setBuilding(data.building ?? null)
          setZones(data.zones ?? [])
        }
      } catch {
        if (!cancelled) setError('Network error')
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [buildingId])

  return (
    <main className="min-h-screen p-4 bg-background">
      <div className="max-w-lg mx-auto pt-6">
        <Link
          href="/scan"
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 text-sm"
        >
          Back to scanner
        </Link>

        {error && (
          <div className="p-4 border border-destructive/50 bg-card rounded-md mb-4">
            <p className="text-destructive text-sm">{error}</p>
          </div>
        )}

        {building && !error && (
          <>
            <div className="flex items-start gap-3 mb-6 p-4 border border-border bg-card rounded-md">
              <div className="w-10 h-10 border border-primary bg-primary/10 rounded-md flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-primary" />
              </div>
              <div className="min-w-0">
                <h1 className="text-lg font-semibold leading-tight">{building.name}</h1>
                {building.address ? (
                  <p className="text-sm text-muted-foreground mt-1">{building.address}</p>
                ) : null}
                <p className="text-xs font-mono text-muted-foreground mt-2">
                  Geofence: {building.geofenceRadiusMeters} m
                </p>
              </div>
            </div>

            <h2 className="text-sm font-semibold mb-2 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-primary" />
              Zones in this building
            </h2>
            <p className="text-xs text-muted-foreground mb-4">
              Tap a zone to run GPS check and start that area&apos;s task list. You can also scan a
              zone QR directly from the main scanner.
            </p>

            <ul className="space-y-2">
              {zones.map((z) => (
                <li key={z.id}>
                  <Button
                    variant="outline"
                    className="w-full justify-between min-h-14 font-mono text-sm active:scale-[0.99]"
                    asChild
                  >
                    <Link href={`/scan/${encodeURIComponent(z.qrSlug)}`}>
                      <span className="truncate text-left">
                        <span className="text-foreground font-medium">{z.title}</span>
                        <span className="block text-xs text-muted-foreground mt-0.5">{z.qrSlug}</span>
                      </span>
                      <ChevronRight className="w-4 h-4 shrink-0 text-muted-foreground" />
                    </Link>
                  </Button>
                </li>
              ))}
            </ul>

            {zones.length === 0 && (
              <p className="text-sm text-muted-foreground">No zones configured for this building.</p>
            )}
          </>
        )}
      </div>
    </main>
  )
}
