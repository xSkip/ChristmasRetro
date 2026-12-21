import { describe, expect, it } from 'vitest';
import { STATIONS } from '../src/content/content';
import {
  badges,
  maxPoints,
  meltBonus,
  rescueMeter,
  roundTo5,
  scoreRun,
  scoreStation,
  stationById,
  streakAchieved,
  teamTitle,
  timeLeftBonus,
  timeboxMs,
  timeboxProgress,
  timeboxRemainingMs,
} from '../src/game/scoring';
import { DEFAULT_SETTINGS, newRun } from '../src/game/state';
import { ELVES, Game, MIN } from './helpers';

const S = DEFAULT_SETTINGS;
const run = () => newRun('r', 'Team', ELVES, false, 0);

describe('melting snowman bonus (FA-43)', () => {
  it('keeps the full bonus inside the timebox', () => {
    expect(meltBonus(40, 13 * MIN, 13 * MIN, 2 * MIN)).toBe(40);
    expect(meltBonus(40, 5 * MIN, 13 * MIN, 2 * MIN)).toBe(40);
  });
  it('is at 50 % after 1 minute overrun with 2 minutes melt time', () => {
    expect(meltBonus(40, 14 * MIN, 13 * MIN, 2 * MIN)).toBe(20);
  });
  it('rounds to 5 and melts to 0', () => {
    expect(meltBonus(40, 13 * MIN + 30_000, 13 * MIN, 2 * MIN)).toBe(30);
    expect(meltBonus(30, 13 * MIN + 20_000, 13 * MIN, 2 * MIN)).toBe(25);
    expect(meltBonus(40, 15 * MIN, 13 * MIN, 2 * MIN)).toBe(0);
    expect(meltBonus(40, 30 * MIN, 13 * MIN, 2 * MIN)).toBe(0);
  });
  it('drops immediately with melt time 0', () => {
    expect(meltBonus(40, 13 * MIN + 1, 13 * MIN, 0)).toBe(0);
  });
  it('roundTo5', () => {
    expect(roundTo5(22)).toBe(20);
    expect(roundTo5(23)).toBe(25);
  });
});

describe('riddle time bonus (FA-64)', () => {
  it('gives 10 per full remaining minute', () => {
    expect(timeLeftBonus(3 * MIN + 40_000, 60)).toBe(30);
    expect(timeLeftBonus(6 * MIN, 60)).toBe(60);
    expect(timeLeftBonus(59_000, 60)).toBe(0);
    expect(timeLeftBonus(null, 60)).toBe(0);
  });
  it('is capped', () => {
    expect(timeLeftBonus(20 * MIN, 60)).toBe(60);
  });
});

describe('station scores', () => {
  it('counts manual keystones', () => {
    const r = run();
    r.keystones.m1 = { allWrote: true, bottleneck: true };
    r.timebox.m1 = 0;
    expect(scoreStation(r, stationById('m1'), S, 0).total).toBe(130);
  });

  it('uses the frozen timebox bonus', () => {
    const r = run();
    r.timebox.m2 = 25;
    expect(scoreStation(r, stationById('m2'), S, 0).total).toBe(25);
  });

  it('computes a live timebox bonus from the station clock while not frozen', () => {
    const r = run();
    r.stationClocks.m2 = { running: true, startedAt: 0, accMs: 0 };
    const box = timeboxMs(stationById('m2'), r.elves.length, S);
    expect(scoreStation(r, stationById('m2'), S, box).items.find((i) => i.keystone.id === 'timebox')!.points).toBe(40);
    expect(scoreStation(r, stationById('m2'), S, box + MIN).items.find((i) => i.keystone.id === 'timebox')!.points).toBe(20);
  });

  it('applies the power-up multiplier ×1.5 to mission 5 (FA-92)', () => {
    const r = run();
    const m5 = stationById('m5');
    r.keystones.m5 = Object.fromEntries(m5.keystones.filter((k) => k.kind === 'manual').map((k) => [k.id, true]));
    r.timebox.m5 = 40;
    expect(scoreStation(r, m5, S, 0).total).toBe(320);
    r.santa = { assignment: [1, 2, 3, 4, 0], given: [true, true, true, true, true] };
    const sc = scoreStation(r, m5, S, 0);
    expect(sc.multiplier).toBe(1.5);
    expect(sc.total).toBe(480);
  });

  it('rounds multiplied points up', () => {
    const r = run();
    r.keystones.m5 = { problem: true }; // 30 * 1.5 = 45
    r.timebox.m5 = 5; // 35 * 1.5 = 52.5 -> 53
    r.santa = { assignment: [1, 2, 3, 4, 0], given: [true, true, true, true, true] };
    expect(scoreStation(r, stationById('m5'), S, 0).total).toBe(53);
  });

  it('subtracts bought hints and adds riddle bonuses', () => {
    const r = run();
    r.riddle = { ...r.riddle, solved: true, remainingAtSolveMs: 2 * MIN + 5000, hintsBought: 2, bonusSolved: true };
    // 100 solved + 20 time + 50 bonus - 60 hints
    expect(scoreStation(r, stationById('riddle'), S, 0).total).toBe(110);
  });

  it('gives no time bonus when the riddle was not solved', () => {
    const r = run();
    r.riddle = { ...r.riddle, revealed: true, remainingAtSolveMs: 3 * MIN };
    expect(scoreStation(r, stationById('riddle'), S, 0).total).toBe(0);
  });
});

