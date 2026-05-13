// AssetLink Clean type definitions

export type UserRole = 'STAFF' | 'MANAGER' | 'ADMIN'

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  buildingId: string | null
  createdAt: Date
}

export interface ClientBuilding {
  id: string
  name: string
  address: string
  lat: number
  lng: number
  geofenceRadiusMeters: number
  floorPlan?: unknown
}

export interface ClientZone {
  id: string
  buildingId: string
  qrSlug: string
  title: string
  benchmarkMins: number
  order: number
  blockIndex?: number | null
  floorCode?: string | null
  floorSortIndex?: number | null
  tasks: Task[]
}

export interface Task {
  id: string
  zoneId: string
  title: string
  order: number
  floorCode?: string | null
  floorSortIndex?: number | null
}

export type GeofenceStatus = 'VALID' | 'INVALID' | 'PENDING' | 'ERROR'

export interface WorkLog {
  id: string
  userId: string
  userName: string
  zoneId: string
  zoneName: string
  buildingId: string
  benchmarkMins?: number
  startTime: Date
  endTime?: Date
  durationMins?: number
  completedTasks: string[]
  geofenceStatus: GeofenceStatus
  auditStatus?: string
  isSynced: boolean
  syncError?: string
  syncQueueId?: string
  scanLat?: number
  scanLng?: number
  distanceMeters?: number
}

export interface ActiveSession {
  zoneId: string
  zoneName: string
  buildingId: string
  startTime: Date
  completedTasks: string[]
  geofenceStatus: GeofenceStatus
  scanLat?: number
  scanLng?: number
  distanceMeters?: number
}

export interface ZoneStats {
  zoneId: string
  zoneName: string
  averageDuration: number
  benchmarkMins: number
  variance: number
  totalCleans: number
  lastCleaned?: Date
}

export interface DailyStats {
  date: string
  totalTasks: number
  totalMinutes: number
  averageVariance: number
  staffCount: number
}
