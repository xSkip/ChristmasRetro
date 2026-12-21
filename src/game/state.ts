import { MAX_HINTS, STATIONS } from '../content/content';
import { elapsed, newClock, pause, start } from './clock';
import { badges, MINUTE, questionStepMs, scoreRun, stationById, teamTitle, timeboxBonus } from './scoring';
import type { AppState, HistoryEntry, Phase, RunState, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  volume: 0.8,
  sfx: true,
  voice: true,
  meltMinutes: 2,
  bonusRiddleThresholdMinutes: 2,
  followUpBonus: 150,
  extraSecondsPerPerson: 30,
};

export const UNDO_LIMIT = 50;

export function initialState(): AppState {
  return { version: 1, settings: { ...DEFAULT_SETTINGS }, current: null, history: [], undo: [] };
}

export type Action =
  | { type: 'NEW_RUN'; id: string; teamName: string; elves: string[]; isTrial: boolean }
  | { type: 'START' }
  | { type: 'SET_TEAM'; teamName: string }
  | { type: 'SET_ELVES'; elves: string[] }
  | { type: 'NEXT' }
  | { type: 'PREV' }
  | { type: 'GOTO'; stationIndex: number }
  | { type: 'TOGGLE_TIMER' }
  | { type: 'RESET_STEP_TIMER' }
  | { type: 'TOGGLE_KEYSTONE'; stationId: string; keystoneId: string }
  | { type: 'BUY_HINT' }
  | { type: 'RIDDLE_SOLVED' }
  | { type: 'RIDDLE_REVEAL' }
  | { type: 'START_BONUS' }
  | { type: 'BONUS_SOLVED' }
  | { type: 'BONUS_REVEAL' }
  | { type: 'DRAW_CARD'; index: number }
  | { type: 'SKIP_STATION' }
  | { type: 'DRAW_SANTA'; assignment: number[] }
  | { type: 'TOGGLE_GIVEN'; giver: number }
  | { type: 'ALL_GIVEN' }
  | { type: 'REVEAL_RANKING' }
  | { type: 'UNDO' }
  | { type: 'ABORT_RUN' }
  | { type: 'UPDATE_SETTINGS'; patch: Partial<Settings> }
  | { type: 'DELETE_ENTRY'; id: string }
  | { type: 'RENAME_ENTRY'; id: string; teamName: string }
  | { type: 'TOGGLE_TRIAL'; id: string }
  | { type: 'TOGGLE_FOLLOWUP'; id: string }
  | { type: 'ADD_CORRECTION'; id: string; points: number; reason: string }
  | { type: 'REMOVE_CORRECTION'; id: string; index: number }
  | { type: 'REPLACE_STATE'; state: AppState };

export function newRun(id: string, teamName: string, elves: string[], isTrial: boolean, now: number): RunState {
  return {
    id,
    teamName: teamName.trim(),
    elves: elves.map((e) => e.trim()).filter(Boolean),
    isTrial,
    createdAt: now,
    startedAt: null,
    stationIndex: 0,
    phase: 'briefing',
    stepIndex: 0,
    stepClock: newClock(),
    stationClocks: {},
    stationEnteredAt: {},
    completed: [],
    skipped: [],
    keystones: {},
    timebox: {},
    riddle: {
      hintsBought: 0,
      solved: false,
      revealed: false,
      remainingAtSolveMs: null,
      bonusActive: false,
      bonusSolved: false,
      bonusRevealed: false,
    },
    santa: { assignment: null, given: [] },
    surpriseCard: null,
    rankingRevealAt: null,
    finishedAt: null,
  };
}

export const currentStation = (run: RunState) => STATIONS[run.stationIndex];
export const isFinale = (run: RunState) => currentStation(run).kind === 'finale';

function phasesOf(run: RunState): Phase[] {
  return isFinale(run) ? ['work'] : ['briefing', 'work', 'check', 'reward'];
}

// ---------- clock helpers ----------

function stationClock(run: RunState) {
  return run.stationClocks[currentStation(run).id] ?? newClock();
}

function withStationClock(run: RunState, clock: RunState['stepClock']): RunState {
  return { ...run, stationClocks: { ...run.stationClocks, [currentStation(run).id]: clock } };
}

function pauseAll(run: RunState, now: number): RunState {
  const id = currentStation(run).id;
  const clocks = run.stationClocks[id] ? { ...run.stationClocks, [id]: pause(run.stationClocks[id], now) } : run.stationClocks;
  return { ...run, stationClocks: clocks, stepClock: pause(run.stepClock, now) };
}

const stepKey = (stationId: string, stepId: string) => `${stationId}:${stepId}`;

