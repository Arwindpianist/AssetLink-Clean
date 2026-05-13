/**
 * Path safe to pass to router after login or as login ?from=.
 * Blocks open redirects, /.well-known probes, and simple traversal.
 */
export function safePostLoginPath(raw: string | null | undefined): string {
  if (raw == null) return '/scan'
  const p = raw.trim()
  if (p === '' || p === '/') return '/scan'
  if (!p.startsWith('/') || p.startsWith('//')) return '/scan'
  if (p.startsWith('/.well-known')) return '/scan'
  if (p.includes('//')) return '/scan'
  if (/(?:^|\/)\.\.(?:\/|$)/.test(p)) return '/scan'
  return p
}
