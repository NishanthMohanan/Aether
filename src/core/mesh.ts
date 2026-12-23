import { EARTH_RADIUS_KM, MIN_ELEVATION_DEG } from '../config';
import type { Constellation } from '../types';
import { PHASING } from './orbits';

/** Lasers must pass above the thick part of the atmosphere. */
const CLEARANCE = 1 + 80 / EARTH_RADIUS_KM;
const MAX_IN_PLANE_SKIP = 3;
const SIN_MIN_ELEVATION = Math.sin((MIN_ELEVATION_DEG * Math.PI) / 180);

export function distance(p: Float32Array, a: number, b: number): number {
  return Math.hypot(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]);
}

/** True when the straight line between two satellites does not touch the Earth. */
export function hasLineOfSight(p: Float32Array, a: number, b: number): boolean {
  const ax = p[a * 3], ay = p[a * 3 + 1], az = p[a * 3 + 2];
  const dx = p[b * 3] - ax, dy = p[b * 3 + 1] - ay, dz = p[b * 3 + 2] - az;
  const len2 = dx * dx + dy * dy + dz * dz;
  if (len2 === 0) return false;
  const t = Math.min(1, Math.max(0, -(ax * dx + ay * dy + az * dz) / len2));
  return Math.hypot(ax + dx * t, ay + dy * t, az + dz * t) > CLEARANCE;
}

/**
 * Builds the laser links as a flat list of index pairs. Each satellite links to
 * the next one in its orbit and to one in the next orbit. When a neighbour is
 * gone, it reaches past the gap to the nearest one still working.
 */
export function buildLinks(c: Constellation, pos: Float32Array, alive: Uint8Array): number[] {
  const links: number[] = [];
  const { planes, perPlane } = c;
  const index = (p: number, s: number) => p * perPlane + ((s % perPlane) + perPlane) % perPlane;

  for (let p = 0; p < planes; p++) {
    for (let s = 0; s < perPlane; s++) {
      const a = index(p, s);
      if (!alive[a]) continue;

      for (let k = 1; k <= MAX_IN_PLANE_SKIP; k++) {
        const b = index(p, s + k);
        if (!alive[b]) continue;
        if (hasLineOfSight(pos, a, b)) links.push(a, b);
        break;
      }

      const wraps = p === planes - 1;
      const nextPlane = wraps ? 0 : p + 1;
      const slot = wraps ? s + PHASING : s;
      for (const offset of [0, 1, -1]) {
        const b = index(nextPlane, slot + offset);
        if (alive[b] && hasLineOfSight(pos, a, b)) {
          links.push(a, b);
          break;
        }
      }
    }
  }
  return links;
}

/** Satellites high enough above the horizon to be reached from a ground point. */
export function visibleFrom(ground: readonly number[], pos: Float32Array, alive: Uint8Array): number[] {
  const seen: number[] = [];
  for (let i = 0; i < alive.length; i++) {
    if (!alive[i]) continue;
    const dx = pos[i * 3] - ground[0];
    const dy = pos[i * 3 + 1] - ground[1];
    const dz = pos[i * 3 + 2] - ground[2];
    const up = dx * ground[0] + dy * ground[1] + dz * ground[2];
    if (up / Math.hypot(dx, dy, dz) >= SIN_MIN_ELEVATION) seen.push(i);
  }
  return seen;
}
