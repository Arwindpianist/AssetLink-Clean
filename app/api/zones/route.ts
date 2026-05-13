import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth/session'

export async function GET() {
  const session = await getSession()
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const zones = await prisma.zone.findMany({
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      title: true,
      qrSlug: true,
      benchmarkMins: true,
      sortOrder: true,
      buildingId: true,
    },
  })

  return NextResponse.json({
    zones: zones.map((z) => ({
      id: z.id,
      title: z.title,
      qrSlug: z.qrSlug,
      benchmarkMins: z.benchmarkMins,
      order: z.sortOrder,
      buildingId: z.buildingId,
    })),
  })
}
