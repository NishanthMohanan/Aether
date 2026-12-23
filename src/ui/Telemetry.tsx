import { useAether } from '../store/useAether';

const km = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function Bar({ label, ms, max, tone }: { label: string; ms: number | null; max: number; tone: string }) {
  return (
    <div className="bar">
      <span>{label}</span>
      <i>
        <b className={tone} style={{ width: `${ms === null ? 0 : (ms / max) * 100}%` }} />
      </i>
      <span>{ms === null ? 'none' : `${ms.toFixed(1)} ms`}</span>
    </div>
  );
}

export function Telemetry() {
  const snapshot = useAether((s) => s.snapshot);
  if (!snapshot) return null;

  const { primary, standby, fibreMs, online, total, links, solveMs, handovers } = snapshot;
  const max = Math.max(primary?.latencyMs ?? 0, standby?.latencyMs ?? 0, fibreMs);
  const saved = primary ? fibreMs - primary.latencyMs : 0;

  return (
    <section className="panel telemetry" aria-label="Route status">
      <p className="latency">
        {primary ? primary.latencyMs.toFixed(1) : 'No path'}
        {primary && <small>ms one way</small>}
      </p>
      <p className="verdict">
        {!primary
          ? 'The mesh is split. Replace the lost satellites to reconnect.'
          : saved > 0
            ? `${saved.toFixed(1)} ms faster than a perfectly straight fibre cable.`
            : `${Math.abs(saved).toFixed(1)} ms slower than a perfectly straight fibre cable.`}
      </p>

      <div className="bars">
        <Bar label="Laser" ms={primary?.latencyMs ?? null} max={max} tone="primary" />
        <Bar label="Standby" ms={standby?.latencyMs ?? null} max={max} tone="standby" />
        <Bar label="Fibre" ms={fibreMs} max={max} tone="fibre" />
      </div>

      <dl>
        <div><dt>Satellites used</dt><dd>{primary?.sats.length ?? 0}</dd></div>
        <div><dt>Path length</dt><dd>{km.format(primary?.distanceKm ?? 0)} km</dd></div>
        <div><dt>Satellites online</dt><dd>{online} of {total}</dd></div>
        <div><dt>Laser links</dt><dd>{km.format(links)}</dd></div>
        <div><dt>Handovers</dt><dd>{handovers}</dd></div>
        <div><dt>Route solved in</dt><dd>{solveMs.toFixed(1)} ms</dd></div>
      </dl>
    </section>
  );
}
