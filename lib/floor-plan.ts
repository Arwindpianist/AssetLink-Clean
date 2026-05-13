import { z } from 'zod'

/** Stored on Building.floorPlan (Postgres Json). */
export const floorNumberingSchemeSchema = z.enum(['STARTS_AT_1', 'NO_AUTO'])

export const specialFloorEntrySchema = z.object({
  code: z.string().min(1).max(24),
  label: z.string().min(1).max(120),
  sortOrder: z.number().int().min(-9999).max(99999),
})

export const floorPlanSchema = z.object({
  totalFloors: z.number().int().min(0).max(250),
  blockCount: z.number().int().min(1).max(64),
  blockLabels: z.array(z.string().min(1).max(80)).max(64),
  numberingScheme: floorNumberingSchemeSchema,
  specialFloors: z.array(specialFloorEntrySchema).max(80),
})

export type FloorPlanV1 = z.infer<typeof floorPlanSchema>

export function parseFloorPlan(raw: unknown): FloorPlanV1 | null {
  const r = floorPlanSchema.safeParse(raw)
  return r.success ? r.data : null
}

export function normalizeFloorPlan(input: FloorPlanV1): FloorPlanV1 {
  const labels = [...input.blockLabels]
  while (labels.length < input.blockCount) {
    labels.push(`Block ${labels.length + 1}`)
  }
  if (labels.length > input.blockCount) {
    labels.length = input.blockCount
  }
  const specials = [...input.specialFloors].sort((a, b) => a.sortOrder - b.sortOrder)
  return {
    ...input,
    blockLabels: labels,
    specialFloors: specials,
  }
}

/**
 * Floor codes for dropdowns and QR filters: specials first (by sortOrder), then numeric 1..N when scheme STARTS_AT_1.
 */
export function listFloorCodes(plan: FloorPlanV1 | null): { code: string; label: string }[] {
  if (!plan) return []
  const p = normalizeFloorPlan(plan)
  const out: { code: string; label: string }[] = []
  const seen = new Set<string>()
  for (const s of p.specialFloors) {
    if (seen.has(s.code)) continue
    seen.add(s.code)
    out.push({ code: s.code, label: s.label })
  }
  if (p.numberingScheme === 'STARTS_AT_1' && p.totalFloors > 0) {
    for (let n = 1; n <= p.totalFloors; n += 1) {
      const code = String(n)
      if (seen.has(code)) continue
      seen.add(code)
      out.push({ code, label: `Floor ${code}` })
    }
  }
  return out
}

export function blockLabelAt(plan: FloorPlanV1 | null, blockIndex: number | null): string | null {
  if (plan == null || blockIndex == null) return null
  const p = normalizeFloorPlan(plan)
  if (blockIndex < 0 || blockIndex >= p.blockLabels.length) return null
  return p.blockLabels[blockIndex] ?? null
}

export const DEFAULT_FLOOR_PLAN: FloorPlanV1 = {
  totalFloors: 0,
  blockCount: 1,
  blockLabels: ['Main'],
  numberingScheme: 'STARTS_AT_1',
  specialFloors: [],
}
