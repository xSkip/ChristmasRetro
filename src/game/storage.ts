import { DEFAULT_SETTINGS, initialState } from './state';
import type { AppState } from './types';

export const STORAGE_KEY = 'christmas-retro/v1';

export interface KVStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Validates/normalises unknown JSON into an AppState. Throws on garbage. */
export function parseState(raw: unknown): AppState {
  if (!raw || typeof raw !== 'object') throw new Error('Keine gültige Datei.');
  const r = raw as Partial<AppState>;
  if (r.version !== 1) throw new Error('Unbekannte Dateiversion.');
  if (!Array.isArray(r.history)) throw new Error('Ranking-Daten fehlen.');
  for (const h of r.history) {
    if (typeof h?.id !== 'string' || typeof h?.teamName !== 'string' || typeof h?.total !== 'number') {
      throw new Error('Ranking-Daten sind beschädigt.');
    }
  }
  return {
    version: 1,
    settings: { ...DEFAULT_SETTINGS, ...(r.settings ?? {}) },
    current: isRun(r.current) ? r.current : null,
    history: r.history,
    undo: Array.isArray(r.undo) ? r.undo.slice(-20) : [],
  };
}

function isRun(x: unknown): x is AppState['current'] {
  if (!x || typeof x !== 'object') return false;
  const r = x as Record<string, unknown>;
  return typeof r.id === 'string' && typeof r.stationIndex === 'number' && Array.isArray(r.elves);
}

export function loadState(store: KVStore): AppState {
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    return parseState(JSON.parse(raw));
  } catch {
    return initialState();
  }
}

export function saveState(store: KVStore, state: AppState): void {
  store.setItem(STORAGE_KEY, serialize(state, 20));
}

export function serialize(state: AppState, undoKeep: number): string {
  return JSON.stringify({ ...state, undo: state.undo.slice(Math.max(0, state.undo.length - undoKeep)) });
}

export function exportJson(state: AppState): string {
  return JSON.stringify({ ...state, undo: [] }, null, 2);
}

export function importJson(text: string): AppState {
  return parseState(JSON.parse(text));
}
