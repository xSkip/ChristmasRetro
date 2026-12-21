import { describe, expect, it } from 'vitest';
import { STATIONS } from '../src/content/content';
import { formatMs } from '../src/game/clock';
import { randomElfName, validateElves } from '../src/game/names';
import { rankEntries, totalAllTeams } from '../src/game/ranking';
import { maxPoints } from '../src/game/scoring';
import { plannedStartMs, scheduleStatus, shorteningSuggestion, TOTAL_PLANNED_MINUTES } from '../src/game/schedule';
import { exportJson, importJson, loadState, saveState, STORAGE_KEY, type KVStore } from '../src/game/storage';
import { initialState } from '../src/game/state';
import type { HistoryEntry } from '../src/game/types';
import { Game, MIN } from './helpers';

const entry = (id: string, total: number, extra: Partial<HistoryEntry> = {}): HistoryEntry => ({
  id,
  teamName: id,
  elves: [],
  title: 't',
  badges: [],
  total,
  stationTotals: {},
  finishedAt: 0,
  isTrial: false,
  followUpDone: false,
  ...extra,
});

describe('ranking (FA-110/111)', () => {
  it('sorts by points with shared ranks for ties', () => {
    const r = rankEntries([entry('a', 900), entry('b', 1200), entry('c', 900), entry('d', 500)], 150);
    expect(r.map((x) => [x.entry.id, x.rank])).toEqual([
      ['b', 1],
      ['a', 2],
      ['c', 2],
      ['d', 4],
    ]);
  });
  it('excludes trial runs and adds the follow-up bonus', () => {
    const r = rankEntries([entry('a', 900, { followUpDone: true }), entry('b', 1000), entry('t', 5000, { isTrial: true })], 150);
    expect(r.map((x) => [x.entry.id, x.points])).toEqual([
      ['a', 1050],
      ['b', 1000],
    ]);
    expect(totalAllTeams([entry('a', 900), entry('t', 5000, { isTrial: true })], 150)).toBe(900);
  });
});

describe('content configuration (TA-03)', () => {
  it('has unique station and keystone ids', () => {
    expect(new Set(STATIONS.map((s) => s.id)).size).toBe(STATIONS.length);
    for (const s of STATIONS) expect(new Set(s.keystones.map((k) => k.id)).size).toBe(s.keystones.length);
  });
  it('planned minutes match the steps (+1 min check where there is a check phase)', () => {
    for (const s of STATIONS) {
      const steps = s.steps.reduce((a, b) => a + b.minutes, 0);
      const extra = s.kind === 'intro' || s.kind === 'finale' ? 0 : 1;
      expect(s.plannedMinutes, s.id).toBe(steps + extra);
    }
  });
  it('the programme is 85 minutes + 5 buffer = 90', () => {
    const total = STATIONS.reduce((a, s) => a + s.plannedMinutes, 0);
    expect(total).toBe(85);
    expect(total + 5).toBe(TOTAL_PLANNED_MINUTES);
  });
  it('maximum points match the requirements', () => {
    expect(maxPoints()).toBe(1920);
  });
  it('every station has texts and at least one step', () => {
    for (const s of STATIONS) {
      expect(s.story.length, s.id).toBeGreaterThan(20);
      expect(s.moderation.length, s.id).toBeGreaterThan(10);
      expect(s.steps.length, s.id).toBeGreaterThan(0);
    }
  });
});

describe('schedule (FA-24/25)', () => {
  it('planned starts follow the plan', () => {
    expect(plannedStartMs(0)).toBe(0);
    expect(plannedStartMs(2)).toBe(14 * MIN);
  });
  it('reports no delay when on time and suggests rule 1 when late', () => {
    const g = new Game().newRun().do({ type: 'START' });
    expect(scheduleStatus(g.run, g.now).delayMs).toBe(0);
    expect(shorteningSuggestion(g.run, g.now)).toBeNull();
    g.wait(10 * MIN);
    expect(scheduleStatus(g.run, g.now).delayMs).toBe(4 * MIN);
    expect(shorteningSuggestion(g.run, g.now)).toMatch(/Kürzungsregel 1/);
  });
  it('suggests rule 3 after the surprise card was skipped', () => {
    const g = new Game().newRun().do({ type: 'START' }).wait(60 * MIN).goTo('surprise').do({ type: 'SKIP_STATION' });
    // entered M4 at 60 min, planned 50 min (52 − 2 skipped)
    expect(scheduleStatus(g.run, g.now).delayMs).toBe(10 * MIN);
    expect(shorteningSuggestion(g.run, g.now)).toMatch(/Kürzungsregel 3/);
    g.wait(10 * MIN).goTo('m5');
    expect(shorteningSuggestion(g.run, g.now)).toMatch(/nie gekürzt/);
  });
  it('without a start there is no schedule', () => {
    const g = new Game().newRun();
    expect(scheduleStatus(g.run, g.now + 99 * MIN).elapsedMs).toBe(0);
  });
});

