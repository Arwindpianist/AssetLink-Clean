'use client'

import { useCallback, useState } from 'react'
import QRCode from 'react-qr-code'
import { Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'

type QrTileProps = {
  title: string
  subtitle?: string
  url: string
  size?: number
  className?: string
}

export function QrTile({ title, subtitle, url, size = 160, className }: QrTileProps) {
  const [copied, setCopied] = useState(false)

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // ignore
    }
  }, [url])

  return (
    <div
      className={`qr-print-tile border border-border bg-card print:bg-white print:border-zinc-300 p-4 rounded-md flex flex-col items-center gap-3 ${className ?? ''}`}
    >
      <div className="text-center w-full min-w-0">
        <p className="text-sm font-semibold leading-tight truncate print:text-zinc-900">{title}</p>
        {subtitle ? (
          <p className="text-xs text-muted-foreground font-mono mt-1 truncate print:text-zinc-600">
            {subtitle}
          </p>
        ) : null}
      </div>
      <div className="bg-white p-2 rounded-sm border border-zinc-200 print:border-zinc-300">
        <QRCode value={url} size={size} level="M" />
      </div>
      <p className="text-[10px] font-mono text-muted-foreground break-all text-center max-w-full leading-snug print:text-zinc-600">
        {url}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="font-mono text-xs print:hidden"
        onClick={() => void copy()}
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 mr-1" />
            Copied
          </>
        ) : (
          <>
            <Copy className="w-3 h-3 mr-1" />
            Copy URL
          </>
        )}
      </Button>
    </div>
  )
}
