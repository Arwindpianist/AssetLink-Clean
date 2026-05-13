/** Emit INSERT statements for Neon seed (matches prisma/seed.ts data). */
const buildingId = 'bld_residensi_harmoni'
const hash =
  '$2a$12$aRZYW.kChSuW2qUOmrI2yewLf0A/7B.xYlZaAqQyZtCAxrJwwD9Zy'
const staffId = 'usr_seed_staff'
const mgrId = 'usr_seed_manager'

const ZONES = [
  {
    id: 'zone_rh_l3_corridor',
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
    id: 'zone_rh_l5_corridor',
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
    id: 'zone_rh_l8_corridor',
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
    id: 'zone_rh_gym',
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
    id: 'zone_rh_pool',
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
    id: 'zone_rh_lobby',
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
    id: 'zone_rh_parking_b1',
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
    id: 'zone_rh_playground',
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
    id: 'zone_rh_bbq',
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
    id: 'zone_rh_office',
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
    id: 'zone_rh_guard',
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
    id: 'zone_rh_rooftop',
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

function esc(s) {
  return s.replace(/'/g, "''")
}

const stmts = []

stmts.push(`INSERT INTO "Building" ("id","name","address","lat","lng","geofenceRadiusMeters","createdAt","updatedAt") VALUES (
  '${buildingId}',
  'Residensi Harmoni',
  'Jalan Ampang, 50450 Kuala Lumpur',
  3.1577,
  101.7128,
  50,
  NOW(),
  NOW()
)`)

let taskCounter = 0
for (const z of ZONES) {
  stmts.push(`INSERT INTO "Zone" ("id","buildingId","qrSlug","title","benchmarkMins","sortOrder","createdAt","updatedAt") VALUES (
    '${z.id}',
    '${buildingId}',
    '${esc(z.qrSlug)}',
    '${esc(z.title)}',
    ${z.benchmarkMins},
    ${z.sortOrder},
    NOW(),
    NOW()
  )`)
  for (const t of z.tasks) {
    taskCounter += 1
    const tid = `task_seed_${taskCounter}`
    stmts.push(`INSERT INTO "Task" ("id","zoneId","title","sortOrder","createdAt") VALUES (
      '${tid}',
      '${z.id}',
      '${esc(t.title)}',
      ${t.sortOrder},
      NOW()
    )`)
  }
}

stmts.push(`INSERT INTO "User" ("id","email","passwordHash","name","role","buildingId","createdAt","updatedAt") VALUES
  ('${staffId}','staff@condoclean.local','${hash}','Ahmad bin Hassan','STAFF','${buildingId}',NOW(),NOW()),
  ('${mgrId}','manager@condoclean.local','${hash}','Raj Kumar','MANAGER','${buildingId}',NOW(),NOW())
`)

console.log(JSON.stringify(stmts, null, 0))