/** Remembers the (paused) clock of the current work step, so returning to it resumes instead of restarting. */
function stashStep(run: RunState, now: number): RunState {
  if (run.phase !== 'work' || run.startedAt === null) return run;
  const st = currentStation(run);
  const step = st.steps[run.stepIndex];
  if (!step) return run;
  return { ...run, stepClocks: { ...(run.stepClocks ?? {}), [stepKey(st.id, step.id)]: pause(run.stepClock, now) } };
}

/** Elapsed time of a step: live if it is the current work step, otherwise the remembered clock. */
export function stepElapsedMs(run: RunState, stationId: string, stepId: string, now: number): number {
  const st = currentStation(run);
  if (run.phase === 'work' && st.id === stationId && st.steps[run.stepIndex]?.id === stepId) return elapsed(run.stepClock, now);
  const c = run.stepClocks?.[stepKey(stationId, stepId)];
  return c ? elapsed(c, now) : 0;
}

/** Remaining riddle question time (never negative). */
export function questionRemainingMs(run: RunState, now: number): number {
  return Math.max(0, questionStepMs() - stepElapsedMs(run, 'riddle', 'questions', now));
}

function enterWorkStep(run: RunState, stepIndex: number, now: number, autoStart: boolean): RunState {
  const sc = stationClock(run);
  const running = autoStart || sc.running;
  const step = currentStation(run).steps[stepIndex];
  const stored = (step && run.stepClocks?.[stepKey(currentStation(run).id, step.id)]) || newClock();
  const next = { ...run, phase: 'work' as Phase, stepIndex, stepClock: running ? start(stored, now) : pause(stored, now) };
  return withStationClock(next, running ? start(sc, now) : sc);
}

function enterStation(run: RunState, index: number, now: number): RunState {
  let r = pauseAll(stashStep(run, now), now);
  r = { ...r, stationIndex: index, stepIndex: 0, stepClock: newClock() };
  const st = STATIONS[index];
  r = { ...r, stationEnteredAt: { ...r.stationEnteredAt, [st.id]: r.stationEnteredAt[st.id] ?? now } };
  if (st.kind === 'finale') return enterWorkStep({ ...r, phase: 'work' }, 0, now, true);
  return { ...r, phase: 'briefing' };
}

function freezeTimebox(run: RunState, settings: Settings, now: number): RunState {
  const st = currentStation(run);
  if (!st.keystones.some((k) => k.kind === 'timebox') || st.id in run.timebox) return run;
  return { ...run, timebox: { ...run.timebox, [st.id]: timeboxBonus(run, st, settings, now) } };
}

function markCompleted(run: RunState): RunState {
  const id = currentStation(run).id;
  return run.completed.includes(id) ? run : { ...run, completed: [...run.completed, id] };
}

// ---------- navigation ----------

function next(run: RunState, settings: Settings, now: number): RunState {
  if (run.startedAt === null) return start_(run, now);
  run = stashStep(run, now);
  const st = currentStation(run);
  const phases = phasesOf(run);
  if (run.phase === 'work' && run.stepIndex < st.steps.length - 1) {
    return enterWorkStep(run, run.stepIndex + 1, now, false);
  }
  const pi = phases.indexOf(run.phase);
  if (pi < phases.length - 1) {
    const target = phases[pi + 1];
    if (target === 'work') return enterWorkStep(run, 0, now, true);
    if (target === 'check') return { ...freezeTimebox(pauseAll(run, now), settings, now), phase: 'check' };
    if (target === 'reward') return { ...markCompleted(run), phase: 'reward' };
  }
  if (run.stationIndex < STATIONS.length - 1) return enterStation(run, run.stationIndex + 1, now);
  return run;
}

function prev(run: RunState, now: number): RunState {
  if (run.startedAt === null) return run;
  run = stashStep(run, now);
  const st = currentStation(run);
  const phases = phasesOf(run);
  if (run.phase === 'work' && run.stepIndex > 0) {
    return enterWorkStep(pauseAll(run, now), run.stepIndex - 1, now, false);
  }
  const pi = phases.indexOf(run.phase);
  if (pi > 0) {
    const target = phases[pi - 1];
    if (target === 'work') {
      // back from check: unfreeze the bonus, clocks stay paused
      const timebox = { ...run.timebox };
      delete timebox[st.id];
      return enterWorkStep({ ...run, timebox }, st.steps.length - 1, now, false);
    }
    return { ...pauseAll(run, now), phase: target };
  }
  if (run.stationIndex > 0) {
    const r = pauseAll(run, now);
    const prevIndex = run.stationIndex - 1;
    const prevSt = STATIONS[prevIndex];
    return { ...r, stationIndex: prevIndex, phase: prevSt.kind === 'finale' ? 'work' : 'reward', stepIndex: 0, stepClock: newClock() };
  }
  return run;
}

