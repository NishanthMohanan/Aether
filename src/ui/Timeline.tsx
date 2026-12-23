import { useAether } from '../store/useAether';

const WIDTH = 640;
const HEIGHT = 72;
const PAD = 6;

/** Turns the history into an SVG path that breaks wherever there was no route. */
function buildPath(history: (number | null)[], min: number, max: number): string {
  let path = '';
  let penDown = false;
  history.forEach((ms, i) => {
    if (ms === null) {
      penDown = false;
      return;
    }
    const x = (i / Math.max(1, history.length - 1)) * WIDTH;
    const y = HEIGHT - PAD - ((ms - min) / (max - min)) * (HEIGHT - PAD * 2);
    path += `${penDown ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    penDown = true;
  });
  return path;
}

function clockText(simSeconds: number): string {
  const minutes = Math.floor(simSeconds / 60);
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

export function Timeline() {
  const history = useAether((s) => s.history);
  const events = useAether((s) => s.events);
  const values = history.filter((v): v is number => v !== null);
  const low = values.length ? Math.min(...values) : 0;
  const high = values.length ? Math.max(...values) : 1;
  const min = low - 1;
  const max = high + 1;

  return (
    <section className="panel timeline">
      <figure>
        <figcaption>
          Latency <span>{values.length ? `${low.toFixed(1)} to ${high.toFixed(1)} ms` : 'waiting for a route'}</span>
        </figcaption>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
          <path d={buildPath(history, min, max)} vectorEffect="non-scaling-stroke" />
        </svg>
      </figure>
      <ol aria-label="Event log" aria-live="polite">
        {events.length === 0 && <li>Click any satellite to destroy it. The network will find another way.</li>}
        {events.map((e) => (
          <li key={e.id} className={e.kind}>
            <time>{clockText(e.simSeconds)}</time> {e.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
