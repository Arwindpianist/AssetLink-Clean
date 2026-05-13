import { NextResponse } from 'next/server'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireManagerApiSession } from '@/lib/auth/require-manager-api'
import { floorPlanSchema, normalizeFloorPlan } from '@/lib/floor-plan'

const patchBody = z.object({
  name: z.string().min(1).max(200).optional(),
  address: z.string().max(500).optional(),
  lat: z.number().finite().optional(),
  lng: z.number().finite().optional(),
  geofenceRadiusMeters: z.coerce.number().int().min(10).max(5000).optional(),
  floorPlan: z.union([floorPlanSchema, z.null()]).optional(),
})

export async function GET(
  _request: Request,
  context: { params: Promise<{ buildingId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { buildingId } = await context.params
  try {
    const building = await prisma.building.findUnique({
      where: { id: buildingId },
      include: {
        zones: { orderBy: { sortOrder: 'asc' }, select: { id: true, title: true, qrSlug: true } },
      },
    })

    if (!building) {
      return NextResponse.json({ error: 'Building not found' }, { status: 404 })
    }

    return NextResponse.json({
      building: {
        id: building.id,
        name: building.name,
        address: building.address,
        lat: building.lat,
        lng: building.lng,
        geofenceRadiusMeters: building.geofenceRadiusMeters,
        floorPlan: building.floorPlan,
        zones: building.zones,
      },
    })
  } catch (e) {
    console.error('[GET /api/admin/buildings/:buildingId]', e)
    const dev = process.env.NODE_ENV === 'development'
    const hint =
      dev && e instanceof Error
        ? `${e.message} If you changed the schema, run prisma db push and prisma generate, then restart dev.`
        : 'Failed to load building'
    return NextResponse.json({ error: hint }, { status: 500 })
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ buildingId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { buildingId } = await context.params

  let json: unknown
  try {
    json = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = patchBody.safeParse(json)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid payload', details: parsed.error.flatten() }, { status: 400 })
  }

  const d = parsed.data
  const data: Record<string, unknown> = {}
  if (d.name !== undefined) data.name = d.name.trim()
  if (d.address !== undefined) data.address = d.address.trim()
  if (d.lat !== undefined) data.lat = d.lat
  if (d.lng !== undefined) data.lng = d.lng
  if (d.geofenceRadiusMeters !== undefined) data.geofenceRadiusMeters = d.geofenceRadiusMeters
  if (d.floorPlan !== undefined) {
    data.floorPlan =
      d.floorPlan === null ? Prisma.JsonNull : (normalizeFloorPlan(d.floorPlan) as unknown as Prisma.InputJsonValue)
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
  }

  try {
    const building = await prisma.building.update({
      where: { id: buildingId },
      data,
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
  } catch {
    return NextResponse.json({ error: 'Building not found' }, { status: 404 })
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ buildingId: string }> }
) {
  const auth = await requireManagerApiSession()
  if (!auth.ok) return auth.response

  const { buildingId } = await context.params

  try {
    await prisma.building.delete({ where: { id: buildingId } })
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
      return NextResponse.json(
        {
          error:
            'Cannot delete: work logs or other records still reference zones in this building. Archive or delete those logs first.',
        },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: 'Building not found' }, { status: 404 })
  }
}
