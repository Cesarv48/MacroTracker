export type Meal = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
export const MEALS: Meal[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];

export interface Macros {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

/** A food, with nutrition per 100 g. */
export interface Food extends Macros {
  id: string;
  name: string;
  brand?: string;
  barcode?: string;
  servingGrams?: number;
  favorite?: boolean;
  lastUsed?: number;
}

/** One logged portion of a food on a given day. Macros are for the portion. */
export interface Entry extends Macros {
  id: string;
  date: string; // YYYY-MM-DD
  meal: Meal;
  foodId: string;
  name: string;
  grams: number;
  createdAt: number;
}

export type Targets = Macros;
export const DEFAULT_TARGETS: Targets = { kcal: 2200, protein: 150, carbs: 220, fat: 73 };
