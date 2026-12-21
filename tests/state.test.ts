import { describe, expect, it } from 'vitest';
import { STATIONS } from '../src/content/content';
import { elapsed } from '../src/game/clock';
import { rescueMeter, scoreRun } from '../src/game/scoring';
import { bonusRiddleAvailable, UNDO_LIMIT } from '../src/game/state';
import { ELVES, Game, MIN } from './helpers';

describe('run lifecycle and navigation', () => {
  it('creates a run that waits for the start', () => {
    const g = new Game().newRun();
    expect(g.run.startedAt).toBeNull();
    expect(g.station.id).toBe('intro');
    g.do({ type: 'NEXT' });
    expect(g.run.startedAt).toBe(g.now);
    expect(g.run.phase).toBe('briefing');
  });

  it('walks briefing → work steps → check → reward → next station', () => {
    const g = new Game().newRun().do({ type: 'START' });
    const phases: string[] = [];
    for (let i = 0; i < 8; i++) {
      phases.push(`${g.station.id}:${g.run.phase}:${g.run.stepIndex}`);
      g.do({ type: 'NEXT' });
    }
    expect(phases).toEqual([
      'intro:briefing:0',
      'intro:work:0',
      'intro:work:1',
      'intro:work:2',
      'intro:work:3',
      'intro:check:3',
      'intro:reward:3',
      'riddle:briefing:0',
    ]);
    expect(g.run.completed).toEqual(['intro']);
    expect(rescueMeter(g.run)).toBe(10);
  });

  it('PREV walks back, including into the previous station', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('riddle', 'briefing');
    g.do({ type: 'PREV' });
    expect(g.station.id).toBe('intro');
    expect(g.run.phase).toBe('reward');
    g.do({ type: 'PREV' }, { type: 'PREV' });
    expect(g.run.phase).toBe('work');
    expect(g.run.stepIndex).toBe(3);
  });

  it('the finale has only steps and stops at the end', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('finale', 'work');
    for (let i = 0; i < 10; i++) g.do({ type: 'NEXT' });
    expect(g.station.id).toBe('finale');
    expect(g.run.stepIndex).toBe(STATIONS.at(-1)!.steps.length - 1);
  });

  it('GOTO jumps to a station and keeps points', () => {
    const g = new Game().newRun().do({ type: 'START' }).check('intro', 'accepted');
    g.do({ type: 'GOTO', stationIndex: STATIONS.findIndex((s) => s.id === 'm3') });
    // unplayed stations earn no timebox bonus
    expect(g.station.id).toBe('m3');
    expect(g.run.phase).toBe('briefing');
    expect(scoreRun(g.run, g.state.settings, g.now).total).toBe(50);
    g.do({ type: 'GOTO', stationIndex: 99 });
    expect(g.station.id).toBe('m3');
  });
});

describe('timers and timebox (FA-40..45)', () => {
  it('starts the work clock automatically and freezes the bonus at the check', () => {
    const g = new Game().newRun('Team Rudolph', ELVES.slice(0, 4)).do({ type: 'START' }).goTo('m1', 'work');
    expect(g.run.stationClocks.m1.running).toBe(true);
    g.wait(13 * MIN + 30_000).goTo('m1', 'check');
    expect(g.run.timebox.m1).toBe(30);
    g.wait(10 * MIN); // time in check does not melt anything
    expect(g.run.timebox.m1).toBe(30);
  });

  it('pauses do not count as overrun (FA-45)', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('m2', 'work');
    g.wait(5 * MIN).do({ type: 'TOGGLE_TIMER' });
    g.wait(20 * MIN).do({ type: 'TOGGLE_TIMER' });
    g.wait(4 * MIN).goTo('m2', 'check');
    expect(g.run.timebox.m2).toBe(40);
  });

  it('step clock resets per step, station clock continues', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('m1', 'work');
    g.wait(2 * MIN).do({ type: 'NEXT' });
    expect(g.run.stepIndex).toBe(1);
    expect(elapsed(g.run.stepClock, g.now)).toBe(0);
    expect(elapsed(g.run.stationClocks.m1, g.now)).toBe(2 * MIN);
  });

  it('a paused clock stays paused on the next step', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('m1', 'work');
    g.do({ type: 'TOGGLE_TIMER' }).do({ type: 'NEXT' });
    expect(g.run.stepClock.running).toBe(false);
    g.do({ type: 'TOGGLE_TIMER' });
    expect(g.run.stepClock.running).toBe(true);
    expect(g.run.stationClocks.m1.running).toBe(true);
  });

  it('going back from the check unfreezes the bonus', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('m1', 'check');
    expect('m1' in g.run.timebox).toBe(true);
    g.do({ type: 'PREV' });
    expect('m1' in g.run.timebox).toBe(false);
    expect(g.run.phase).toBe('work');
  });

  it('timer toggle outside work does nothing, step reset restarts the step clock', () => {
    const g = new Game().newRun().do({ type: 'START' });
    const before = g.state;
    g.do({ type: 'TOGGLE_TIMER' });
    expect(g.state).toBe(before);
    g.goTo('m1', 'work').wait(MIN).do({ type: 'RESET_STEP_TIMER' });
    expect(elapsed(g.run.stepClock, g.now)).toBe(0);
    expect(g.run.stepClock.running).toBe(true);
  });
});

