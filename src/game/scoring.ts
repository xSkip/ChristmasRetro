import { BADGES, DEFAULT_TITLE, HINT_COST, STATIONS, TITLE_PRIORITY } from '../content/content';
import { elapsed } from './clock';
import type { Keystone, RunState, Settings, Station, Step } from './types';

export const MINUTE = 60_000;
/** Round-robin steps are sized for this many people; larger teams get extra time. */
export const BASE_TEAM_SIZE = 4;

export function stationById(id: string): Station {
  const s = STATIONS.find((st) => st.id === id);
  if (!s) throw new Error(`Unknown station ${id}`);
  return s;
}

/** Effective step length: round-robin steps grow with team size above BASE_TEAM_SIZE. */
export function stepMs(step: Step, teamSize: number, settings: Pick<Settings, 'extraSecondsPerPerson'>): number {
  const extra = step.scalesWithTeam ? Math.max(0, teamSize - BASE_TEAM_SIZE) * (settings.extraSecondsPerPerson ?? 0) * 1000 : 0;
  return step.minutes * MINUTE + extra;
}

/** Work timebox of a station = sum of its (team-size adjusted) work steps. */
export function timeboxMs(station: Station, teamSize = 0, settings: Pick<Settings, 'extraSecondsPerPerson'> = { extraSecondsPerPerson: 0 }): number {
  return station.steps.reduce((sum, st) => sum + stepMs(st, teamSize, settings), 0);
}

export function roundTo5(n: number): number {
  return Math.round(n / 5) * 5;
}

/** Melting snowman: full bonus inside the timebox, then linear melt to 0. */
export function meltBonus(max: number, workMs: number, boxMs: number, meltMs: number): number {
  const over = workMs - boxMs;
  if (over <= 0) return max;
  if (meltMs <= 0 || over >= meltMs) return 0;
  return Math.max(0, Math.min(max, roundTo5(max * (1 - over / meltMs))));
}

/** Current (live or frozen) timebox bonus of a station. */
export function timeboxBonus(run: RunState, station: Station, settings: Settings, now: number): number {
  const ks = station.keystones.find((k) => k.kind === 'timebox');
  if (!ks) return 0;
  if (station.id in run.timebox) return run.timebox[station.id];
  const clock = run.stationClocks[station.id];
  if (!clock) return 0; // not played yet: nothing earned
  return meltBonus(ks.points, elapsed(clock, now), timeboxMs(station, run.elves.length, settings), settings.meltMinutes * MINUTE);
}

/** Share of the mission timebox used so far (0..1, capped). 0 if the mission has not started. */
export function timeboxProgress(run: RunState, station: Station, settings: Settings, now: number): number {
  const clock = run.stationClocks[station.id];
  const total = timeboxMs(station, run.elves.length, settings);
  if (!clock || total <= 0) return 0;
  return Math.min(1, elapsed(clock, now) / total);
}

/** Time left in the mission timebox before the snowman starts to melt (negative = overrun). */
export function timeboxRemainingMs(run: RunState, station: Station, settings: Settings, now: number): number {
  const clock = run.stationClocks[station.id];
  return timeboxMs(station, run.elves.length, settings) - (clock ? elapsed(clock, now) : 0);
}

export function questionStepMs(): number {
  const riddle = stationById('riddle');
  return (riddle.steps.find((s) => s.id === 'questions')?.minutes ?? 6) * MINUTE;
}

export function timeLeftBonus(remainingMs: number | null, max: number): number {
  if (remainingMs === null || remainingMs <= 0) return 0;
  return Math.min(max, Math.floor(remainingMs / MINUTE) * 10);
}

export function allGifted(run: RunState): boolean {
  return !!run.santa.assignment && run.santa.given.length > 0 && run.santa.given.every(Boolean);
}

export function powerUpActive(run: RunState): boolean {
  return allGifted(run);
}

export interface KeystoneResult {
  keystone: Keystone;
  points: number;
  achieved: boolean;
  /** true if the keystone gave its full possible value */
  full: boolean;
}

export interface StationScore {
  stationId: string;
  items: KeystoneResult[];
  subtotal: number;
  multiplier: number;
  total: number;
}

