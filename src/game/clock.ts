import type { Clock } from './types';

export const newClock = (): Clock => ({ running: false, startedAt: null, accMs: 0 });

export function elapsed(clock: Clock, now: number): number {
  return clock.accMs + (clock.running && clock.startedAt !== null ? Math.max(0, now - clock.startedAt) : 0);
}

export function start(clock: Clock, now: number): Clock {
  return clock.running ? clock : { running: true, startedAt: now, accMs: clock.accMs };
}

export function pause(clock: Clock, now: number): Clock {
  return clock.running ? { running: false, startedAt: null, accMs: elapsed(clock, now) } : clock;
}

export function formatMs(ms: number): string {
  const negative = ms < 0;
  const total = Math.floor(Math.abs(ms) / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${negative ? '−' : ''}${m}:${String(s).padStart(2, '0')}`;
}
