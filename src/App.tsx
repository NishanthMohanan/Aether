import { useEffect } from 'react';
import { Scene } from './scene/Scene';
import { simulation } from './services/simulation';
import { useAether } from './store/useAether';
import { Controls } from './ui/Controls';
import { Telemetry } from './ui/Telemetry';
import { Timeline } from './ui/Timeline';

function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest('select, input, button') || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ') {
        e.preventDefault();
        useAether.getState().togglePaused();
      } else if (e.key === 'b') simulation.strikeRoute();
      else if (e.key === 'r') simulation.repairAll();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function App() {
  useShortcuts();
  return (
    <main className="app">
      <div className="space">
        <Scene />
      </div>
      <header>
        <h1>Aether</h1>
        <p>Internet by laser, routed live through orbit</p>
      </header>
      <Controls />
      <Telemetry />
      <Timeline />
    </main>
  );
}
