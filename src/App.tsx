import { useCallback, useEffect, useState } from 'react';
import { DEFAULT_TARGETS, type Entry, type Food, type Meal, type Targets } from './types';
import * as db from './db';
import { portion, todayKey } from './nutrition';
import { AddFood } from './components/AddFood';
import { FoodsView, HistoryView, TargetsView, TodayView } from './components/Views';

type Tab = 'today' | 'history' | 'foods' | 'targets';

function guessMeal(): Meal {
  const h = new Date().getHours();
  return h < 11 ? 'Breakfast' : h < 15 ? 'Lunch' : h < 21 ? 'Dinner' : 'Snack';
}

export default function App() {
  const [tab, setTab] = useState<Tab>('today');
  const [date, setDate] = useState(todayKey());
  const [entries, setEntries] = useState<Entry[]>([]);
  const [foods, setFoods] = useState<Food[]>([]);
  const [targets, setTargets] = useState<Targets>(DEFAULT_TARGETS);
  const [sheet, setSheet] = useState<{ meal: Meal; mode: 'search' | 'scan' } | null>(null);

  const reloadEntries = useCallback(() => db.entriesFor(date).then(setEntries), [date]);
  const reloadFoods = useCallback(() => db.allFoods().then(setFoods), []);

  useEffect(() => { reloadEntries(); }, [reloadEntries]);
  useEffect(() => { reloadFoods(); db.getTargets().then(setTargets); }, [reloadFoods]);
  useEffect(() => { navigator.storage?.persist?.(); }, []);

  const add = async (food: Food, grams: number, meal: Meal) => {
    await db.saveEntry({ id: db.uid(), date, meal, foodId: food.id, name: food.name, grams, createdAt: Date.now(), ...portion(food, grams) });
    setSheet(null);
    reloadEntries(); reloadFoods();
  };

  return (
    <div className="app">
      <main className="content">
        {tab === 'today' && (
          <TodayView date={date} setDate={setDate} entries={entries} targets={targets}
            onAdd={(meal) => setSheet({ meal: meal ?? guessMeal(), mode: 'search' })}
            onScan={() => setSheet({ meal: guessMeal(), mode: 'scan' })}
            onDelete={async (id) => { await db.deleteEntry(id); reloadEntries(); }} />
        )}
        {tab === 'history' && <HistoryView targets={targets} onOpen={(d) => { setDate(d); setTab('today'); }} />}
        {tab === 'foods' && <FoodsView foods={foods}
          onSave={async (f) => { await db.saveFood(f); reloadFoods(); }}
          onDelete={async (id) => { await db.deleteFood(id); reloadFoods(); }} />}
        {tab === 'targets' && <TargetsView targets={targets} onSave={async (t) => { await db.saveTargets(t); setTargets(t); }} />}
      </main>
      <nav className="tabs" aria-label="Main">
        {(['today', 'history', 'foods', 'targets'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'on' : ''} aria-current={tab === t ? 'page' : undefined}
            onClick={() => { setTab(t); if (t === 'today') setDate(todayKey()); }}>
            {t === 'foods' ? 'Foods' : t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </nav>
      {sheet && <AddFood myFoods={foods} initialMeal={sheet.meal} startMode={sheet.mode} onAdd={add} onClose={() => setSheet(null)} />}
    </div>
  );
}
