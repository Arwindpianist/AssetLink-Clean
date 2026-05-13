export function TechSpecs() {
  return (
    <section className="py-24 px-4 border-t border-border">
      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-16">
          <p className="text-sm text-primary font-mono mb-2">// TECHNICAL STACK</p>
          <h2 className="text-3xl md:text-4xl font-bold mb-4">Built for Reliability</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Modern web technologies that work even when the internet does not.
          </p>
        </div>

        {/* Tech grid */}
        <div className="grid md:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-surface border border-border rounded flex items-center justify-center">
                <span className="font-mono text-primary text-lg">PWA</span>
              </div>
              <h3 className="font-semibold">Progressive Web App</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Install directly from browser. Works offline. No app store needed. Updates
              automatically.
            </p>
            <div className="font-mono text-xs text-muted-foreground">
              <p>Service Worker + IndexedDB</p>
              <p>Installable on iOS/Android</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-surface border border-border rounded flex items-center justify-center">
                <span className="font-mono text-primary text-lg">SQL</span>
              </div>
              <h3 className="font-semibold">Supabase Backend</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              PostgreSQL database with real-time subscriptions. Row-level security for
              multi-tenant isolation.
            </p>
            <div className="font-mono text-xs text-muted-foreground">
              <p>PostgreSQL + RLS</p>
              <p>Real-time Subscriptions</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-surface border border-border rounded flex items-center justify-center">
                <span className="font-mono text-primary text-lg">V0</span>
              </div>
              <h3 className="font-semibold">Next.js 16</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Latest React framework with App Router. Server components for fast initial
              loads. Edge deployment.
            </p>
            <div className="font-mono text-xs text-muted-foreground">
              <p>React 19 + Server Components</p>
              <p>Vercel Edge Network</p>
            </div>
          </div>
        </div>

        {/* Code snippet decoration */}
        <div className="mt-16 p-6 bg-surface border border-border rounded overflow-x-auto">
          <pre className="font-mono text-sm text-muted-foreground">
            <code>{`// Geofence validation
const { isValid, distance } = validateGeofence(
  userLat, userLng,
  building.lat, building.lng,
  100 // meters
);

if (!isValid) throw new Error(\`Outside geofence: \${distance}m away\`);`}</code>
          </pre>
        </div>
      </div>
    </section>
  )
}