describe('riddle (FA-60..65)', () => {
  const toQuestions = () => new Game().newRun().do({ type: 'START' }).goTo('riddle', 'work').do({ type: 'NEXT' });

  it('freezes the remaining time when solved', () => {
    const g = toQuestions().wait(2 * MIN + 20_000).do({ type: 'RIDDLE_SOLVED' });
    expect(g.run.riddle.remainingAtSolveMs).toBe(3 * MIN + 40_000);
    expect(scoreRun(g.run, g.state.settings, g.now).stations.find((s) => s.stationId === 'riddle')!.total).toBe(130);
  });

  it('allows at most two hints and none after solving', () => {
    const g = toQuestions().do({ type: 'BUY_HINT' }, { type: 'BUY_HINT' }, { type: 'BUY_HINT' });
    expect(g.run.riddle.hintsBought).toBe(2);
    const h = toQuestions().do({ type: 'RIDDLE_SOLVED' }, { type: 'BUY_HINT' });
    expect(h.run.riddle.hintsBought).toBe(0);
  });

  it('offers the bonus riddle only with ≥ 2 minutes left', () => {
    const fast = toQuestions().wait(4 * MIN).do({ type: 'RIDDLE_SOLVED' });
    expect(bonusRiddleAvailable(fast.run, fast.state.settings)).toBe(true);
    const slow = toQuestions().wait(4 * MIN + 1000).do({ type: 'RIDDLE_SOLVED' });
    expect(slow.run.riddle.remainingAtSolveMs).toBe(MIN + 59_000);
    expect(bonusRiddleAvailable(slow.run, slow.state.settings)).toBe(false);
    slow.do({ type: 'START_BONUS' });
    expect(slow.run.riddle.bonusActive).toBe(false);
  });

  it('bonus solved adds 50 and keeps the time bonus', () => {
    const g = toQuestions().wait(MIN).do({ type: 'RIDDLE_SOLVED' }, { type: 'START_BONUS' });
    g.wait(3 * MIN).do({ type: 'BONUS_SOLVED' });
    const riddle = scoreRun(g.run, g.state.settings, g.now).stations.find((s) => s.stationId === 'riddle')!;
    expect(riddle.total).toBe(100 + 50 + 50);
  });

  it('reveal ends the riddle without points', () => {
    const g = toQuestions().do({ type: 'RIDDLE_REVEAL' }, { type: 'RIDDLE_SOLVED' }, { type: 'START_BONUS' });
    expect(g.run.riddle.solved).toBe(false);
    expect(g.run.riddle.bonusActive).toBe(false);
  });

  it('bonus reveal and solved are exclusive', () => {
    const g = toQuestions().do({ type: 'RIDDLE_SOLVED' }, { type: 'START_BONUS' }, { type: 'BONUS_REVEAL' }, { type: 'BONUS_SOLVED' });
    expect(g.run.riddle.bonusSolved).toBe(false);
  });
});

