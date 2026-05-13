'use client'

import { useEffect, useRef, useState } from 'react'
import { Html5Qrcode } from 'html5-qrcode'

interface QrScannerProps {
  onScan: (token: string) => void
  isScanning: boolean
}

export function QrScanner({ onScan, isScanning }: QrScannerProps) {
  const scannerRef = useRef<Html5Qrcode | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!isScanning || !containerRef.current) return

    const scannerId = 'qr-scanner-container'

    // Ensure container has the ID
    containerRef.current.id = scannerId

    const scanner = new Html5Qrcode(scannerId)
    scannerRef.current = scanner

    scanner
      .start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1,
        },
        (decodedText) => {
          onScan(decodedText)
        },
        () => {
          // QR code not found, continue scanning
        }
      )
      .catch((err) => {
        setError(err.message || 'Failed to access camera')
      })

    return () => {
      if (scannerRef.current?.isScanning) {
        scannerRef.current.stop().catch(() => {})
      }
    }
  }, [isScanning, onScan])

  if (error) {
    return (
      <div className="w-full aspect-square bg-surface border border-destructive rounded flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-destructive font-semibold mb-2">Camera Error</p>
          <p className="text-sm text-muted-foreground">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      <div
        ref={containerRef}
        className="w-full aspect-square bg-surface border border-border rounded overflow-hidden"
      />
      {/* Scanner overlay */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-64 h-64 border-2 border-primary rounded relative">
            {/* Corner accents */}
            <div className="absolute -top-1 -left-1 w-6 h-6 border-t-2 border-l-2 border-primary" />
            <div className="absolute -top-1 -right-1 w-6 h-6 border-t-2 border-r-2 border-primary" />
            <div className="absolute -bottom-1 -left-1 w-6 h-6 border-b-2 border-l-2 border-primary" />
            <div className="absolute -bottom-1 -right-1 w-6 h-6 border-b-2 border-r-2 border-primary" />
          </div>
        </div>
      </div>
    </div>
  )
}