describe('storage (FA-113/115)', () => {
  const memory = (): KVStore & { data: Record<string, string> } => {
    const data: Record<string, string> = {};
    return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => void (data[k] = v) };
  };

  it('saves and restores a running game (resume after reload)', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('m2', 'work').check('m1', 'allWrote');
    const store = memory();
    saveState(store, g.state);
    const loaded = loadState(store);
    expect(loaded.current?.stationIndex).toBe(g.run.stationIndex);
    expect(loaded.current?.keystones.m1.allWrote).toBe(true);
    expect(loaded.undo.length).toBeLessThanOrEqual(20);
  });

  it('export → wipe → import gives the identical ranking', () => {
    const g = new Game().newRun().do({ type: 'START' }).check('intro', 'accepted').goTo('finale', 'work').do({ type: 'REVEAL_RANKING' });
    const json = exportJson(g.state);
    const imported = importJson(json);
    expect(imported.history).toEqual(g.state.history);
    expect(imported.undo).toEqual([]);
  });

  it('falls back to a fresh state on broken storage', () => {
    const store = memory();
    store.data[STORAGE_KEY] = '{broken';
    expect(loadState(store)).toEqual(initialState());
    expect(loadState(memory())).toEqual(initialState());
  });

  it('rejects invalid import files with a clear message', () => {
    expect(() => importJson('{"version":2,"history":[]}')).toThrow(/Dateiversion/);
    expect(() => importJson('{"version":1}')).toThrow(/Ranking/);
    expect(() => importJson('{"version":1,"history":[{"id":1}]}')).toThrow(/beschädigt/);
    expect(() => importJson('null')).toThrow();
  });

  it('drops an invalid current run and fills missing settings', () => {
    const s = importJson('{"version":1,"history":[],"current":{"foo":1},"settings":{"volume":0.2}}');
    expect(s.current).toBeNull();
    expect(s.settings.volume).toBe(0.2);
    expect(s.settings.meltMinutes).toBe(2);
  });
});

describe('names and formatting', () => {
  it('validates elf lists (FA-10)', () => {
    expect(validateElves(['a', 'b'])).toMatch(/Mindestens/);
    expect(validateElves(['a', 'b', 'A'])).toMatch(/einmal/);
    expect(validateElves(Array.from({ length: 13 }, (_, i) => `e${i}`))).toMatch(/Höchstens/);
    expect(validateElves(['a', ' ', 'b', 'c'])).toBeNull();
  });
  it('generates two-part elf names', () => {
    for (let i = 0; i < 50; i++) expect(randomElfName()).toMatch(/^\S+ \S+$/);
  });
  it('formats times', () => {
    expect(formatMs(0)).toBe('0:00');
    expect(formatMs(65_000)).toBe('1:05');
    expect(formatMs(-30_000)).toBe('−0:30');
  });
});

describe('ranking with corrections', () => {
  it('adds corrections to the ranking points', async () => {
    const { rankEntries } = await import('../src/game/ranking');
    const e = (id: string, total: number, corrections?: { points: number; reason: string; at: number }[]) => ({
      id, teamName: id, elves: [], title: '', badges: [], total, stationTotals: {}, finishedAt: 1, isTrial: false, followUpDone: false, corrections,
    });
    const r = rankEntries([e('a', 1000), e('b', 1050, [{ points: -60, reason: 'Korrektur', at: 1 }])], 150);
    expect(r.map((x) => [x.entry.id, x.points])).toEqual([['a', 1000], ['b', 990]]);
  });
});
