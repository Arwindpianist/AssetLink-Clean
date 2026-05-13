import { PrismaClient, UserRole } from '@prisma/client'
import { hashPassword } from '../lib/auth/password'

const prisma = new PrismaClient()

type SeedTask = { title: string; sortOrder: number }
type SeedZone = {
  qrSlug: string
  title: string
  benchmarkMins: number
  sortOrder: number
  tasks: SeedTask[]
}

const ZONES: SeedZone[] = [
  {
    qrSlug: 'RH-L3-CORRIDOR',
    title: 'Level 3 Corridor',
    benchmarkMins: 10,
    sortOrder: 1,
    tasks: [
      { title: 'Mop floor', sortOrder: 1 },
      { title: 'Wipe handrails', sortOrder: 2 },
      { title: 'Empty trash bins', sortOrder: 3 },
    ],
  },
  {
    qrSlug: 'RH-L5-CORRIDOR',
    title: 'Level 5 Corridor',
    benchmarkMins: 10,
    sortOrder: 2,
    tasks: [
      { title: 'Mop floor', sortOrder: 1 },
      { title: 'Wipe handrails', sortOrder: 2 },
      { title: 'Empty trash bins', sortOrder: 3 },
    ],
  },
  {
    qrSlug: 'RH-L8-CORRIDOR',
    title: 'Level 8 Corridor',
    benchmarkMins: 10,
    sortOrder: 3,
    tasks: [
      { title: 'Mop floor', sortOrder: 1 },
      { title: 'Wipe handrails', sortOrder: 2 },
      { title: 'Empty trash bins', sortOrder: 3 },
    ],
  },
  {
    qrSlug: 'RH-GYM',
    title: 'Gymnasium',
    benchmarkMins: 20,
    sortOrder: 4,
    tasks: [
      { title: 'Sanitize equipment', sortOrder: 1 },
      { title: 'Mop rubber flooring', sortOrder: 2 },
      { title: 'Wipe mirrors', sortOrder: 3 },
      { title: 'Restock towels', sortOrder: 4 },
      { title: 'Empty trash', sortOrder: 5 },
    ],
  },
  {
    qrSlug: 'RH-POOL',
    title: 'Swimming Pool Deck',
    benchmarkMins: 25,
    sortOrder: 5,
    tasks: [
      { title: 'Sweep deck', sortOrder: 1 },
      { title: 'Wipe loungers', sortOrder: 2 },
      { title: 'Clean shower area', sortOrder: 3 },
      { title: 'Check pool chemicals', sortOrder: 4 },
      { title: 'Empty bins', sortOrder: 5 },
    ],
  },
  {
    qrSlug: 'RH-LOBBY',
    title: 'Lobby and Reception',
    benchmarkMins: 15,
    sortOrder: 6,
    tasks: [
      { title: 'Vacuum carpet', sortOrder: 1 },
      { title: 'Dust furniture', sortOrder: 2 },
      { title: 'Clean glass doors', sortOrder: 3 },
      { title: 'Wipe reception counter', sortOrder: 4 },
    ],
  },
  {
    qrSlug: 'RH-PARKING-B1',
    title: 'Parking Level B1',
    benchmarkMins: 30,
    sortOrder: 7,
    tasks: [
      { title: 'Sweep floor', sortOrder: 1 },
      { title: 'Remove oil stains', sortOrder: 2 },
      { title: 'Clean lift lobby', sortOrder: 3 },
      { title: 'Check fire extinguishers', sortOrder: 4 },
    ],
  },
  {
    qrSlug: 'RH-PLAYGROUND',
    title: 'Playground Area',
    benchmarkMins: 15,
    sortOrder: 8,
    tasks: [
      { title: 'Wipe equipment', sortOrder: 1 },
      { title: 'Rake sand pit', sortOrder: 2 },
      { title: 'Clean benches', sortOrder: 3 },
      { title: 'Empty bins', sortOrder: 4 },
    ],
  },
  {
    qrSlug: 'RH-BBQ',
    title: 'BBQ Pavilion',
    benchmarkMins: 12,
    sortOrder: 9,
    tasks: [
      { title: 'Clean grills', sortOrder: 1 },
      { title: 'Wipe tables', sortOrder: 2 },
      { title: 'Sweep floor', sortOrder: 3 },
    ],
  },
  {
    qrSlug: 'RH-OFFICE',
    title: 'Management Office',
    benchmarkMins: 10,
    sortOrder: 10,
    tasks: [
      { title: 'Vacuum floor', sortOrder: 1 },
      { title: 'Dust surfaces', sortOrder: 2 },
      { title: 'Empty bins', sortOrder: 3 },
    ],
  },
  {
    qrSlug: 'RH-GUARD',
    title: 'Guard House',
    benchmarkMins: 8,
    sortOrder: 11,
    tasks: [
      { title: 'Sweep floor', sortOrder: 1 },
      { title: 'Wipe counter', sortOrder: 2 },
      { title: 'Clean windows', sortOrder: 3 },
    ],
  },
  {
    qrSlug: 'RH-ROOFTOP',
    title: 'Rooftop Garden',
    benchmarkMins: 20,
    sortOrder: 12,
    tasks: [
      { title: 'Sweep pathways', sortOrder: 1 },
      { title: 'Wipe furniture', sortOrder: 2 },
      { title: 'Water plants', sortOrder: 3 },
      { title: 'Empty bins', sortOrder: 4 },
    ],
  },
]

