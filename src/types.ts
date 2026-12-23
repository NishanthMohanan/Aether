export interface City {
  id: string;
  name: string;
  lat: number;
  lon: number;
}

export interface Constellation {
  id: string;
  name: string;
  planes: number;
  perPlane: number;
  altitudeKm: number;
  inclinationDeg: number;
}

/** A path through the mesh. `sats` holds satellite indexes, origin to destination. */
export interface Route {
  sats: number[];
  distanceKm: number;
  latencyMs: number;
}

/** What the UI sees. Published a few times a second, never every frame. */
export interface Snapshot {
  primary: Route | null;
  standby: Route | null;
  fibreMs: number;
  online: number;
  total: number;
  links: number;
  solveMs: number;
  handovers: number;
  simSeconds: number;
}

export type EventKind = 'info' | 'loss' | 'heal';

export interface LogEvent {
  id: number;
  kind: EventKind;
  text: string;
  simSeconds: number;
}
