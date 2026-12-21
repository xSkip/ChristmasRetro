import type { HistoryEntry } from './types';

export interface RankedEntry {
  entry: HistoryEntry;
  points: number;
  rank: number;
}

export function correctionTotal(e: HistoryEntry): number {
  return (e.corrections ?? []).reduce((s, c) => s + c.points, 0);
}

export function entryPoints(e: HistoryEntry, followUpBonus: number): number {
  return e.total + (e.followUpDone ? followUpBonus : 0) + correctionTotal(e);
}

/** Standard competition ranking (1, 1, 3). Trial runs are excluded. */
export function rankEntries(history: HistoryEntry[], followUpBonus: number): RankedEntry[] {
  const sorted = history
    .filter((e) => !e.isTrial)
    .map((entry) => ({ entry, points: entryPoints(entry, followUpBonus) }))
    .sort((a, b) => b.points - a.points || a.entry.finishedAt - b.entry.finishedAt);
  let lastPoints = Number.NaN;
  let lastRank = 0;
  return sorted.map((r, i) => {
    const rank = r.points === lastPoints ? lastRank : i + 1;
    lastPoints = r.points;
    lastRank = rank;
    return { ...r, rank };
  });
}

export function totalAllTeams(history: HistoryEntry[], followUpBonus: number): number {
  return history.filter((e) => !e.isTrial).reduce((s, e) => s + entryPoints(e, followUpBonus), 0);
}
