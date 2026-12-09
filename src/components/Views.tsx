import { useEffect, useState } from 'react';
import { MEALS, type Entry, type Food, type Meal, type Targets } from '../types';
import { allEntries } from '../db';
import { prettyDay, shiftDay, sum, todayKey } from '../nutrition';
import { Summary } from './Summary';
import { FoodForm } from './FoodForm';
import { ChevronLeft, ChevronRight, PlusIcon, ScanIcon, StarIcon, TrashIcon } from './Icons';

export function TodayView({ date, setDate, entries, targets, onAdd, onScan, onDelete }: {
  date: string; setDate: (d: string) => void; entries: Entry[]; targets: Targets;
  onAdd: (meal?: Meal) => void; onScan: () => void; onDelete: (id: string) => void;
}) {
  const isToday = date === todayKey();
  return (
    <>
      <header className="top">
        <div>
          <span className="muted small">{prettyDay(date)}</span>
          <h1>{isToday ? 'Today' : 'Log'}</h1>
        </div>
        <div className="row tight">
          <button className="icon-btn" aria-label="Previous day" onClick={() => setDate(shiftDay(date, -1))}><ChevronLeft /></button>
          <button className="icon-btn" aria-label="Next day" disabled={isToday} onClick={() => setDate(shiftDay(date, 1))}><ChevronRight /></button>
        </div>
      </header>
      <Summary totals={sum(entries)} targets={targets} />
      <div className="row">
        <button className="btn primary grow tall" onClick={() => onAdd()}><PlusIcon />Add food</button>
        <button className="btn secondary grow tall" onClick={onScan}><ScanIcon />Scan barcode</button>
      </div>
      <section className="stack">
        <h2 className="h2">Meals</h2>
        {MEALS.map((meal) => {
          const items = entries.filter((e) => e.meal === meal);
          const kcal = sum(items).kcal;
          return (
            <div key={meal} className="card meal">
              <div className="meal-head">
                <span className="li-title">{meal}</span>
                <span className="li-title">{items.length ? `${kcal} kcal` : ''}</span>
              </div>
              {items.map((e) => (
                <div key={e.id} className="entry">
                  <span className="li-main"><span>{e.name}</span><span className="muted small">{e.grams}g · P {e.protein} C {e.carbs} F {e.fat}</span></span>
                  <span className="muted small">{e.kcal}</span>
                  <button className="icon-btn small-btn" aria-label={`Remove ${e.name}`} onClick={() => onDelete(e.id)}><TrashIcon /></button>
                </div>
              ))}
              <button className="btn link left" onClick={() => onAdd(meal)}>+ Add to {meal.toLowerCase()}</button>
            </div>
          );
        })}
      </section>
    </>
  );
}