describe('surprise card and secret santa', () => {
  it('skipping the surprise card goes to M4 without points or meter change (FA-71)', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('surprise', 'briefing');
    const meter = rescueMeter(g.run);
    g.do({ type: 'SKIP_STATION' });
    expect(g.station.id).toBe('m4');
    expect(g.run.skipped).toContain('surprise');
    expect(rescueMeter(g.run)).toBe(meter);
  });

  it('skip is ignored outside the surprise station', () => {
    const g = new Game().newRun().do({ type: 'START' });
    const before = g.state;
    g.do({ type: 'SKIP_STATION' });
    expect(g.state).toBe(before);
  });

  it('power-up activates when every handover is done (FA-84)', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('m4', 'work');
    g.do({ type: 'DRAW_SANTA', assignment: [1, 2, 3, 4, 0] });
    for (let i = 0; i < 4; i++) g.do({ type: 'TOGGLE_GIVEN', giver: i });
    let m4 = scoreRun(g.run, g.state.settings, g.now).stations.find((s) => s.stationId === 'm4')!;
    expect(m4.items.find((i) => i.keystone.id === 'allGifted')!.points).toBe(0);
    g.do({ type: 'TOGGLE_GIVEN', giver: 4 });
    m4 = scoreRun(g.run, g.state.settings, g.now).stations.find((s) => s.stationId === 'm4')!;
    expect(m4.items.find((i) => i.keystone.id === 'allGifted')!.points).toBe(80);
  });

  it('changing the elves resets the draw', () => {
    const g = new Game().newRun().do({ type: 'DRAW_SANTA', assignment: [1, 2, 3, 4, 0] }, { type: 'ALL_GIVEN' });
    g.do({ type: 'SET_ELVES', elves: ['A', 'B', 'C'] });
    expect(g.run.santa.assignment).toBeNull();
  });

  it('only manual keystones can be toggled', () => {
    const g = new Game().newRun();
    const before = g.state;
    g.check('m1', 'timebox').check('m4', 'allGifted').check('nope', 'x');
    expect(g.state).toBe(before);
  });
});

describe('finale, history and ranking data', () => {
  it('stores the run in the history when the ranking step is reached', () => {
    const g = new Game().newRun().do({ type: 'START' }).check('intro', 'accepted').goTo('finale', 'work');
    expect(g.state.history).toHaveLength(0);
    g.do({ type: 'NEXT' }); // checkout
    g.check('finale', 'checkout');
    g.do({ type: 'NEXT' }, { type: 'NEXT' }); // summary, ranking
    expect(g.run.finishedAt).not.toBeNull();
    expect(g.state.history).toHaveLength(1);
    // 50 accepted + 50 checkout + 190 timeboxes (instant) + 100 streak
    expect(g.state.history[0].total).toBe(390);
    expect(g.state.history[0].badges).toContain('punctual');
    g.do({ type: 'REVEAL_RANKING' });
    expect(g.run.rankingRevealAt).toBe(g.now);
  });

  it('"next" on the ranking step reveals the ranking before moving on', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('finale', 'work');
    g.do({ type: 'NEXT' }, { type: 'NEXT' }, { type: 'NEXT' }); // checkout, summary, ranking
    const step = g.run.stepIndex;
    expect(g.run.rankingRevealAt).toBeNull();
    g.do({ type: 'NEXT' });
    expect(g.run.rankingRevealAt).toBe(g.now);
    expect(g.run.stepIndex).toBe(step);
    g.do({ type: 'NEXT' });
    expect(g.run.stepIndex).toBe(step + 1);
  });

  it('keeps the history entry in sync with later corrections and undo', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('finale', 'work');
    g.do({ type: 'NEXT' }, { type: 'NEXT' }, { type: 'NEXT' });
    const base = g.state.history[0].total;
    g.check('intro', 'accepted');
    expect(g.state.history[0].total).toBe(base + 50);
    g.do({ type: 'UNDO' });
    expect(g.state.history[0].total).toBe(base);
  });

  it('admin actions: rename, trial, follow-up, delete', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('finale', 'work').do({ type: 'REVEAL_RANKING' });
    g.do({ type: 'RENAME_ENTRY', id: 'run-1', teamName: 'Neu' });
    expect(g.state.history[0].teamName).toBe('Neu');
    expect(g.run.teamName).toBe('Neu');
    g.do({ type: 'TOGGLE_TRIAL', id: 'run-1' });
    expect(g.state.history[0].isTrial).toBe(true);
    g.check('intro', 'accepted'); // sync must keep the admin flag
    expect(g.state.history[0].isTrial).toBe(true);
    g.do({ type: 'TOGGLE_FOLLOWUP', id: 'run-1' });
    expect(g.state.history[0].followUpDone).toBe(true);
    g.do({ type: 'DELETE_ENTRY', id: 'run-1' });
    expect(g.state.history).toHaveLength(0);
  });
});

describe('undo (FA-22)', () => {
  it('undoes keystones, hints and navigation', () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('riddle', 'work').do({ type: 'NEXT' });
    g.do({ type: 'BUY_HINT' });
    g.do({ type: 'UNDO' });
    expect(g.run.riddle.hintsBought).toBe(0);
    g.do({ type: 'NEXT' });
    expect(g.run.phase).toBe('check');
    g.do({ type: 'UNDO' });
    expect(g.run.phase).toBe('work');
  });

  it('keeps at most the configured number of steps and ignores empty undo', () => {
    const g = new Game().newRun();
    const empty = g.state;
    g.do({ type: 'UNDO' });
    expect(g.state).toBe(empty);
    for (let i = 0; i < UNDO_LIMIT + 10; i++) g.check('m1', 'allWrote');
    expect(g.state.undo).toHaveLength(UNDO_LIMIT);
  });

  it('abort and new run clear the undo stack', () => {
    const g = new Game().newRun().check('m1', 'allWrote');
    g.do({ type: 'ABORT_RUN' });
    expect(g.state.current).toBeNull();
    expect(g.state.undo).toHaveLength(0);
    g.do({ type: 'NEXT' }); // no run: ignored
    expect(g.state.current).toBeNull();
  });
});

