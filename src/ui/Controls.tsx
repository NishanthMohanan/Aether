import { CITIES, CONSTELLATIONS } from '../config';
import { simulation } from '../services/simulation';
import { useAether } from '../store/useAether';

const SPEEDS = [1, 30, 120];

function CitySelect({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {CITIES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Controls() {
  const s = useAether();
  const hasRoute = Boolean(s.snapshot?.primary);
  const hasLosses = s.snapshot ? s.snapshot.online < s.snapshot.total : false;

  return (
    <section className="panel controls" aria-label="Controls">
      <CitySelect label="From" value={s.originId} onChange={s.setOrigin} />
      <CitySelect label="To" value={s.destinationId} onChange={s.setDestination} />
      <button className="quiet" onClick={s.swapEndpoints}>
        Swap direction
      </button>

      <fieldset>
        <legend>Constellation</legend>
        <div className="segments">
          {CONSTELLATIONS.map((c) => (
            <button key={c.id} aria-pressed={c.id === s.constellationId} onClick={() => s.setConstellation(c.id)}>
              {c.name}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Time</legend>
        <div className="segments">
          <button aria-pressed={s.paused} onClick={s.togglePaused}>
            Pause
          </button>
          {SPEEDS.map((speed) => (
            <button key={speed} aria-pressed={!s.paused && s.timeScale === speed} onClick={() => s.setTimeScale(speed)}>
              {speed}×
            </button>
          ))}
        </div>
      </fieldset>

      <label className="check">
        <input type="checkbox" checked={s.showMesh} onChange={s.toggleMesh} />
        Show laser links
      </label>

      <div className="attack">
        <button className="danger" disabled={!hasRoute} onClick={() => simulation.strikeRoute()}>
          Break the route
        </button>
        <button onClick={() => simulation.solarStorm()}>Solar storm</button>
        <button disabled={!hasLosses} onClick={() => simulation.repairAll()}>
          Replace lost
        </button>
      </div>
    </section>
  );
}
