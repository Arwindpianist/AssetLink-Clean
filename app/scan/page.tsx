'use client'

import { useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { QrScanner } from '@/components/scan/qr-scanner'
import { parseScannedPayload } from '@/lib/scan-slug'
import { useWorkStore } from '@/lib/stores/work-store'

export default function ScanLandingPage() {
  const router = useRouter()
  const { activeSession } = useWorkStore()

  const handleScan = useCallback(
    (raw: string) => {
      const p = parseScannedPayload(raw)
      if (p.kind === 'hub') {
        router.push(`/hub/${encodeURIComponent(p.buildingId)}`)
        return
      }
      router.push(`/scan/${encodeURIComponent(p.slug)}`)
    },
    [router]
  )

  if (activeSession) {
    return (
      <main className="min-h-screen p-4 bg-background">
        <div className="max-w-md mx-auto pt-8">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-xl font-semibold">Scanner</h1>
            <Link
              href="/admin"
              className="text-xs font-mono text-primary hover:underline"
            >
              Admin
            </Link>
          </div>
          <div className="p-5 border border-border bg-card rounded-md">
            <div className="flex items-start gap-3 mb-4">
              <QrCode className="w-6 h-6 text-primary shrink-0 mt-0.5" />
              <div>
                <h2 className="font-semibold text-foreground">Active session</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Zone:{' '}
                  <span className="text-foreground font-medium">{activeSession.zoneName}</span>.
                  Finish this session before starting another scan.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <Button asChild className="flex-1 min-h-14 active:scale-[0.99]">
                <Link href={`/tasks/${activeSession.zoneId}`}>Resume session</Link>
              </Button>
              <Button
                variant="outline"
                className="min-h-14 active:scale-[0.99]"
                onClick={() => useWorkStore.getState().clearSession()}
              >
                Abandon
              </Button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen p-4 bg-background">
      <div className="max-w-md mx-auto pt-6">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-xl font-semibold tracking-tight">Scanner</h1>
          <Link href="/admin" className="text-xs font-mono text-primary hover:underline">
            Admin
          </Link>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          Point the camera at a zone QR or a building hub QR. GPS runs after you open a zone: you
          must be within the building geofence radius.
        </p>

        <div className="mb-6">
          <QrScanner onScan={handleScan} isScanning />
        </div>

        <div className="p-4 border border-border bg-card rounded-md">
          <p className="text-sm text-muted-foreground mb-2">
            <span className="font-semibold text-foreground">Manual token:</span> type a zone slug,
            paste a full zone URL, or paste a building hub URL (from QR studio), then press Enter.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="e.g.: RH-GYM"
              className="flex-1 min-h-12 px-3 py-2 bg-background border border-input rounded-md text-sm font-mono"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleScan((e.target as HTMLInputElement).value)
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="min-h-12 px-3 font-mono text-xs active:scale-[0.99]"
              onClick={() => handleScan('RH-GYM')}
            >
              Try: RH-GYM
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}
