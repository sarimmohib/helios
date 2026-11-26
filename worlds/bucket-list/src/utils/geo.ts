import type { BucketListDestination } from '../data/destinations';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Converts geographic latitude/longitude (degrees) to a 3D point on a sphere
 * matching Three.js SphereGeometry equirectangular UV orientation.
 */
export function latLngToVector3(lat: number, lng: number, radius = 1): Vec3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);

  return {
    x: -radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.cos(phi),
    z: radius * Math.sin(phi) * Math.sin(theta),
  };
}

/**
 * Computes a camera position along the outward normal of (lat, lng) at a given distance.
 */
export function getCameraPositionForLatLng(
  lat: number,
  lng: number,
  distance: number
): Vec3 {
  const unit = latLngToVector3(lat, lng, 1);
  return {
    x: unit.x * distance,
    y: unit.y * distance,
    z: unit.z * distance,
  };
}

/**
 * Scales orbital camera distance for narrow portrait viewports so the full Earth
 * sphere stays comfortably framed without horizontal clipping.
 */
export function getResponsiveCameraDistance(
  baseDistance: number,
  aspect: number,
  isFocused: boolean
): number {
  if (!Number.isFinite(aspect) || aspect >= 0.95) {
    return baseDistance;
  }
  const safeAspect = Math.max(aspect, 0.42);
  const multiplier = isFocused
    ? Math.min(1.32, 0.88 / safeAspect)
    : Math.min(1.65, 0.95 / safeAspect);
  return Number((baseDistance * Math.max(1, multiplier)).toFixed(3));
}

/**
 * Determines whether a surface point normal is facing the camera.
 * Returns visibility score (> 0 means front hemisphere, <= 0 means occluded behind globe).
 */
export function computeHemisphereDot(pointNormal: Vec3, cameraPos: Vec3): number {
  const camLen = Math.hypot(cameraPos.x, cameraPos.y, cameraPos.z) || 1;
  const ptLen = Math.hypot(pointNormal.x, pointNormal.y, pointNormal.z) || 1;

  const cx = cameraPos.x / camLen;
  const cy = cameraPos.y / camLen;
  const cz = cameraPos.z / camLen;

  const px = pointNormal.x / ptLen;
  const py = pointNormal.y / ptLen;
  const pz = pointNormal.z / ptLen;

  return px * cx + py * cy + pz * cz;
}

/**
 * Great-circle distance in kilometers using the Haversine formula.
 */
export function greatCircleDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/**
 * Formats decimal lat/lng coordinates into crisp N/S E/W notation.
 */
export function formatCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}° ${latDir}, ${Math.abs(lng).toFixed(2)}° ${lngDir}`;
}

export function celsiusToFahrenheit(c: number): number {
  return Math.round((c * 9) / 5 + 32);
}

export function formatTempRange(
  lowC: number,
  highC: number,
  unit: 'C' | 'F'
): string {
  if (unit === 'F') {
    return `${celsiusToFahrenheit(lowC)}° – ${celsiusToFahrenheit(highC)}°F`;
  }
  return `${lowC}° – ${highC}°C`;
}

export function getLocalTimeForTimezone(timezone: string, now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(now);
  } catch {
    return '--:--';
  }
}

export function getAdjacentDestination(
  destinations: BucketListDestination[],
  currentId: string,
  direction: 'prev' | 'next'
): BucketListDestination | null {
  if (destinations.length === 0) return null;
  const idx = destinations.findIndex((d) => d.id === currentId);
  if (idx === -1) return destinations[0];
  const nextIdx =
    direction === 'next'
      ? (idx + 1) % destinations.length
      : (idx - 1 + destinations.length) % destinations.length;
  return destinations[nextIdx];
}
