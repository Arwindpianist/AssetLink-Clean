import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { QrCode, Shield, Activity } from 'lucide-react'

export function Hero() {
  return (
    <section className="relative min-h-[90vh] flex items-center justify-center px-4 py-16 overflow-hidden">
      {/* Grid background */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-8 text-sm border border-border bg-surface rounded">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="text-muted-foreground">Built for Malaysian JMB/MC</span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tight text-balance mb-6">
          Real-Time Accountability for{' '}
          <span className="text-primary">Condo Management</span>
        </h1>

        {/* Subheadline */}
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 text-pretty">
          Stop guessing if the corridors were cleaned. QR-verified logs with geofence
          validation give you proof, not promises.
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Button asChild size="lg" className="min-w-[160px] h-12 text-base">
            <Link href="/scan">Start Scanning</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="min-w-[160px] h-12 text-base border-border"
          >
            <Link href="/admin">View Dashboard</Link>
          </Button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto">
          <div className="flex flex-col items-center p-4 border border-border bg-surface rounded">
            <QrCode className="w-6 h-6 text-primary mb-2" />
            <span className="text-2xl font-mono font-bold">12</span>
            <span className="text-sm text-muted-foreground">Zones</span>
          </div>
          <div className="flex flex-col items-center p-4 border border-border bg-surface rounded">
            <Shield className="w-6 h-6 text-primary mb-2" />
            <span className="text-2xl font-mono font-bold">100m</span>
            <span className="text-sm text-muted-foreground">Geofence</span>
          </div>
          <div className="flex flex-col items-center p-4 border border-border bg-surface rounded">
            <Activity className="w-6 h-6 text-primary mb-2" />
            <span className="text-2xl font-mono font-bold">Live</span>
            <span className="text-sm text-muted-foreground">Sync</span>
          </div>
        </div>
      </div>
    </section>
  )
}