function timeboxStations(): Station[] {
  return STATIONS.filter((s) => s.keystones.some((k) => k.kind === 'timebox'));
}

export function streakAchieved(run: RunState): boolean {
  return timeboxStations().every((s) => {
    const max = s.keystones.find((k) => k.kind === 'timebox')!.points;
    return run.timebox[s.id] === max;
  });
}

function autoPoints(run: RunState, station: Station, ks: Keystone): number {
  if (station.id === 'riddle') {
    switch (ks.id) {
      case 'solved':
        return run.riddle.solved ? ks.points : 0;
      case 'timeLeft':
        return run.riddle.solved ? timeLeftBonus(run.riddle.remainingAtSolveMs, ks.points) : 0;
      case 'bonus':
        return run.riddle.bonusSolved ? ks.points : 0;
      case 'hints':
        return -HINT_COST * run.riddle.hintsBought;
    }
  }
  if (station.id === 'm4' && ks.id === 'allGifted') return allGifted(run) ? ks.points : 0;
  if (station.id === 'finale' && ks.id === 'streak') return streakAchieved(run) ? ks.points : 0;
  return 0;
}

export function scoreStation(run: RunState, station: Station, settings: Settings, now: number): StationScore {
  const items: KeystoneResult[] = station.keystones.map((ks) => {
    let points = 0;
    if (ks.kind === 'manual') points = run.keystones[station.id]?.[ks.id] ? ks.points : 0;
    else if (ks.kind === 'timebox') points = timeboxBonus(run, station, settings, now);
    else points = autoPoints(run, station, ks);
    const full = ks.points >= 0 ? points === ks.points : points === 0;
    return { keystone: ks, points, achieved: ks.points >= 0 ? points > 0 : points < 0, full };
  });
  const subtotal = items.reduce((s, i) => s + i.points, 0);
  const multiplier = station.multiplierWithPowerUp && powerUpActive(run) ? station.multiplierWithPowerUp : 1;
  return { stationId: station.id, items, subtotal, multiplier, total: Math.ceil(subtotal * multiplier) };
}

export function scoreRun(run: RunState, settings: Settings, now: number) {
  const stations = STATIONS.map((s) => scoreStation(run, s, settings, now));
  const total = stations.reduce((sum, s) => sum + s.total, 0);
  return { stations, total };
}

/** Maximum achievable points (positive keystones, multipliers applied). */
export function maxPoints(): number {
  return STATIONS.reduce((sum, s) => {
    const sub = s.keystones.filter((k) => k.points > 0).reduce((a, k) => a + k.points, 0);
    return sum + Math.ceil(sub * (s.multiplierWithPowerUp ?? 1));
  }, 0);
}

export function badges(run: RunState, settings: Settings, now: number): string[] {
  const result: string[] = [];
  const scoreOf = (id: string) => scoreStation(run, stationById(id), settings, now);
  const allFull = (id: string) => scoreOf(id).items.filter((i) => i.keystone.points > 0).every((i) => i.full);

  if (allFull('m5')) result.push('masterplan');
  if (streakAchieved(run)) result.push('punctual');
  const perPersonOk = STATIONS.every((s) =>
    s.keystones.filter((k) => k.perPerson).every((k) => {
      if (k.kind === 'manual') return !!run.keystones[s.id]?.[k.id];
      return autoPoints(run, s, k) > 0;
    }),
  );
  if (perPersonOk) result.push('alliance');
  if (run.riddle.solved && run.riddle.hintsBought === 0) result.push('detectives');
  if (allFull('m3')) result.push('sleigh');
  if (allGifted(run)) result.push('powerup');
  return TITLE_PRIORITY.filter((b) => result.includes(b));
}

export function teamTitle(badgeIds: string[]): string {
  for (const id of TITLE_PRIORITY) if (badgeIds.includes(id)) return BADGES[id].title;
  return DEFAULT_TITLE;
}

/** Rescue meter (0–100): highest meterAfter of completed stations. */
export function rescueMeter(run: RunState): number {
  return STATIONS.filter((s) => run.completed.includes(s.id)).reduce((m, s) => Math.max(m, s.meterAfter ?? 0), 0);
}
