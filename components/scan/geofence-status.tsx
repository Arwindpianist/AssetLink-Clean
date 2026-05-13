import { MapPin, CheckCircle2, XCircle, Loader2 } from 'lucide-react'
import type { GeofenceStatus } from '@/lib/types'

interface GeofenceStatusDisplayProps {
  status: GeofenceStatus
  distance?: number
  buildingName?: string
  radiusMeters?: number
}

export function GeofenceStatusDisplay({
  status,
  distance,
  buildingName,
  radiusMeters = 50,
}: GeofenceStatusDisplayProps) {
  return (
    <div
      className={`p-4 border rounded-md transition-all ${
        status === 'VALID'
          ? 'border-primary bg-primary/10'
          : status === 'INVALID'
            ? 'border-destructive bg-destructive/10'
            : status === 'ERROR'
              ? 'border-destructive bg-destructive/10'
              : 'border-border bg-card'
      }`}
    >
      <div className="flex items-center gap-3">
        {status === 'VALID' && <CheckCircle2 className="w-6 h-6 text-primary" />}
        {status === 'INVALID' && <XCircle className="w-6 h-6 text-destructive" />}
        {status === 'ERROR' && <XCircle className="w-6 h-6 text-destructive" />}
        {status === 'PENDING' && <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />}

        <div className="flex-1">
          <p className="font-semibold">
            {status === 'VALID' && 'Location verified'}
            {status === 'INVALID' && 'Outside perimeter'}
            {status === 'ERROR' && 'Location error'}
            {status === 'PENDING' && 'Checking location…'}
          </p>
          <p className="text-sm text-muted-foreground">
            {status === 'VALID' && buildingName && `Within ${radiusMeters}m of: ${buildingName}`}
            {status === 'INVALID' &&
              distance !== undefined &&
              `Distance: ${distance}m (required within: ${radiusMeters}m)`}
            {status === 'ERROR' && 'GPS unavailable: enable location services for this site.'}
            {status === 'PENDING' && 'Requesting high accuracy GPS…'}
          </p>
        </div>

        <MapPin
          className={`w-5 h-5 shrink-0 ${
            status === 'VALID'
              ? 'text-primary'
              : status === 'INVALID' || status === 'ERROR'
                ? 'text-destructive'
                : 'text-muted-foreground'
          }`}
        />
      </div>
    </div>
  )
}