describe('totals, streak, badges, title', () => {
  function perfectRun() {
    const r = run();
    for (const st of STATIONS) {
      r.keystones[st.id] = Object.fromEntries(st.keystones.filter((k) => k.kind === 'manual').map((k) => [k.id, true]));
      const tb = st.keystones.find((k) => k.kind === 'timebox');
      if (tb) r.timebox[st.id] = tb.points;
    }
    r.riddle = { ...r.riddle, solved: true, remainingAtSolveMs: 6 * MIN, bonusActive: true, bonusSolved: true };
    r.santa = { assignment: [1, 2, 3, 4, 0], given: [true, true, true, true, true] };
    return r;
  }

  it('maximum is 1,920 gifts (docs/04 §5)', () => {
    expect(maxPoints()).toBe(1920);
  });

  it('a perfect run reaches the maximum', () => {
    expect(scoreRun(perfectRun(), S, 0).total).toBe(1920);
  });

  it('streak needs every timebox fully kept', () => {
    const r = perfectRun();
    expect(streakAchieved(r)).toBe(true);
    r.timebox.m3 = 35;
    expect(streakAchieved(r)).toBe(false);
    delete r.timebox.m3;
    expect(streakAchieved(r)).toBe(false);
  });

  it('awards all badges and the top title for a perfect run', () => {
    const b = badges(perfectRun(), S, 0);
    expect(b).toEqual(['masterplan', 'punctual', 'alliance', 'detectives', 'sleigh', 'powerup']);
    expect(teamTitle(b)).toBe('Die Rettungsplaner');
  });

  it('detectives badge requires solving without hints', () => {
    const r = perfectRun();
    r.riddle.hintsBought = 1;
    expect(badges(r, S, 0)).not.toContain('detectives');
  });

  it('alliance badge requires all per-person keystones', () => {
    const r = perfectRun();
    r.keystones.m2.thumbs = false;
    expect(badges(r, S, 0)).not.toContain('alliance');
  });

  it('falls back to the default title', () => {
    expect(teamTitle([])).toBe('Die Weihnachtsretter');
    expect(teamTitle(['powerup', 'detectives'])).toBe('Die Nordpol-Detektive');
    expect(badges(run(), S, 0)).toEqual([]);
  });

  it('rescue meter follows completed stations', () => {
    const r = run();
    expect(rescueMeter(r)).toBe(0);
    r.completed = ['intro'];
    expect(rescueMeter(r)).toBe(10);
    r.completed = ['intro', 'riddle', 'm1', 'm2', 'm3', 'surprise', 'm4'];
    expect(rescueMeter(r)).toBe(80);
    r.completed.push('m5');
    expect(rescueMeter(r)).toBe(100);
  });
});

describe('sun progress and remaining mission time', () => {
  it('follows the mission clock and freezes in the check', () => {
    const g = new Game().newRun('Team', ELVES.slice(0, 4)).do({ type: 'START' }).goTo('m2', 'work');
    const m2 = stationById('m2'); // 9 min timebox for up to 4 people
    const S0 = g.state.settings;
    expect(timeboxMs(m2)).toBe(9 * MIN);
    expect(timeboxProgress(g.run, m2, S0, g.now)).toBe(0);
    expect(timeboxRemainingMs(g.run, m2, S0, g.now)).toBe(9 * MIN);
    g.wait(3 * MIN);
    expect(timeboxProgress(g.run, m2, S0, g.now)).toBeCloseTo(1 / 3);
    expect(timeboxRemainingMs(g.run, m2, S0, g.now)).toBe(6 * MIN);
    g.wait(7 * MIN);
    expect(timeboxProgress(g.run, m2, S0, g.now)).toBe(1);
    expect(timeboxRemainingMs(g.run, m2, S0, g.now)).toBe(-1 * MIN);
    g.goTo('m2', 'check');
    const frozen = timeboxRemainingMs(g.run, m2, S0, g.now);
    g.wait(5 * MIN);
    expect(timeboxRemainingMs(g.run, m2, S0, g.now)).toBe(frozen);
  });

  it('is zero before a mission has started', () => {
    const run = newRun('r', 'Team', ELVES, false, 0);
    expect(timeboxProgress(run, stationById('m1'), S, 0)).toBe(0);
    expect(timeboxRemainingMs(run, stationById('m1'), S, 0)).toBe(14 * MIN); // 5 people: +30 s on 2 round-robin steps
  });
});