describe('settings', () => {
  it('melt time setting changes the bonus', () => {
    const g = new Game().do({ type: 'UPDATE_SETTINGS', patch: { meltMinutes: 4 } }).newRun('Team Rudolph', ELVES.slice(0, 4)).do({ type: 'START' });
    g.goTo('m1', 'work').wait(14 * MIN).goTo('m1', 'check');
    expect(g.run.timebox.m1).toBe(30); // 1 of 4 minutes melted
  });
});

describe('step clocks survive navigation (riddle back-step fix)', () => {
  const toQuestions = () => new Game().newRun().do({ type: 'START' }).goTo('riddle', 'work').do({ type: 'NEXT' });

  it('going back and forth resumes the question clock instead of restarting it', () => {
    const g = toQuestions().wait(2 * MIN).do({ type: 'PREV' }).wait(30_000).do({ type: 'NEXT' }, { type: 'TOGGLE_TIMER' }).wait(MIN);
    expect(elapsed(g.run.stepClock, g.now)).toBe(3 * MIN);
    g.do({ type: 'RIDDLE_SOLVED' });
    expect(g.run.riddle.remainingAtSolveMs).toBe(3 * MIN);
  });

  it('solving in the check counts the real remaining question time', () => {
    const g = toQuestions().wait(4 * MIN).goTo('riddle', 'check').wait(5 * MIN).do({ type: 'RIDDLE_SOLVED' });
    expect(g.run.riddle.solved).toBe(true);
    expect(g.run.riddle.remainingAtSolveMs).toBe(2 * MIN);
  });

  it('old saved runs without step clocks still work', () => {
    const g = toQuestions();
    delete g.state.current!.stepClocks;
    g.wait(MIN).do({ type: 'PREV' }, { type: 'NEXT' });
    expect(g.run.stepClocks?.['riddle:questions']).toBeTruthy();
  });
});

describe('admin corrections', () => {
  const finished = () => {
    const g = new Game().newRun().do({ type: 'START' }).goTo('finale', 'work');
    while (g.run.finishedAt === null) g.do({ type: 'NEXT' });
    return g;
  };

  it('adds and removes ± corrections with reason; they survive later run updates', () => {
    const g = finished();
    const base = g.state.history[0].total;
    g.do({ type: 'ADD_CORRECTION', id: 'run-1', points: -60, reason: 'Rätsel irrtümlich gewertet' });
    expect(g.state.history[0].corrections).toEqual([{ points: -60, reason: 'Rätsel irrtümlich gewertet', at: g.now }]);
    g.do({ type: 'NEXT' }); // run keeps syncing into the history
    expect(g.state.history[0].corrections?.length).toBe(1);
    expect(g.state.history[0].total).toBe(base);
    g.do({ type: 'REMOVE_CORRECTION', id: 'run-1', index: 0 });
    expect(g.state.history[0].corrections).toEqual([]);
  });

  it('ignores zero or invalid corrections', () => {
    const g = finished();
    g.do({ type: 'ADD_CORRECTION', id: 'run-1', points: 0, reason: 'x' }, { type: 'ADD_CORRECTION', id: 'run-1', points: Number.NaN, reason: 'x' });
    expect(g.state.history[0].corrections).toBeUndefined();
  });
});

describe('team-size adjusted timeboxes', () => {
  it('larger teams get +30 s per person above 4 on round-robin steps', () => {
    const eight = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const g = new Game().newRun('Big', eight).do({ type: 'START' }).goTo('m1', 'work');
    // m1: 13 min + 2 round-robin steps × 4 extra people × 30 s = 17 min
    g.wait(17 * MIN).goTo('m1', 'check');
    expect(g.run.timebox.m1).toBe(40);
  });

  it('can be switched off in the settings', () => {
    const eight = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const g = new Game().do({ type: 'UPDATE_SETTINGS', patch: { extraSecondsPerPerson: 0 } }).newRun('Big', eight).do({ type: 'START' });
    g.goTo('m1', 'work').wait(14 * MIN).goTo('m1', 'check');
    expect(g.run.timebox.m1).toBe(20);
  });
});
