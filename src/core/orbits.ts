import { EARTH_MU, EARTH_RADIUS_KM, EARTH_SPIN_RAD_S } from '../config';
import type { City, Constellation } from '../types';

const RAD = Math.PI / 180;
const TAU = Math.PI * 2;

/** Latitude and longitude to scene coordinates. One unit is one Earth radius, y is north. */
export function toScene(lat: number, lon: number, radius = 1): [number, number, number] {
  const c = Math.cos(lat * RAD) * radius;
  return [c * Math.cos(lon * RAD), Math.sin(lat * RAD) * radius, -c * Math.sin(lon * RAD)];
}

export function greatCircleKm(a: City, b: City): number {
  const p = toScene(a.lat, a.lon);
  const q = toScene(b.lat, b.lon);
  const dot = p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  return Math.acos(Math.min(1, Math.max(-1, dot))) * EARTH_RADIUS_KM;
}

/** Slots by which each plane is shifted against its neighbour (Walker phasing). */
export const PHASING = 1;

/**
 * Writes every satellite's position at time t into `out` (x, y, z triples).
 * Orbits are circular and use real orbital speed. The frame turns with the
 * Earth, so the ground stays still and only the satellites move.
 */
export function propagate(c: Constellation, t: number, out: Float32Array): void {
  const radiusKm = EARTH_RADIUS_KM + c.altitudeKm;
  const r = radiusKm / EARTH_RADIUS_KM;
  const meanMotion = Math.sqrt(EARTH_MU / radiusKm ** 3);
  const cosI = Math.cos(c.inclinationDeg * RAD);
  const sinI = Math.sin(c.inclinationDeg * RAD);
  const total = c.planes * c.perPlane;

  for (let p = 0; p < c.planes; p++) {
    const node = (p / c.planes) * TAU - EARTH_SPIN_RAD_S * t;
    const cosN = Math.cos(node);
    const sinN = Math.sin(node);
    for (let s = 0; s < c.perPlane; s++) {
      const u = (s / c.perPlane) * TAU + ((PHASING * p) / total) * TAU + meanMotion * t;
      const cosU = Math.cos(u);
      const sinU = Math.sin(u);
      const i = (p * c.perPlane + s) * 3;
      out[i] = r * (cosN * cosU - sinN * sinU * cosI);
      out[i + 1] = r * sinU * sinI;
      out[i + 2] = -r * (sinN * cosU + cosN * sinU * cosI);
    }
  }
}