function start_(run: RunState, now: number): RunState {
  const st = STATIONS[0];
  return { ...run, startedAt: now, stationEnteredAt: { ...run.stationEnteredAt, [st.id]: now } };
}

// ---------- history ----------

export function toHistoryEntry(run: RunState, settings: Settings, now: number, previous?: HistoryEntry): HistoryEntry {
  const score = scoreRun(run, settings, now);
  const b = badges(run, settings, now);
  return {
    id: run.id,
    teamName: run.teamName,
    elves: run.elves,
    title: teamTitle(b),
    badges: b,
    total: score.total,
    stationTotals: Object.fromEntries(score.stations.map((s) => [s.stationId, s.total])),
    finishedAt: run.finishedAt ?? now,
    isTrial: previous?.isTrial ?? run.isTrial,
    followUpDone: previous?.followUpDone ?? false,
    ...(previous?.corrections?.length ? { corrections: previous.corrections } : {}),
  };
}

function syncHistory(state: AppState, now: number): AppState {
  const run = state.current;
  if (!run || run.finishedAt === null) return state;
  const prevEntry = state.history.find((h) => h.id === run.id);
  const entry = toHistoryEntry(run, state.settings, now, prevEntry);
  const history = prevEntry ? state.history.map((h) => (h.id === run.id ? entry : h)) : [...state.history, entry];
  return { ...state, history };
}

const rankingStepIndex = () => stationById('finale').steps.findIndex((s) => s.id === 'ranking');

// ---------- reducer ----------

function reduceRun(run: RunState, action: Action, settings: Settings, now: number): RunState {
  switch (action.type) {
    case 'START':
      return run.startedAt === null ? start_(run, now) : run;
    case 'SET_TEAM':
      return { ...run, teamName: action.teamName };
    case 'SET_ELVES':
      return { ...run, elves: action.elves, santa: { assignment: null, given: [] } };
    case 'NEXT': {
      // On the ranking step, the first "next" reveals the ranking instead of skipping it.
      if (isFinale(run) && run.stepIndex === rankingStepIndex() && run.rankingRevealAt === null)
        return { ...run, rankingRevealAt: now, finishedAt: run.finishedAt ?? now };
      const r = next(run, settings, now);
      if (isFinale(r) && r.stepIndex >= rankingStepIndex() && r.finishedAt === null) return { ...r, finishedAt: now };
      return r;
    }
    case 'PREV':
      return prev(run, now);
    case 'GOTO': {
      if (action.stationIndex < 0 || action.stationIndex >= STATIONS.length) return run;
      const r = run.startedAt === null ? start_(run, now) : run;
      return enterStation(r, action.stationIndex, now);
    }
    case 'TOGGLE_TIMER': {
      if (run.phase !== 'work') return run;
      const sc = stationClock(run);
      if (sc.running) return pauseAll(run, now);
      return withStationClock({ ...run, stepClock: start(run.stepClock, now) }, start(sc, now));
    }
    case 'RESET_STEP_TIMER': {
      const running = run.stepClock.running;
      return { ...run, stepClock: running ? start(newClock(), now) : newClock() };
    }
    case 'TOGGLE_KEYSTONE': {
      const st = STATIONS.find((s) => s.id === action.stationId);
      const ks = st?.keystones.find((k) => k.id === action.keystoneId);
      if (!st || !ks || ks.kind !== 'manual') return run;
      const cur = run.keystones[st.id] ?? {};
      return { ...run, keystones: { ...run.keystones, [st.id]: { ...cur, [ks.id]: !cur[ks.id] } } };
    }
    case 'BUY_HINT':
      if (run.riddle.solved || run.riddle.revealed || run.riddle.hintsBought >= MAX_HINTS) return run;
      return { ...run, riddle: { ...run.riddle, hintsBought: run.riddle.hintsBought + 1 } };
    case 'RIDDLE_SOLVED': {
      if (run.riddle.solved || run.riddle.revealed) return run;
      return { ...run, riddle: { ...run.riddle, solved: true, remainingAtSolveMs: questionRemainingMs(run, now) } };
    }
    case 'RIDDLE_REVEAL':
      if (run.riddle.solved) return run;
      return { ...run, riddle: { ...run.riddle, revealed: true } };
    case 'START_BONUS':
      if (!bonusRiddleAvailable(run, settings) || run.riddle.bonusActive) return run;
      return { ...run, riddle: { ...run.riddle, bonusActive: true } };
    case 'BONUS_SOLVED':
      if (!run.riddle.bonusActive || run.riddle.bonusRevealed) return run;
      return { ...run, riddle: { ...run.riddle, bonusSolved: true } };
    case 'BONUS_REVEAL':
      if (!run.riddle.bonusActive || run.riddle.bonusSolved) return run;
      return { ...run, riddle: { ...run.riddle, bonusRevealed: true } };
    case 'DRAW_CARD':
      return { ...run, surpriseCard: action.index };
    case 'SKIP_STATION': {
      const st = currentStation(run);
      if (st.kind !== 'surprise') return run;
      const r = { ...run, skipped: run.skipped.includes(st.id) ? run.skipped : [...run.skipped, st.id] };
      return enterStation(r, run.stationIndex + 1, now);
    }
    case 'DRAW_SANTA':
      return { ...run, santa: { assignment: action.assignment, given: action.assignment.map(() => false) } };
    case 'TOGGLE_GIVEN': {
      if (!run.santa.assignment) return run;
      const given = run.santa.given.map((g, i) => (i === action.giver ? !g : g));
      return { ...run, santa: { ...run.santa, given } };
    }
    case 'ALL_GIVEN':
      if (!run.santa.assignment) return run;
      return { ...run, santa: { ...run.santa, given: run.santa.given.map(() => true) } };
    case 'REVEAL_RANKING':
      return { ...run, rankingRevealAt: now, finishedAt: run.finishedAt ?? now };
    default:
      return run;
  }
}

