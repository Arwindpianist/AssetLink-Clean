/**
 * Parse QR or pasted text into a navigation target.
 * Supports full app URLs or raw zone slug tokens.
 * Building hub uses path /hub/[buildingId] so it never collides with zone slugs under /scan/[slug].
 */
export type ScannedPayload =
  | { kind: 'hub'; buildingId: string }
  | { kind: 'zone'; slug: string }

export function parseScannedPayload(raw: string): ScannedPayload {
  const t = raw.trim()
  if (/^\/hub\/[^/]+\/?$/i.test(t)) {
    const m = t.match(/^\/hub\/([^/]+)/i)
    if (m?.[1]) return { kind: 'hub', buildingId: m[1] }
  }
  if (/^hub\/[^/]+\/?$/i.test(t)) {
    const m = t.match(/^hub\/([^/]+)/i)
    if (m?.[1]) return { kind: 'hub', buildingId: m[1] }
  }
  try {
    const u = new URL(t)
    const hub = u.pathname.match(/^\/hub\/([^/]+)\/?$/i)
    if (hub?.[1]) {
      return { kind: 'hub', buildingId: hub[1] }
    }
    const scan = u.pathname.match(/\/scan\/([^/]+)/)
    if (scan?.[1]) {
      return { kind: 'zone', slug: decodeURIComponent(scan[1]) }
    }
  } catch {
    // not a URL
  }
  return { kind: 'zone', slug: t }
}

/**
 * Extract zone slug from scanned QR text: raw token or full app URL with /scan/[slug].
 * Building hub URLs are not valid here; use parseScannedPayload for routing.
 */
export function parseScanSlug(raw: string): string {
  const p = parseScannedPayload(raw)
  return p.kind === 'zone' ? p.slug : ''
}
