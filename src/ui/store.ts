import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
import { reducer, type Action } from '../game/state';
import { loadState, saveState, STORAGE_KEY } from '../game/storage';
import type { AppState } from '../game/types';

export const CHANNEL = 'christmas-retro';

type Listener = (action: Action, prev: AppState, next: AppState) => void;

/** Console: owns the state, persists it and broadcasts every change. */
export function useConsoleStore(onAction?: Listener) {
  const [state, setState] = useState<AppState>(() => loadState(localStorage));
  const ref = useRef(state);
  const chan = useRef<BroadcastChannel | null>(null);
  const listener = useRef(onAction);
  listener.current = onAction;

  useEffect(() => {
    const ch = new BroadcastChannel(CHANNEL);
    chan.current = ch;
    ch.onmessage = (e: MessageEvent) => {
      if (e.data?.type === 'hello') ch.postMessage({ type: 'state', state: ref.current });
    };
    ch.postMessage({ type: 'state', state: ref.current });
    return () => ch.close();
  }, []);

  const dispatch = useCallback((action: Action) => {
    const prev = ref.current;
    const next = reducer(prev, action, Date.now());
    if (next === prev) return;
    ref.current = next;
    saveState(localStorage, next);
    chan.current?.postMessage({ type: 'state', state: next });
    setState(next);
    listener.current?.(action, prev, next);
  }, []);

  return [state, dispatch] as const;
}

/** Projector: read-only mirror of the console state. */
export function useBeamerStore() {
  const [state, setState] = useState<AppState>(() => loadState(localStorage));
  useEffect(() => {
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e: MessageEvent) => {
      if (e.data?.type === 'state' && e.data.state) setState(e.data.state as AppState);
    };
    ch.postMessage({ type: 'hello' });
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setState(loadState(localStorage));
    };
    addEventListener('storage', onStorage);
    return () => {
      ch.close();
      removeEventListener('storage', onStorage);
    };
  }, []);
  return state;
}

/** Re-render periodically so timers tick. */
export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