async function main() {
  const demoPassword = process.env.SEED_STAFF_PASSWORD ?? 'demo1234'
  const passwordHash = await hashPassword(demoPassword)

  await prisma.workLog.deleteMany()
  await prisma.task.deleteMany()
  await prisma.zone.deleteMany()
  await prisma.user.deleteMany()
  await prisma.building.deleteMany()

  const building = await prisma.building.create({
    data: {
      name: 'Residensi Harmoni',
      address: 'Jalan Ampang, 50450 Kuala Lumpur',
      lat: 3.1577,
      lng: 101.7128,
      geofenceRadiusMeters: 50,
    },
  })

  for (const z of ZONES) {
    await prisma.zone.create({
      data: {
        buildingId: building.id,
        qrSlug: z.qrSlug,
        title: z.title,
        benchmarkMins: z.benchmarkMins,
        sortOrder: z.sortOrder,
        tasks: {
          create: z.tasks.map((t) => ({
            title: t.title,
            sortOrder: t.sortOrder,
          })),
        },
      },
    })
  }

  await prisma.user.createMany({
    data: [
      {
        email: 'staff@condoclean.local',
        passwordHash,
        name: 'Ahmad bin Hassan',
        role: UserRole.STAFF,
        buildingId: building.id,
      },
      {
        email: 'manager@condoclean.local',
        passwordHash,
        name: 'Raj Kumar',
        role: UserRole.MANAGER,
        buildingId: building.id,
      },
    ],
  })

  const extraEmail = process.env.SEED_EXTRA_EMAIL?.trim().toLowerCase()
  const extraPassword = process.env.SEED_EXTRA_PASSWORD
  if (extraEmail && extraPassword && extraPassword.length >= 8) {
    const extraHash = await hashPassword(extraPassword)
    await prisma.user.upsert({
      where: { email: extraEmail },
      create: {
        email: extraEmail,
        passwordHash: extraHash,
        name: process.env.SEED_EXTRA_NAME?.trim() || 'Demo staff',
        role: UserRole.STAFF,
        buildingId: building.id,
      },
      update: {
        passwordHash: extraHash,
        buildingId: building.id,
      },
    })
    console.info('Seed: extra staff user', extraEmail)
  }

  console.info('Seed complete. Staff login: staff@condoclean.local /', demoPassword)
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e)
    prisma.$disconnect()
    process.exit(1)
  })
