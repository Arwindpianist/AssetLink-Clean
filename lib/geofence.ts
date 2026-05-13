// Haversine distance calculation for geofence validation

const EARTH_RADIUS_METERS = 6371000

function toRadians(degrees: number): number {
  return degrees * (Math.PI / 180)
}

/**
 * Calculate the great-circle distance between two points using Haversine formula
 * @returns Distance in meters
 */
export function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLat = toRadians(lat2 - lat1)
  const dLng = toRadians(lng2 - lng1)

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))

  return EARTH_RADIUS_METERS * c
}

/**
 * Validate if user is within geofence radius of building
 */
export function validateGeofence(
  userLat: number,
  userLng: number,
  buildingLat: number,
  buildingLng: number,
  radiusMeters: number = 50
): { isValid: boolean; distanceMeters: number } {
  const distance = haversineDistance(userLat, userLng, buildingLat, buildingLng)
  return {
    isValid: distance <= radiusMeters,
    distanceMeters: Math.round(distance),
  }
}

/**
 * Get current user position as a promise
 */
export function getCurrentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported'))
      return
    }

    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0,
    })
  })
}
