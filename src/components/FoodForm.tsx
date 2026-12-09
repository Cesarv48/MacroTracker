import { useState } from 'react';
import type { Food } from '../types';
import { uid } from '../db';

/** Create or edit a food. Values are per 100 g. */
export function FoodForm({ initial, onSave, onCancel }: { initial?: Partial<Food>; onSave: (f: Food) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    name: initial?.name ?? '',
    brand: initial?.brand ?? '',
    kcal: String(initial?.kcal ?? ''),
    protein: String(initial?.protein ?? ''),
    carbs: String(initial?.carbs ?? ''),
    fat: String(initial?.fat ?? ''),
    servingGrams: String(initial?.servingGrams ?? ''),
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const n = (s: string) => Math.max(0, parseFloat(s) || 0);

  return (
    <form className="stack" onSubmit={(e) => {
      e.preventDefault();
      if (!f.name.trim()) return;
      onSave({
        ...initial,
        id: initial?.id ?? uid(),
        name: f.name.trim(),
        brand: f.brand.trim() || undefined,
        kcal: Math.round(n(f.kcal)), protein: n(f.protein), carbs: n(f.carbs), fat: n(f.fat),
        servingGrams: n(f.servingGrams) || undefined,
      } as Food);
    }}>
      {initial?.barcode && <p className="muted small">Barcode {initial.barcode}</p>}
      <label className="field">Name<input className="input" required value={f.name} onChange={set('name')} /></label>
      <label className="field">Brand (optional)<input className="input" value={f.brand} onChange={set('brand')} /></label>
      <p className="muted small">Nutrition per 100 g (from the label)</p>
      <div className="grid2">
        <label className="field">Calories<input className="input" inputMode="decimal" value={f.kcal} onChange={set('kcal')} /></label>
        <label className="field">Protein (g)<input className="input" inputMode="decimal" value={f.protein} onChange={set('protein')} /></label>
        <label className="field">Carbs (g)<input className="input" inputMode="decimal" value={f.carbs} onChange={set('carbs')} /></label>
        <label className="field">Fat (g)<input className="input" inputMode="decimal" value={f.fat} onChange={set('fat')} /></label>
      </div>
      <label className="field">Serving size in grams (optional)<input className="input" inputMode="decimal" value={f.servingGrams} onChange={set('servingGrams')} /></label>
      <div className="row">
        <button type="button" className="btn secondary grow" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn primary grow">Save food</button>
      </div>
    </form>
  );
}
