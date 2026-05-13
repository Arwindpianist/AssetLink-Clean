import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth/session'
import { isManagerRole } from '@/lib/auth/roles'

export async function GET(
  _request: Request,
  context: { params: Promise<{ buildingId: string }> }
) {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { buildingId } = await context.params

  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: { role: true, buildingId: true },
  })
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!isManagerRole(user.role) && user.buildingId && user.buildingId !== buildingId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const building = await prisma.building.findUnique({
    where: { id: buildingId },
    include: {
      zones: {
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          title: true,
          qrSlug: true,
          benchmarkMins: true,
          sortOrder: true,
        },
      },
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
    },
    zones: building.zones,
  })
}
