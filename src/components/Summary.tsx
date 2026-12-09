import type { Macros, Targets } from '../types';

const R = 54;
const C = 2 * Math.PI * R;

function Bar({ label, value, target, color }: { label: string; value: number; target: number; color: string }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  return (
    <div className="bar">
      <div className="bar-head"><span className="bar-label">{label}</span><span className="muted">{Math.round(value)} / {target}g</span></div>
      <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%`, background: color }} /></div>
    </div>
  );
}

export function Summary({ totals, targets }: { totals: Macros; targets: Targets }) {
  const left = targets.kcal - totals.kcal;
  const frac = targets.kcal > 0 ? Math.min(1, totals.kcal / targets.kcal) : 0;
  const over = left < 0;
  return (
    <section className="card summary">
      <div className="ring">
        <svg role="img" aria-label={`${totals.kcal} of ${targets.kcal} calories eaten`} width="128" height="128" viewBox="0 0 128 128">
          <circle cx="64" cy="64" r={R} fill="none" stroke="#E5E7EB" strokeWidth="12" />
          <circle cx="64" cy="64" r={R} fill="none" stroke={over ? '#DC2626' : 'var(--accent)'} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={`${frac * C} ${C}`} transform="rotate(-90 64 64)" />
        </svg>
        <div className="ring-center">
          <span className="ring-num">{Math.abs(left).toLocaleString()}</span>
          <span className="muted small">{over ? 'kcal over' : 'kcal left'}</span>
        </div>
      </div>
      <div className="bars">
        <Bar label="Protein" value={totals.protein} target={targets.protein} color="#2563EB" />
        <Bar label="Carbs" value={totals.carbs} target={targets.carbs} color="#D97706" />
        <Bar label="Fat" value={totals.fat} target={targets.fat} color="#7C3AED" />
      </div>
    </section>
  );
}
