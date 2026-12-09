import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { MEALS, type Food, type Meal } from '../types';
import { foodByBarcode, saveFood } from '../db';
import { lookupBarcode, searchFoods } from '../openFoodFacts';
import { defaultGrams, portion } from '../nutrition';
import { FoodForm } from './FoodForm';
import { CloseIcon, StarIcon } from './Icons';

const Scanner = lazy(() => import('./Scanner').then((m) => ({ default: m.Scanner })));

type Mode = 'search' | 'scan' | 'manual';

interface Props {
  myFoods: Food[];
  initialMeal: Meal;
  startMode: Mode;
  onAdd: (food: Food, grams: number, meal: Meal) => void;
  onClose: () => void;
}

export function AddFood({ myFoods, initialMeal, startMode, onAdd, onClose }: Props) {
  const [mode, setMode] = useState<Mode>(startMode);
  const [meal, setMeal] = useState<Meal>(initialMeal);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Food[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [picked, setPicked] = useState<Food | null>(null);
  const [manualSeed, setManualSeed] = useState<Partial<Food> | undefined>();

  const local = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? myFoods.filter((f) => `${f.name} ${f.brand ?? ''}`.toLowerCase().includes(q)) : myFoods;
    return [...list].sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite) || (b.lastUsed ?? 0) - (a.lastUsed ?? 0)).slice(0, 12);
  }, [myFoods, query]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) { setResults([]); setStatus(null); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setStatus('Searching…');
      try {
        const r = await searchFoods(q, ctrl.signal);
        setResults(r);
        setStatus(r.length ? null : 'No matches in the food database. Try other words, or add it yourself.');
      } catch (e) {
        if (!ctrl.signal.aborted) setStatus('Could not reach the food database. Check your connection, or add the food yourself.');
      }
    }, 450);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [query]);

  const onCode = useCallback(async (code: string) => {
    setStatus('Looking up barcode…');
    const mine = await foodByBarcode(code);
    if (mine) { setStatus(null); setPicked(mine); setMode('search'); return; }
    try {
      const found = await lookupBarcode(code);
      if (found) { setStatus(null); setPicked(found); setMode('search'); return; }
    } catch { /* fall through to manual */ }
    setStatus(null);
    setManualSeed({ barcode: code });
    setMode('manual');
  }, []);

  const title = picked ? 'How much?' : mode === 'scan' ? 'Scan a barcode' : mode === 'manual' ? 'New food' : 'Add food';

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <header className="sheet-head">
        <h2>{title}</h2>
        <button className="icon-btn" aria-label="Close" onClick={onClose}><CloseIcon /></button>
      </header>

      <div className="sheet-body">
        <div className="chips" role="group" aria-label="Meal">
          {MEALS.map((m) => (
            <button key={m} className={`chip ${m === meal ? 'on' : ''}`} aria-pressed={m === meal} onClick={() => setMeal(m)}>{m}</button>
          ))}
        </div>

        {picked ? (
          <Portion food={picked} onCancel={() => setPicked(null)} onAdd={async (grams) => {
            await saveFood({ ...picked, lastUsed: Date.now() });
            onAdd(picked, grams, meal);
          }} />
        ) : mode === 'scan' ? (
          <>
            <Suspense fallback={<p className="muted small center">Starting camera…</p>}><Scanner onCode={onCode} /></Suspense>
            {status && <p className="muted small center">{status}</p>}
            <button className="btn link" onClick={() => setMode('search')}>Search by name instead</button>
          </>
        ) : mode === 'manual' ? (
          <FoodForm initial={manualSeed} onCancel={() => { setManualSeed(undefined); setMode('search'); }}
            onSave={async (f) => { await saveFood(f); setManualSeed(undefined); setPicked(f); setMode('search'); }} />
        ) : (
          <>
            <label className="sr-only" htmlFor="q">Search foods</label>
            <input id="q" className="input" type="search" autoFocus placeholder="Search foods, e.g. greek yogurt" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="row">
              <button className="btn secondary grow" onClick={() => setMode('scan')}>Scan barcode</button>
              <button className="btn secondary grow" onClick={() => { setManualSeed(query ? { name: query } : undefined); setMode('manual'); }}>Add my own</button>
            </div>
            {local.length > 0 && <>
              <h3 className="section">{query ? 'My foods' : 'Recent and favorites'}</h3>
              <ul className="list">{local.map((f) => <FoodRow key={f.id} food={f} onPick={() => setPicked(f)} />)}</ul>
            </>}
            {results.length > 0 && <>
              <h3 className="section">Food database</h3>
              <ul className="list">{results.map((f) => <FoodRow key={f.id} food={f} onPick={() => setPicked(myFoods.find((m) => m.id === f.id) ?? f)} />)}</ul>
            </>}
            {status && <p className="muted small center">{status}</p>}
            {!query && local.length === 0 && <p className="muted small center">Type at least 3 letters to search, or scan a package.</p>}
          </>
        )}
      </div>
    </div>
  );
}

function FoodRow({ food, onPick }: { food: Food; onPick: () => void }) {
  return (
    <li>
      <button className="list-item" onClick={onPick}>
        <span className="li-main">
          <span className="li-title">{food.favorite && <span className="fav"><StarIcon filled /></span>}{food.name}</span>
          <span className="muted small">{food.brand ? `${food.brand} · ` : ''}{food.kcal} kcal · P {Math.round(food.protein)} C {Math.round(food.carbs)} F {Math.round(food.fat)} per 100g</span>
        </span>
      </button>
    </li>
  );
}

function Portion({ food, onAdd, onCancel }: { food: Food; onAdd: (grams: number) => void; onCancel: () => void }) {
  const [grams, setGrams] = useState(String(defaultGrams(food)));
  const g = Math.max(0, parseFloat(grams) || 0);
  const p = portion(food, g);
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (g > 0) onAdd(g); }}>
      <div>
        <p className="li-title">{food.name}</p>
        {food.brand && <p className="muted small">{food.brand}</p>}
      </div>
      <label className="field">Amount in grams
        <input className="input big" inputMode="decimal" value={grams} onChange={(e) => setGrams(e.target.value)} />
      </label>
      {food.servingGrams && (
        <div className="chips">
          {[0.5, 1, 1.5, 2].map((s) => (
            <button type="button" key={s} className="chip" onClick={() => setGrams(String(Math.round(food.servingGrams! * s)))}>{s} serving{s === 1 ? '' : 's'}</button>
          ))}
        </div>
      )}
      <div className="card macro-row">
        <div><strong>{p.kcal}</strong><span className="muted small">kcal</span></div>
        <div><strong>{p.protein}g</strong><span className="muted small">protein</span></div>
        <div><strong>{p.carbs}g</strong><span className="muted small">carbs</span></div>
        <div><strong>{p.fat}g</strong><span className="muted small">fat</span></div>
      </div>
      <div className="row">
        <button type="button" className="btn secondary grow" onClick={onCancel}>Back</button>
        <button type="submit" className="btn primary grow" disabled={g <= 0}>Add to log</button>
      </div>
    </form>
  );
}
