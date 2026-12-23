import type { City, Constellation } from './types';

export const EARTH_RADIUS_KM = 6371;
export const LIGHT_SPEED_KM_S = 299_792.458;
/** Light travels about 1.47 times slower in glass than in a vacuum. */
export const FIBRE_REFRACTION = 1.47;
export const EARTH_MU = 398_600.4418;
export const EARTH_SPIN_RAD_S = 7.2921159e-5;
export const MIN_ELEVATION_DEG = 20;
export const SOLVE_INTERVAL_S = 0.25;
export const MAX_ROUTE_SEGMENTS = 64;

export const COLORS = {
  ground: '#06222e',
  ocean: '#0a3242',
  ice: '#dff1f7',
  mesh: '#4fb4d1',
  route: '#ff2e7e',
  standby: '#ffd9e6',
};

export const CONSTELLATIONS: Constellation[] = [
  { id: 'sparse', name: 'Sparse', planes: 14, perPlane: 14, altitudeKm: 1100, inclinationDeg: 56 },
  { id: 'standard', name: 'Standard', planes: 22, perPlane: 20, altitudeKm: 1100, inclinationDeg: 56 },
  { id: 'dense', name: 'Dense', planes: 32, perPlane: 24, altitudeKm: 900, inclinationDeg: 56 },
];

export const CITIES: City[] = [
  { id: 'bom', name: 'Mumbai', lat: 19.08, lon: 72.88 },
  { id: 'blr', name: 'Bengaluru', lat: 12.97, lon: 77.59 },
  { id: 'del', name: 'Delhi', lat: 28.61, lon: 77.21 },
  { id: 'nyc', name: 'New York', lat: 40.71, lon: -74.01 },
  { id: 'sfo', name: 'San Francisco', lat: 37.77, lon: -122.42 },
  { id: 'lon', name: 'London', lat: 51.51, lon: -0.13 },
  { id: 'sao', name: 'São Paulo', lat: -23.55, lon: -46.63 },
  { id: 'nbo', name: 'Nairobi', lat: -1.29, lon: 36.82 },
  { id: 'cpt', name: 'Cape Town', lat: -33.92, lon: 18.42 },
  { id: 'dxb', name: 'Dubai', lat: 25.2, lon: 55.27 },
  { id: 'sin', name: 'Singapore', lat: 1.35, lon: 103.82 },
  { id: 'tyo', name: 'Tokyo', lat: 35.68, lon: 139.65 },
  { id: 'syd', name: 'Sydney', lat: -33.87, lon: 151.21 },
];

export const cityById = (id: string): City => CITIES.find((c) => c.id === id) ?? CITIES[0];
