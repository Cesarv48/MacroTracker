import { openDB, type DBSchema } from 'idb';
import { DEFAULT_TARGETS, type Entry, type Food, type Targets } from './types';

interface TrackerDB extends DBSchema {
  foods: { key: string; value: Food; indexes: { barcode: string } };
  entries: { key: string; value: Entry; indexes: { date: string } };
  settings: { key: string; value: unknown };
}

const dbPromise = openDB<TrackerDB>('macro-tracker', 1, {
  upgrade(db) {
    const foods = db.createObjectStore('foods', { keyPath: 'id' });
    foods.createIndex('barcode', 'barcode');
    const entries = db.createObjectStore('entries', { keyPath: 'id' });
    entries.createIndex('date', 'date');
    db.createObjectStore('settings');
  },
});

export const uid = () => crypto.randomUUID();

export async function getTargets(): Promise<Targets> {
  const t = (await (await dbPromise).get('settings', 'targets')) as Targets | undefined;
  return t ?? DEFAULT_TARGETS;
}
export async function saveTargets(t: Targets) {
  await (await dbPromise).put('settings', t, 'targets');
}

export async function allFoods(): Promise<Food[]> {
  return (await dbPromise).getAll('foods');
}
export async function saveFood(f: Food) {
  await (await dbPromise).put('foods', f);
}
export async function deleteFood(id: string) {
  await (await dbPromise).delete('foods', id);
}
export async function foodByBarcode(code: string): Promise<Food | undefined> {
  return (await dbPromise).getFromIndex('foods', 'barcode', code);
}

export async function entriesFor(date: string): Promise<Entry[]> {
  const list = await (await dbPromise).getAllFromIndex('entries', 'date', date);
  return list.sort((a, b) => a.createdAt - b.createdAt);
}
export async function allEntries(): Promise<Entry[]> {
  return (await dbPromise).getAll('entries');
}
export async function saveEntry(e: Entry) {
  await (await dbPromise).put('entries', e);
}
export async function deleteEntry(id: string) {
  await (await dbPromise).delete('entries', id);
}