export function HistoryView({ targets, onOpen }: { targets: Targets; onOpen: (date: string) => void }) {
  const [days, setDays] = useState<{ date: string; kcal: number; protein: number; n: number }[]>([]);
  useEffect(() => {
    allEntries().then((all) => {
      const out = [];
      for (let i = 0; i < 14; i++) {
        const date = shiftDay(todayKey(), -i);
        const items = all.filter((e) => e.date === date);
        const t = sum(items);
        out.push({ date, kcal: t.kcal, protein: t.protein, n: items.length });
      }
      setDays(out);
    });
  }, []);
  const logged = days.filter((d) => d.n > 0);
  const avg = logged.length ? Math.round(logged.reduce((a, d) => a + d.kcal, 0) / logged.length) : 0;
  return (
    <>
      <header className="top"><div><span className="muted small">Last 14 days</span><h1>History</h1></div></header>
      <section className="card">
        <span className="muted small">Average on days you logged</span>
        <p className="big-num">{logged.length ? `${avg.toLocaleString()} kcal` : 'No days logged yet'}</p>
      </section>
      <ul className="list">
        {days.map((d) => {
          const pct = targets.kcal ? Math.min(100, (d.kcal / targets.kcal) * 100) : 0;
          return (
            <li key={d.date}>
              <button className="list-item col" onClick={() => onOpen(d.date)}>
                <span className="meal-head"><span>{prettyDay(d.date)}</span><span className="muted small">{d.n ? `${d.kcal} / ${targets.kcal} kcal` : 'Nothing logged'}</span></span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${pct}%`, background: d.kcal > targets.kcal ? '#DC2626' : 'var(--accent)' }} /></span>
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function FoodsView({ foods, onSave, onDelete }: { foods: Food[]; onSave: (f: Food) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState<Food | 'new' | null>(null);
  if (editing) {
    return (
      <>
        <header className="top"><h1>{editing === 'new' ? 'New food' : 'Edit food'}</h1></header>
        <FoodForm initial={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onSave={(f) => { onSave(f); setEditing(null); }} />
      </>
    );
  }
  const sorted = [...foods].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || a.name.localeCompare(b.name));
  return (
    <>
      <header className="top"><div><span className="muted small">Foods you have used or added</span><h1>My foods</h1></div>
        <button className="btn secondary" onClick={() => setEditing('new')}>New</button></header>
      {sorted.length === 0 && <p className="muted center">Foods you log show up here.</p>}
      <ul className="list">
        {sorted.map((f) => (
          <li key={f.id} className="list-item static">
            <button className={`icon-btn ${f.favorite ? 'fav' : ''}`} aria-label={f.favorite ? `Unfavorite ${f.name}` : `Favorite ${f.name}`} aria-pressed={!!f.favorite} onClick={() => onSave({ ...f, favorite: !f.favorite })}><StarIcon filled={f.favorite} /></button>
            <button className="li-main plain" onClick={() => setEditing(f)}>
              <span className="li-title">{f.name}</span>
              <span className="muted small">{f.kcal} kcal · P {Math.round(f.protein)} C {Math.round(f.carbs)} F {Math.round(f.fat)} per 100g</span>
            </button>
            <button className="icon-btn" aria-label={`Delete ${f.name}`} onClick={() => onDelete(f.id)}><TrashIcon /></button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function TargetsView({ targets, onSave }: { targets: Targets; onSave: (t: Targets) => void }) {
  const [t, setT] = useState({ kcal: String(targets.kcal), protein: String(targets.protein), carbs: String(targets.carbs), fat: String(targets.fat) });
  const [saved, setSaved] = useState(false);
  const n = (s: string) => Math.max(0, Math.round(parseFloat(s) || 0));
  const fromMacros = n(t.protein) * 4 + n(t.carbs) * 4 + n(t.fat) * 9;
  const set = (k: keyof typeof t) => (e: React.ChangeEvent<HTMLInputElement>) => { setSaved(false); setT({ ...t, [k]: e.target.value }); };
  return (
    <>
      <header className="top"><div><span className="muted small">What you aim for each day</span><h1>Targets</h1></div></header>
      <form className="stack" onSubmit={(e) => { e.preventDefault(); onSave({ kcal: n(t.kcal), protein: n(t.protein), carbs: n(t.carbs), fat: n(t.fat) }); setSaved(true); }}>
        <label className="field">Calories<input className="input big" inputMode="numeric" value={t.kcal} onChange={set('kcal')} /></label>
        <div className="grid3">
          <label className="field">Protein (g)<input className="input" inputMode="numeric" value={t.protein} onChange={set('protein')} /></label>
          <label className="field">Carbs (g)<input className="input" inputMode="numeric" value={t.carbs} onChange={set('carbs')} /></label>
          <label className="field">Fat (g)<input className="input" inputMode="numeric" value={t.fat} onChange={set('fat')} /></label>
        </div>
        <p className="muted small">Your macros add up to {fromMacros.toLocaleString()} kcal.{' '}
          <button type="button" className="btn link inline" onClick={() => setT({ ...t, kcal: String(fromMacros) })}>Use that as my calorie target</button></p>
        <button className="btn primary tall" type="submit">{saved ? 'Saved' : 'Save targets'}</button>
      </form>
    </>
  );
}
