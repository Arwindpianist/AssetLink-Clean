'use client'

import * as React from 'react'
import { haversineDistance } from '@/lib/geofence'

export interface PlaygroundCoordinates {
  latitude: number
  longitude: number
}

export interface PlaygroundGeofenceSnapshot {
  userCoords: PlaygroundCoordinates
  targetCoords: PlaygroundCoordinates
  distanceMeters: number
  isValid: boolean
}

export type PlaygroundGeofenceResult =
  | {
      ok: true
      snapshot: PlaygroundGeofenceSnapshot
    }
  | {
      ok: false
      error: string
    }

interface UseGeofencePlaygroundOptions {
  radiusMeters?: number
  targetOffsetMeters?: {
    north: number
    east: number
  }
}

type PlaygroundStatus = 'idle' | 'requesting' | 'ready' | 'error'

const DEFAULT_RADIUS_METERS = 50
const DEFAULT_TARGET_OFFSET_METERS = {
  north: 18,
  east: 11,
}

function offsetCoordinates(
  origin: PlaygroundCoordinates,
  northMeters: number,
  eastMeters: number
): PlaygroundCoordinates {
  const latitudeDelta = northMeters / 111320
  const longitudeScale = Math.cos((origin.latitude * Math.PI) / 180) || 1
  const longitudeDelta = eastMeters / (111320 * longitudeScale)

  return {
    latitude: origin.latitude + latitudeDelta,
    longitude: origin.longitude + longitudeDelta,
  }
}

function getGeolocationErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = Reflect.get(error, 'code')

    if (code === 1) return 'Location permission was denied.'
    if (code === 2) return 'Location data is unavailable.'
    if (code === 3) return 'Location request timed out.'
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return 'Unable to retrieve location.'
}

function isTrustedLocalHost(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'
}

export function useGeofencePlayground({
  radiusMeters = DEFAULT_RADIUS_METERS,
  targetOffsetMeters = DEFAULT_TARGET_OFFSET_METERS,
}: UseGeofencePlaygroundOptions = {}) {
  const [status, setStatus] = React.useState<PlaygroundStatus>('idle')
  const [error, setError] = React.useState<string | null>(null)
  const [userCoords, setUserCoords] = React.useState<PlaygroundCoordinates | null>(null)
  const [targetCoords, setTargetCoords] = React.useState<PlaygroundCoordinates | null>(null)

  const distanceMeters = React.useMemo(() => {
    if (!userCoords || !targetCoords) {
      return null
    }

    return Math.round(
      haversineDistance(
        userCoords.latitude,
        userCoords.longitude,
        targetCoords.latitude,
        targetCoords.longitude
      )
    )
  }, [targetCoords, userCoords])

  const isValid = distanceMeters !== null ? distanceMeters <= radiusMeters : false

  const requestLocation = React.useCallback(async (): Promise<PlaygroundGeofenceResult> => {
    if (typeof window === 'undefined' || !navigator.geolocation) {
      const errorMessage = 'Geolocation is not supported in this browser.'

      setStatus('error')
      setError(errorMessage)
      return { ok: false, error: errorMessage }
    }

    if (!window.isSecureContext && !isTrustedLocalHost(window.location.hostname)) {
      const errorMessage =
        'Mobile geolocation requires HTTPS. Open this demo over HTTPS or use localhost on the same device.'

      setStatus('error')
      setError(errorMessage)
      return { ok: false, error: errorMessage }
    }

    setStatus('requesting')
    setError(null)

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        })
      })

      const nextUserCoords = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      }

      // Keep the demo target inside the 50m fence so the checklist unlocks consistently.
      const nextTargetCoords = offsetCoordinates(
        nextUserCoords,
        targetOffsetMeters.north,
        targetOffsetMeters.east
      )

      const nextDistanceMeters = Math.round(
        haversineDistance(
          nextUserCoords.latitude,
          nextUserCoords.longitude,
          nextTargetCoords.latitude,
          nextTargetCoords.longitude
        )
      )

      const snapshot = {
        userCoords: nextUserCoords,
        targetCoords: nextTargetCoords,
        distanceMeters: nextDistanceMeters,
        isValid: nextDistanceMeters <= radiusMeters,
      }

      setUserCoords(nextUserCoords)
      setTargetCoords(nextTargetCoords)
      setStatus('ready')

      return { ok: true, snapshot }
    } catch (requestError) {
      const errorMessage = getGeolocationErrorMessage(requestError)

      setStatus('error')
      setError(errorMessage)
      return { ok: false, error: errorMessage }
    }
  }, [radiusMeters, targetOffsetMeters.east, targetOffsetMeters.north])

  const reset = React.useCallback(() => {
    setStatus('idle')
    setError(null)
    setUserCoords(null)
    setTargetCoords(null)
  }, [])

  return {
    status,
    error,
    radiusMeters,
    userCoords,
    targetCoords,
    distanceMeters,
    isValid,
    requestLocation,
    reset,
  }
}
