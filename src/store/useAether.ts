import { create } from 'zustand';
import { CONSTELLATIONS, cityById } from '../config';
import { simulation } from '../services/simulation';
import type { LogEvent, Snapshot } from '../types';

const HISTORY_LENGTH = 160;
const LOG_LENGTH = 30;

interface AetherState {
  originId: string;
  destinationId: string;
  constellationId: string;
  timeScale: number;
  paused: boolean;
  showMesh: boolean;
  snapshot: Snapshot | null;
  /** Primary route latency over time. Null means there was no route. */
  history: (number | null)[];
  events: LogEvent[];

  setOrigin(id: string): void;
  setDestination(id: string): void;
  swapEndpoints(): void;
  setConstellation(id: string): void;
  setTimeScale(scale: number): void;
  togglePaused(): void;
  toggleMesh(): void;
}

let eventId = 0;

export const useAether = create<AetherState>((set, get) => {
  const connect = (originId: string, destinationId: string) => {
    set({ originId, destinationId, history: [] });
    simulation.setEndpoints(cityById(originId), cityById(destinationId));
  };

  return {
    originId: 'bom',
    destinationId: 'nyc',
    constellationId: 'standard',
    timeScale: 30,
    paused: false,
    showMesh: true,
    snapshot: null,
    history: [],
    events: [],

    setOrigin: (id) => {
      const { originId, destinationId } = get();
      connect(id, id === destinationId ? originId : destinationId);
    },
    setDestination: (id) => {
      const { originId, destinationId } = get();
      connect(id === originId ? destinationId : originId, id);
    },
    swapEndpoints: () => connect(get().destinationId, get().originId),
    setConstellation: (id) => {
      set({ constellationId: id, history: [] });
      simulation.setConstellation(CONSTELLATIONS.find((c) => c.id === id) ?? CONSTELLATIONS[1]);
    },
    setTimeScale: (timeScale) => set({ timeScale, paused: false }),
    togglePaused: () => set((s) => ({ paused: !s.paused })),
    toggleMesh: () => set((s) => ({ showMesh: !s.showMesh })),
  };
});

simulation.listen({
  onSnapshot: (snapshot) =>
    useAether.setState((s) => ({
      snapshot,
      history: s.paused ? s.history : [...s.history, snapshot.primary?.latencyMs ?? null].slice(-HISTORY_LENGTH),
    })),
  onEvent: (kind, text, simSeconds) =>
    useAether.setState((s) => ({
      events: [{ id: ++eventId, kind, text, simSeconds }, ...s.events].slice(0, LOG_LENGTH),
    })),
});
