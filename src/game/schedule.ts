import { STATIONS } from '../content/content';
import { elapsed } from './clock';
import { MINUTE } from './scoring';
import type { RunState } from './types';

export const TOTAL_PLANNED_MINUTES = 90;
export const DELAY_WARNING_MS = 3 * MINUTE;

export function plannedStartMs(stationIndex: number): number {
  return STATIONS.slice(0, stationIndex).reduce((s, st) => s + st.plannedMinutes, 0) * MINUTE;
}

export interface ScheduleStatus {
  elapsedMs: number;
  plannedStartMs: number;
  delayMs: number;
}

/**
 * Delay = how late the current station started + how far it overruns its plan.
 * Skipped stations are not part of the plan any more.
 */
export function scheduleStatus(run: RunState, now: number): ScheduleStatus {
  if (run.startedAt === null) return { elapsedMs: 0, plannedStartMs: 0, delayMs: 0 };
  const station = STATIONS[run.stationIndex];
  const elapsedMs = now - run.startedAt;
  const skippedBefore = STATIONS.slice(0, run.stationIndex)
    .filter((s) => run.skipped.includes(s.id))
    .reduce((sum, s) => sum + s.plannedMinutes * MINUTE, 0);
  const planned = plannedStartMs(run.stationIndex) - skippedBefore;
  const entered = run.stationEnteredAt[station.id] ?? now;
  const startDelay = entered - run.startedAt - planned;
  const inStation = now - entered;
  const overrun = Math.max(0, inStation - station.plannedMinutes * MINUTE);
  return { elapsedMs, plannedStartMs: planned, delayMs: startDelay + overrun };
}

/** Next applicable shortening rule (docs/05-moderationsplan.md). */
export function shorteningSuggestion(run: RunState, now: number): string | null {
  const { delayMs } = scheduleStatus(run, now);
  if (delayMs <= DELAY_WARNING_MS) return null;
  const idx = run.stationIndex;
  const indexOf = (id: string) => STATIONS.findIndex((s) => s.id === id);
  if (idx <= indexOf('surprise') && !run.skipped.includes('surprise') && !run.completed.includes('surprise'))
    return 'Kürzungsregel 1: Überraschungskarte überspringen (−2 Min.)';
  if (idx === indexOf('riddle')) return 'Kürzungsregel 2: Krimi mit Hinweis beschleunigen (−2 Min.)';
  if (idx <= indexOf('m4')) return 'Kürzungsregel 3: Secret Santa – Geschenk in einem Satz (−2 Min.)';
  return 'Mission 5 wird nie gekürzt. Notfalls Finale straffen.';
}

export function workElapsed(run: RunState, stationId: string, now: number): number {
  const c = run.stationClocks[stationId];
  return c ? elapsed(c, now) : 0;
}
