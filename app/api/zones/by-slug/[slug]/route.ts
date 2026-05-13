import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth/session'

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { slug: rawSlug } = await context.params
  const slug = decodeURIComponent(rawSlug)

  const zone = await prisma.zone.findUnique({
    where: { qrSlug: slug },
    include: {
      building: true,
      tasks: { orderBy: { sortOrder: 'asc' } },
    },
  })

  if (!zone) {
    return NextResponse.json({ error: 'Zone not found' }, { status: 404 })
  }

  return NextResponse.json({
    zone: {
      id: zone.id,
      buildingId: zone.buildingId,
      qrSlug: zone.qrSlug,
      title: zone.title,
      benchmarkMins: zone.benchmarkMins,
      order: zone.sortOrder,
      blockIndex: zone.blockIndex,
      floorCode: zone.floorCode,
      floorSortIndex: zone.floorSortIndex,
      tasks: zone.tasks.map((t) => ({
        id: t.id,
        zoneId: t.zoneId,
        title: t.title,
        order: t.sortOrder,
        floorCode: t.floorCode,
        floorSortIndex: t.floorSortIndex,
      })),
    },
    building: {
      id: zone.building.id,
      name: zone.building.name,
      address: zone.building.address,
      lat: zone.building.lat,
      lng: zone.building.lng,
      geofenceRadiusMeters: zone.building.geofenceRadiusMeters,
      floorPlan: zone.building.floorPlan,
    },
  })
}
