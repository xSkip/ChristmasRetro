export type StationKind = 'intro' | 'riddle' | 'mission' | 'surprise' | 'santa' | 'finale';
export type Phase = 'briefing' | 'work' | 'check' | 'reward';
export type KeystoneKind = 'manual' | 'timebox' | 'auto';

export interface Step {
  id: string;
  title: string;
  minutes: number;
  /** Shown big on the projector during this step. */
  prompt?: string;
  /** Optional smaller example line below the prompt. */
  example?: string;
  /** Round-robin step: gets extra time per person above BASE_TEAM_SIZE. */
  scalesWithTeam?: boolean;
}

export interface Keystone {
  id: string;
  label: string;
  /** Points for manual/auto keystones; maximum for timebox; per-unit value for hints. */
  points: number;
  kind: KeystoneKind;
  /** Facilitator-only judging rule. */
  rule?: string;
  /** "Every person …" keystones count for the Elfen-Allianz badge. */
  perPerson?: boolean;
}

export interface Station {
  id: string;
  kind: StationKind;
  title: string;
  emoji: string;
  /** Planned minutes incl. check (for the overall schedule). */
  plannedMinutes: number;
  /** Rescue meter value once the station is completed. */
  meterAfter?: number;
  /** Projector story text. */
  story: string;
  /** Facilitator script (console only). */
  moderation: string;
  /** Facilitator pitfalls (console only). */
  tips?: string[];
  steps: Step[];
  keystones: Keystone[];
  multiplierWithPowerUp?: number;
  image?: string;
  voice?: string;
  /** Teaser shown on the map while the station is still locked. */
  teaser: string;
}

export interface Riddle {
  title: string;
  text: string;
  hints: string[];
  solution: string;
  solvedWhen: string;
  transition?: string;
}

export interface Clock {
  running: boolean;
  startedAt: number | null;
  accMs: number;
}

export interface RiddleState {
  hintsBought: number;
  solved: boolean;
  revealed: boolean;
  /** Remaining question time when riddle 1 was solved (frozen for the bonus). */
  remainingAtSolveMs: number | null;
  bonusActive: boolean;
  bonusSolved: boolean;
  bonusRevealed: boolean;
}

export interface SantaState {
  /** assignment[giver] = receiver (indices into elves). */
  assignment: number[] | null;
  given: boolean[];
}

export interface RunState {
  id: string;
  teamName: string;
  elves: string[];
  isTrial: boolean;
  createdAt: number;
  startedAt: number | null;
  stationIndex: number;
  phase: Phase;
  stepIndex: number;
  stepClock: Clock;
  /** Paused step clocks by "stationId:stepId", so going back resumes a step instead of restarting it. */
  stepClocks?: Record<string, Clock>;
  /** Work clock per station id (pauses excluded), kept when leaving a station. */
  stationClocks: Record<string, Clock>;
  stationEnteredAt: Record<string, number>;
  completed: string[];
  skipped: string[];
  keystones: Record<string, Record<string, boolean>>;
  /** Frozen timebox bonus per station id. */
  timebox: Record<string, number>;
  riddle: RiddleState;
  santa: SantaState;
  surpriseCard: number | null;
  rankingRevealAt: number | null;
  finishedAt: number | null;
}

export interface Correction {
  points: number;
  reason: string;
  at: number;
}

export interface HistoryEntry {
  id: string;
  teamName: string;
  elves: string[];
  title: string;
  badges: string[];
  total: number;
  stationTotals: Record<string, number>;
  finishedAt: number;
  isTrial: boolean;
  followUpDone: boolean;
  /** Manual facilitator corrections (± points with reason). */
  corrections?: Correction[];
}

export interface Settings {
  volume: number;
  sfx: boolean;
  voice: boolean;
  meltMinutes: number;
  bonusRiddleThresholdMinutes: number;
  followUpBonus: number;
  /** Extra seconds per person above BASE_TEAM_SIZE for round-robin steps (0 = off). */
  extraSecondsPerPerson: number;
}

export interface AppState {
  version: 1;
  settings: Settings;
  current: RunState | null;
  history: HistoryEntry[];
  undo: RunState[];
}
