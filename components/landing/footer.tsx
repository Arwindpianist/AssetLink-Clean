import Link from 'next/link'

export function Footer() {
  return (
    <footer className="py-12 px-4 border-t border-border">
      <div className="max-w-6xl mx-auto">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          {/* Brand */}
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-primary rounded flex items-center justify-center">
                <span className="font-mono text-primary-foreground font-bold text-sm">AL</span>
              </div>
              <span className="font-semibold">AssetLink Clean</span>
            </div>
            <p className="text-sm text-muted-foreground max-w-xs">
              Real-time cleaning accountability for Malaysian condominiums. Built for JMB
              and MC committees.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-semibold mb-4 text-sm">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/scan" className="hover:text-foreground transition-colors">
                  QR Scanner
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-foreground transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <span className="text-muted-foreground/50">API Docs (Coming Soon)</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold mb-4 text-sm">Contact</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>condoclean@arwindpianist.com</li>
              <li>+60 3-XXXX XXXX</li>
              <li>Kuala Lumpur, Malaysia</li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-muted-foreground">
            2024 AssetLink. All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="font-mono text-xs">v1.0.0-beta</span>
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-xs">System Online</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
