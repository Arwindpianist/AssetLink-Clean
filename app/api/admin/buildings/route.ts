import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'
import { floorPlanSchema, normalizeFloorPlan } from '@/lib/floor-plan'

const createBody = z.object({
  name: z.string().min(1).max(200),
  address: z.string().max(500).optional().default(''),
  lat: z.number().finite(),
  lng: z.number().finite(),
  geofenceRadiusMeters: z.coerce.number().int().min(10).max(5000).optional().default(50),
  floorPlan: floorPlanSchema.optional(),
})

export async function GET() {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  try {
    const buildings = await prisma.building.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { zones: true, users: true } },
      },
    })

    return NextResponse.json({
      buildings: buildings.map((b) => ({
        id: b.id,
        name: b.name,
        address: b.address,
        lat: b.lat,
        lng: b.lng,
        geofenceRadiusMeters: b.geofenceRadiusMeters,
        floorPlan: b.floorPlan,
        zoneCount: b._count.zones,
        userCount: b._count.users,
        updatedAt: b.updatedAt.toISOString(),
      })),
    })
  } catch (e) {
    console.error('[GET /api/admin/buildings]', e)
    const dev = process.env.NODE_ENV === 'development'
    const hint =
      dev && e instanceof Error
        ? `${e.message} If you changed the schema, run prisma db push and prisma generate, then restart dev.`
        : 'Failed to load buildings'
    return NextResponse.json({ error: hint }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = createBody.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 })
  }

  const d = parsed.data
  const fp = d.floorPlan ? normalizeFloorPlan(d.floorPlan) : undefined
  try {
    const building = await prisma.building.create({
      data: {
        name: d.name.trim(),
        address: d.address.trim(),
        lat: d.lat,
        lng: d.lng,
        geofenceRadiusMeters: d.geofenceRadiusMeters,
        ...(fp !== undefined ? { floorPlan: fp as unknown as Prisma.InputJsonValue } : {}),
      },
    })
    return NextResponse.json({
      building: {
        id: building.id,
        name: building.name,
        address: building.address,
        lat: building.lat,
        lng: building.lng,
        geofenceRadiusMeters: building.geofenceRadiusMeters,
        floorPlan: building.floorPlan,
      },
    })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      return NextResponse.json({ error: 'Database error' }, { status: 400 })
    }
    throw e
  }
}