export function bonusRiddleAvailable(run: RunState, settings: Settings): boolean {
  return (
    run.riddle.solved &&
    run.riddle.remainingAtSolveMs !== null &&
    run.riddle.remainingAtSolveMs >= settings.bonusRiddleThresholdMinutes * MINUTE
  );
}

const NO_UNDO = new Set<Action['type']>(['UNDO', 'NEW_RUN', 'ABORT_RUN', 'UPDATE_SETTINGS', 'DELETE_ENTRY', 'RENAME_ENTRY', 'TOGGLE_TRIAL', 'TOGGLE_FOLLOWUP', 'ADD_CORRECTION', 'REMOVE_CORRECTION', 'REPLACE_STATE']);

export function reducer(state: AppState, action: Action, now: number): AppState {
  switch (action.type) {
    case 'NEW_RUN':
      return { ...state, current: newRun(action.id, action.teamName, action.elves, action.isTrial, now), undo: [] };
    case 'ABORT_RUN':
      return { ...state, current: null, undo: [] };
    case 'UNDO': {
      if (!state.undo.length) return state;
      const undo = state.undo.slice(0, -1);
      return syncHistory({ ...state, current: state.undo[state.undo.length - 1], undo }, now);
    }
    case 'UPDATE_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'DELETE_ENTRY':
      return { ...state, history: state.history.filter((h) => h.id !== action.id) };
    case 'RENAME_ENTRY':
      return {
        ...state,
        history: state.history.map((h) => (h.id === action.id ? { ...h, teamName: action.teamName } : h)),
        current: state.current?.id === action.id ? { ...state.current, teamName: action.teamName } : state.current,
      };
    case 'TOGGLE_TRIAL':
      return {
        ...state,
        history: state.history.map((h) => (h.id === action.id ? { ...h, isTrial: !h.isTrial } : h)),
        current: state.current?.id === action.id ? { ...state.current, isTrial: !state.current.isTrial } : state.current,
      };
    case 'TOGGLE_FOLLOWUP':
      return { ...state, history: state.history.map((h) => (h.id === action.id ? { ...h, followUpDone: !h.followUpDone } : h)) };
    case 'ADD_CORRECTION': {
      if (!Number.isFinite(action.points) || action.points === 0) return state;
      const c = { points: Math.round(action.points), reason: action.reason.trim(), at: now };
      return { ...state, history: state.history.map((h) => (h.id === action.id ? { ...h, corrections: [...(h.corrections ?? []), c] } : h)) };
    }
    case 'REMOVE_CORRECTION':
      return {
        ...state,
        history: state.history.map((h) => (h.id === action.id ? { ...h, corrections: (h.corrections ?? []).filter((_, i) => i !== action.index) } : h)),
      };
    case 'REPLACE_STATE':
      return action.state;
  }
  if (!state.current) return state;
  const nextRun = reduceRun(state.current, action, state.settings, now);
  if (nextRun === state.current) return state;
  const undo = NO_UNDO.has(action.type) ? state.undo : [...state.undo, state.current].slice(-UNDO_LIMIT);
  return syncHistory({ ...state, current: nextRun, undo }, now);
}
