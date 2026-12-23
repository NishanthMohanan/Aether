import {
  CONSTELLATIONS,
  EARTH_RADIUS_KM,
  FIBRE_REFRACTION,
  LIGHT_SPEED_KM_S,
  SOLVE_INTERVAL_S,
  cityById,
} from '../config';
import { buildLinks, distance, visibleFrom } from '../core/mesh';
import { greatCircleKm, propagate, toScene } from '../core/orbits';
import { Graph } from '../core/routing';
import type { City, Constellation, EventKind, Route, Snapshot } from '../types';

interface Listener {
  onSnapshot(snapshot: Snapshot): void;
  onEvent(kind: EventKind, text: string, simSeconds: number): void;
}

/**
 * Owns everything that changes every frame. It lives outside React: the 3D
 * scene reads its arrays directly, and the UI gets a small snapshot instead.
 */
export class Simulation {
  constellation: Constellation = CONSTELLATIONS[1];
  positions = new Float32Array(0);
  alive = new Uint8Array(0);
  links: number[] = [];
  primary: Route | null = null;
  standby: Route | null = null;
  origin: City = cityById('bom');
  destination: City = cityById('nyc');
  seconds = 0;
  /** Recent losses, so the scene can draw each blast. */
  strikes: { index: number; at: number }[] = [];

  private sinceSolve = 0;
  private handovers = 0;
  private listener: Listener | null = null;

  constructor() {
    this.setConstellation(this.constellation);
  }

  get total() {
    return this.alive.length;
  }

  listen(listener: Listener) {
    this.listener = listener;
    this.solve();
  }

  setConstellation(c: Constellation) {
    this.constellation = c;
    const total = c.planes * c.perPlane;
    this.positions = new Float32Array(total * 3);
    this.alive = new Uint8Array(total).fill(1);
    this.strikes = [];
    propagate(c, this.seconds, this.positions);
    this.primary = null;
    this.solve();
  }

  setEndpoints(origin: City, destination: City) {
    this.origin = origin;
    this.destination = destination;
    this.primary = null;
    this.handovers = 0;
    this.solve();
  }

  /** Called once per frame with real seconds and the chosen speed. */
  advance(delta: number, timeScale: number) {
    this.seconds += delta * timeScale;
    propagate(this.constellation, this.seconds, this.positions);
    this.sinceSolve += delta;
    if (this.sinceSolve >= SOLVE_INTERVAL_S) {
      this.sinceSolve = 0;
      this.solve();
    }
  }

  destroy(indexes: number[]) {
    const hit = indexes.filter((i) => this.alive[i]);
    if (hit.length === 0) return;
    const now = performance.now();
    for (const i of hit) {
      this.alive[i] = 0;
      if (this.strikes.length < 80) this.strikes.push({ index: i, at: now });
    }
    const before = this.primary;
    const wasOnRoute = before !== null && hit.some((i) => before.sats.includes(i));
    this.emit('loss', hit.length === 1 ? `Satellite ${this.label(hit[0])} lost` : `${hit.length} satellites lost`);
    this.solve();

    if (!wasOnRoute) return;
    const after = this.primary as Route | null;
    if (!after) {
      this.emit('loss', `No path left from ${this.origin.name} to ${this.destination.name}`);
      return;
    }
    this.emit('heal', `Rerouted through ${after.sats.length} satellites, now ${after.latencyMs.toFixed(1)} ms`);
  }

  /** Destroys the satellite in the middle of the current route. */
  strikeRoute() {
    if (this.primary) this.destroy([this.primary.sats[this.primary.sats.length >> 1]]);
  }

  solarStorm(share = 0.2) {
    const online = Array.from(this.alive.keys()).filter((i) => this.alive[i]);
    this.destroy(online.filter(() => Math.random() < share));
  }

  repairAll() {
    const lost = this.total - this.countOnline();
    if (lost === 0) return;
    this.alive.fill(1);
    this.emit('heal', `${lost} ${lost === 1 ? 'satellite' : 'satellites'} replaced`);
    this.solve();
  }

  label(index: number) {
    const { perPlane } = this.constellation;
    return `${Math.floor(index / perPlane) + 1}-${(index % perPlane) + 1}`;
  }

  private countOnline() {
    return this.alive.reduce((sum, a) => sum + a, 0);
  }

  private emit(kind: EventKind, text: string) {
    this.listener?.onEvent(kind, text, this.seconds);
  }

  private solve() {
    const started = performance.now();
    this.links = buildLinks(this.constellation, this.positions, this.alive);

    const source = this.total;
    const target = this.total + 1;
    const graph = new Graph(this.total + 2);
    for (let i = 0; i < this.links.length; i += 2) {
      graph.connect(this.links[i], this.links[i + 1], distance(this.positions, this.links[i], this.links[i + 1]));
    }
    this.connectGround(graph, source, this.origin);
    this.connectGround(graph, target, this.destination);

    const previous = this.primary;
    this.primary = this.findRoute(graph, source, target);
    this.standby = this.primary ? this.findRoute(graph, source, target, new Set(this.primary.sats)) : null;
    const solveMs = performance.now() - started;

    if (previous && this.primary && previous.sats.join() !== this.primary.sats.join()) this.handovers++;

    this.listener?.onSnapshot({
      primary: this.primary,
      standby: this.standby,
      fibreMs: (greatCircleKm(this.origin, this.destination) * FIBRE_REFRACTION * 1000) / LIGHT_SPEED_KM_S,
      online: this.countOnline(),
      total: this.total,
      links: this.links.length / 2,
      solveMs,
      handovers: this.handovers,
      simSeconds: this.seconds,
    });
  }

  private connectGround(graph: Graph, node: number, city: City) {
    const g = toScene(city.lat, city.lon);
    for (const i of visibleFrom(g, this.positions, this.alive)) {
      const p = this.positions;
      graph.connect(node, i, Math.hypot(p[i * 3] - g[0], p[i * 3 + 1] - g[1], p[i * 3 + 2] - g[2]));
    }
  }

  private findRoute(graph: Graph, from: number, to: number, blocked?: Set<number>): Route | null {
    const found = graph.shortestPath(from, to, blocked);
    if (!found) return null;
    const distanceKm = found.cost * EARTH_RADIUS_KM;
    return {
      sats: found.path.slice(1, -1),
      distanceKm,
      latencyMs: (distanceKm / LIGHT_SPEED_KM_S) * 1000,
    };
  }
}

export const simulation = new Simulation();
