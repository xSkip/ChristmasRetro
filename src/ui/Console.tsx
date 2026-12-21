import { useEffect, useRef, useState } from 'preact/hooks';
import { BONUS_RIDDLE, MAX_HINTS, RIDDLE, STATIONS, SURPRISE_CARDS } from '../content/content';
import { elapsed, formatMs } from '../game/clock';
import { randomElfName } from '../game/names';
import { drawSecretSanta, handoverOrder } from '../game/santa';
import { DELAY_WARNING_MS, scheduleStatus, shorteningSuggestion } from '../game/schedule';
import { powerUpActive, rescueMeter, scoreRun, timeboxBonus, timeboxRemainingMs } from '../game/scoring';
import { bonusRiddleAvailable, currentStation, type Action } from '../game/state';
import type { AppState, RunState } from '../game/types';
import { Admin } from './Admin';
import { stepRemaining } from './Beamer';
import { Setup } from './Setup';
import { sound, type Sfx } from './sound';
import { useConsoleStore, useNow } from './store';

const PHASE_LABEL: Record<string, string> = { briefing: 'Briefing', work: 'Arbeit', check: 'Missions-Check', reward: 'Belohnung' };

export function openBeamer() {
  window.open('#/beamer', 'christmas-retro-beamer', 'popup,width=1280,height=720');
}

function soundFor(action: Action, prev: AppState, next: AppState): Sfx | null {
  const p = prev.current;
  const n = next.current;
  if (!n) return null;
  switch (action.type) {
    case 'TOGGLE_KEYSTONE':
      return n.keystones[action.stationId]?.[action.keystoneId] ? 'ding' : null;
    case 'NEXT':
      if (p && p.rankingRevealAt === null && n.rankingRevealAt !== null) return 'drumroll';
      if (n.phase === 'reward' && p?.phase !== 'reward') return 'fanfare';
      if (n.phase === 'check' && p?.phase !== 'check') return 'reveal';
      if (currentStation(n).kind === 'finale' && p && currentStation(p).kind !== 'finale') return 'applause';
      return null;
    case 'BUY_HINT':
      return 'hint';
    case 'RIDDLE_SOLVED':
    case 'BONUS_SOLVED':
      return 'solved';
    case 'DRAW_CARD':
      return 'card';
    case 'DRAW_SANTA':
      return 'draw';
    case 'TOGGLE_GIVEN':
    case 'ALL_GIVEN':
      return p && !powerUpActive(p) && powerUpActive(n) ? 'powerup' : 'ding';
    case 'REVEAL_RANKING':
      return 'drumroll';
    default:
      return null;
  }
}

export function ConsoleApp() {
  const [state, dispatch] = useConsoleStore((a, p, n) => {
    const s = soundFor(a, p, n);
    if (s) sound.play(s);
  });
  const [tab, setTab] = useState<'run' | 'admin'>('run');
  const now = useNow(250);
  const [voice, setVoice] = useState<string | null>(null);

  useEffect(() => {
    sound.volume = state.settings.volume;
    sound.sfx = state.settings.sfx;
    sound.voice = state.settings.voice;
    sound.onVoiceChange = setVoice;
  }, [state.settings]);

  useTimerSounds(state.current, state, now);
  useKeyboard(state, dispatch);

  const run = state.current;
  return (
    <div class="console" data-testid="console">
      <header class="console-top">
        <strong>🎅 Save Christmas! · Moderator-Konsole</strong>
        <nav>
          <button class={tab === 'run' ? 'active' : ''} onClick={() => setTab('run')}>
            Retro
          </button>
          <button class={tab === 'admin' ? 'active' : ''} onClick={() => setTab('admin')} data-testid="tab-admin">
            Admin & Ranking
          </button>
          <button onClick={openBeamer} data-testid="open-beamer">
            📽️ Beamer-Fenster öffnen
          </button>
          <button
            onClick={() => dispatch({ type: 'UPDATE_SETTINGS', patch: { sfx: !state.settings.sfx, voice: !state.settings.sfx } })}
            title="Ton an/aus (M)"
          >
            {state.settings.sfx ? '🔊' : '🔇'}
          </button>
        </nav>
      </header>
      {tab === 'admin' ? (
        <Admin state={state} dispatch={dispatch} />
      ) : !run ? (
        <Setup state={state} dispatch={dispatch} />
      ) : (
        <RunConsole state={state} run={run} dispatch={dispatch} now={now} voice={voice} />
      )}
    </div>
  );
}

function useTimerSounds(run: RunState | null, state: AppState, now: number) {
  const fired = useRef(new Set<string>());
  useEffect(() => {
    if (!run || run.phase !== 'work') return;
    const st = currentStation(run);
    const step = st.steps[run.stepIndex];
    if (!step || !run.stepClock.running) return;
    const key = `${run.id}-${st.id}-${step.id}-${run.stepClock.accMs === 0 ? run.stepClock.startedAt : 'x'}`;
    const rem = stepRemaining(run, st, state.settings, now);
    const fire = (suffix: string, s: Sfx) => {
      if (fired.current.has(key + suffix)) return;
      fired.current.add(key + suffix);
      sound.play(s);
    };
    if (rem <= 30_000 && rem > 25_000) fire('w', 'warning');
    if (rem <= 0 && rem > -5_000) fire('t', 'timeup');
    const tb = st.keystones.find((k) => k.kind === 'timebox');
    if (tb && timeboxBonus(run, st, state.settings, now) < tb.points) fire(`melt-${st.id}`, 'melt');
  }, [now, run, state.settings]);
}

function MissionTime({ state, run, now }: { state: AppState; run: RunState; now: number }) {
  const st = currentStation(run);
  const clock = run.stationClocks[st.id];
  const tb = st.keystones.find((k) => k.kind === 'timebox');
  if (!tb) return <small>Station: {formatMs(clock ? elapsed(clock, now) : 0)}</small>;
  const left = timeboxRemainingMs(run, st, state.settings, now);
  const bonus = timeboxBonus(run, st, state.settings, now);
  return left > 0 ? (
    <span class="mission-time" data-testid="mission-time">
      ☀️ Mission: noch <strong>{formatMs(left)}</strong> bis Schmelzbeginn
    </span>
  ) : (
    <span class="mission-time melting" data-testid="mission-time">
      ⛄ schmilzt seit <strong>{formatMs(-left)}</strong> · Zeitbonus {bonus}/{tb.points}
    </span>
  );
}

function useKeyboard(state: AppState, dispatch: (a: Action) => void) {
  const ref = useRef(state);
  ref.current = state;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const s = ref.current;
      const run = s.current;
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          dispatch({ type: 'NEXT' });
          break;
        case 'ArrowLeft':
        case 'PageUp':
          dispatch({ type: 'PREV' });
          break;
        case ' ':
          dispatch({ type: 'TOGGLE_TIMER' });
          break;
        case 'z':
        case 'Z':
          dispatch({ type: 'UNDO' });
          break;
        case 'm':
        case 'M':
          dispatch({ type: 'UPDATE_SETTINGS', patch: { sfx: !s.settings.sfx, voice: !s.settings.sfx } });
          break;
        case 'f':
        case 'F':
          if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
          else document.documentElement.requestFullscreen().catch(() => {});
          break;
        default: {
          const n = Number(e.key);
          if (run && n >= 1 && n <= 9) {
            const st = currentStation(run);
            const manual = st.keystones.filter((k) => k.kind === 'manual');
            const ks = manual[n - 1];
            if (ks) dispatch({ type: 'TOGGLE_KEYSTONE', stationId: st.id, keystoneId: ks.id });
          } else return;
        }
      }
      e.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [dispatch]);
}

function RunConsole({ state, run, dispatch, now, voice }: { state: AppState; run: RunState; dispatch: (a: Action) => void; now: number; voice: string | null }) {
  const st = currentStation(run);
  const step = st.steps[run.stepIndex];
  const score = scoreRun(run, state.settings, now);
  const sched = scheduleStatus(run, now);
  const suggestion = shorteningSuggestion(run, now);
  const stationScore = score.stations[run.stationIndex];
  const clock = run.stationClocks[st.id];
  const running = !!clock?.running;

  return (
    <div class="run-console">
      <aside class="c-left">
        <div class="c-box clock-box" data-testid="overall-clock">
          <div>
            Ist <strong>{formatMs(sched.elapsedMs)}</strong>
          </div>
          <div>
            Soll Start Station <strong>{formatMs(sched.plannedStartMs)}</strong>
          </div>
          <div class={sched.delayMs > DELAY_WARNING_MS ? 'late' : ''} data-testid="delay">
            {sched.delayMs >= 0 ? 'Verzug' : 'Vorsprung'} <strong>{formatMs(Math.abs(sched.delayMs))}</strong>
          </div>
          {suggestion && (
            <div class="suggestion" data-testid="suggestion">
              ✂️ {suggestion}
            </div>
          )}
        </div>
        <ol class="station-nav">
          {STATIONS.map((s, i) => (
            <li key={s.id} class={`${i === run.stationIndex ? 'current' : ''} ${run.completed.includes(s.id) ? 'done' : ''} ${run.skipped.includes(s.id) ? 'skipped' : ''}`}>
              <button
                onClick={() => {
                  if (i !== run.stationIndex && confirm(`Zu „${s.title}“ springen?`)) dispatch({ type: 'GOTO', stationIndex: i });
                }}
              >
                {s.emoji} {s.title}
                <small>{score.stations[i].total} 🎁</small>
              </button>
            </li>
          ))}
        </ol>
        <div class="c-box">
          <div>
            Team <strong>{run.teamName}</strong> {run.isTrial && <em>(Probelauf)</em>}
          </div>
          <div>
            Gesamt <strong data-testid="console-total">{score.total} 🎁</strong> · Meter {rescueMeter(run)} %
          </div>
        </div>
      </aside>

      <main class="c-main">
        <div class="c-head">
          <h1>
            {st.emoji} {st.title}
          </h1>
          <div class="c-where" data-testid="console-where">
            {run.startedAt === null ? 'Noch nicht gestartet' : st.kind === 'finale' ? `Finale · ${step.title}` : `${PHASE_LABEL[run.phase]}${run.phase === 'work' ? ` · Schritt ${run.stepIndex + 1}/${st.steps.length}: ${step.title}` : ''}`}
          </div>
        </div>

        <div class="c-nav">
          <button class="big" onClick={() => dispatch({ type: 'PREV' })} data-testid="prev">
            ◀ Zurück
          </button>
          {run.phase === 'work' && (
            <div class="c-timer">
              <span class="t">{formatMs(stepRemaining(run, st, state.settings, now))}</span>
              <button onClick={() => dispatch({ type: 'TOGGLE_TIMER' })} data-testid="toggle-timer">
                {running ? '⏸ Pause' : '▶ Start'}
              </button>
              <button onClick={() => dispatch({ type: 'RESET_STEP_TIMER' })}>↺ Schritt neu</button>
              <MissionTime state={state} run={run} now={now} />
            </div>
          )}
          <button class="big primary" onClick={() => dispatch({ type: 'NEXT' })} data-testid="next">
            {run.startedAt === null ? '▶ Retro starten' : 'Weiter ▶'}
          </button>
        </div>
        <div class="c-tools">
          <button onClick={() => dispatch({ type: 'UNDO' })} disabled={!state.undo.length} data-testid="undo">
            ↶ Rückgängig (Z)
          </button>
          {st.voice && (
            <button onClick={() => (voice ? sound.stopVoice() : sound.playVoice(st.voice!))} data-testid="voice">
              {voice ? '⏹ Vorlesen stoppen' : '🗣️ Geschichte vorlesen'}
            </button>
          )}
        </div>

        <StationControls state={state} run={run} dispatch={dispatch} />

        <section class="c-box keystones">
          <h2>
            Keystones {run.phase === 'check' ? '– jetzt abhaken!' : ''} <small>(Tasten 1–9)</small>
          </h2>
          <ul>
            {stationScore.items.map((i) => {
              const manualIndex = st.keystones.filter((k) => k.kind === 'manual').indexOf(i.keystone);
              return (
                <li key={i.keystone.id} class={i.achieved ? 'achieved' : ''}>
                  {i.keystone.kind === 'manual' ? (
                    <label>
                      <input
                        type="checkbox"
                        checked={!!run.keystones[st.id]?.[i.keystone.id]}
                        onChange={() => dispatch({ type: 'TOGGLE_KEYSTONE', stationId: st.id, keystoneId: i.keystone.id })}
                        data-testid={`toggle-${i.keystone.id}`}
                      />
                      <kbd>{manualIndex + 1}</kbd> {i.keystone.label}
                    </label>
                  ) : (
                    <span class="auto">
                      🤖 {i.keystone.label} <em>(automatisch)</em>
                    </span>
                  )}
                  <span class="pts">{i.points} 🎁</span>
                  {i.keystone.rule && <div class="rule">⚖️ {i.keystone.rule}</div>}
                </li>
              );
            })}
          </ul>
          <div class="station-sum">
            Station: <strong>{stationScore.total} 🎁</strong> {stationScore.multiplier > 1 && '(⚡ ×1,5)'}
          </div>
        </section>
      </main>

      <aside class="c-right" data-testid="cheat-sheet">
        <section class="c-box">
          <h2>📝 Spickzettel</h2>
          <p>{st.moderation}</p>
          {step?.prompt && run.phase === 'work' && (
            <p class="prompt-copy">
              <strong>Am Beamer:</strong> {step.prompt}
            </p>
          )}
          {st.tips && (
            <ul class="tips">
              {st.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </section>
        {st.kind === 'riddle' && (
          <section class="c-box secret" data-testid="riddle-secret">
            <h2>🤫 Nur für dich</h2>
            <p>
              <strong>Lösung:</strong> {RIDDLE.solution}
            </p>
            <p>
              <strong>Gilt als gelöst:</strong> {RIDDLE.solvedWhen}
            </p>
            <p>
              <strong>Hinweise:</strong> {RIDDLE.hints.map((h, i) => `${i + 1}) ${h}`).join(' ')}
            </p>
            {RIDDLE.transition && (
              <p>
                <strong>Überleitung:</strong> {RIDDLE.transition}
              </p>
            )}
            <hr />
            <p>
              <strong>Bonus – Lösung:</strong> {BONUS_RIDDLE.solution}
            </p>
            <p>
              <strong>Gilt als gelöst:</strong> {BONUS_RIDDLE.solvedWhen}
            </p>
          </section>
        )}
        <section class="c-box shortcuts">
          <h2>⌨️ Tasten</h2>
          <p>→/← weiter/zurück · Leertaste Timer · 1–9 Keystones · Z rückgängig · M Ton · F Vollbild</p>
        </section>
      </aside>
    </div>
  );
}

function StationControls({ state, run, dispatch }: { state: AppState; run: RunState; dispatch: (a: Action) => void }) {
  const st = currentStation(run);
  const step = st.steps[run.stepIndex];

  if (st.kind === 'intro')
    return (
      <section class="c-box controls">
        <button
          class="alarm-btn"
          data-testid="alarm"
          onClick={() => {
            sound.play('alarm');
            setTimeout(() => st.voice && sound.playVoice(st.voice), 2500);
          }}
        >
          🚨 Notruf abspielen
        </button>
        <ElfEditor run={run} dispatch={dispatch} />
      </section>
    );

  if (st.kind === 'riddle') {
    const r = run.riddle;
    const open = !r.solved && !r.revealed;
    return (
      <section class="c-box controls" data-testid="riddle-controls">
        <button onClick={() => dispatch({ type: 'BUY_HINT' })} disabled={!open || r.hintsBought >= MAX_HINTS || run.phase !== 'work'} data-testid="buy-hint">
          💡 Hinweis kaufen ({r.hintsBought}/{MAX_HINTS})
        </button>
        <button class="primary" onClick={() => dispatch({ type: 'RIDDLE_SOLVED' })} disabled={!open || (run.phase !== 'work' && run.phase !== 'check')} data-testid="riddle-solved">
          🎉 Gelöst!
        </button>
        <button onClick={() => confirm('Rätsel auflösen, ohne dass es gelöst wurde?') && dispatch({ type: 'RIDDLE_REVEAL' })} disabled={!open || (run.phase !== 'work' && run.phase !== 'check')} data-testid="riddle-reveal">
          Auflösen (nicht gelöst)
        </button>
        {r.solved && (
          <span class="info">
            Restzeit beim Lösen: {formatMs(r.remainingAtSolveMs ?? 0)}
          </span>
        )}
        {bonusRiddleAvailable(run, state.settings) && !r.bonusActive && (
          <button class="primary" onClick={() => dispatch({ type: 'START_BONUS' })} data-testid="start-bonus">
            ⭐ Bonusrätsel starten
          </button>
        )}
        {r.solved && !bonusRiddleAvailable(run, state.settings) && <span class="info">Kein Bonusrätsel (weniger als {state.settings.bonusRiddleThresholdMinutes} Min. übrig)</span>}
        {r.bonusActive && (
          <>
            <button class="primary" onClick={() => dispatch({ type: 'BONUS_SOLVED' })} disabled={r.bonusSolved || r.bonusRevealed} data-testid="bonus-solved">
              ⭐ Bonus gelöst!
            </button>
            <button onClick={() => dispatch({ type: 'BONUS_REVEAL' })} disabled={r.bonusSolved || r.bonusRevealed} data-testid="bonus-reveal">
              Bonus auflösen
            </button>
          </>
        )}
      </section>
    );
  }

  if (st.kind === 'surprise')
    return (
      <section class="c-box controls">
        <button
          class="primary"
          disabled={run.phase !== 'work'}
          onClick={() => dispatch({ type: 'DRAW_CARD', index: Math.floor(Math.random() * SURPRISE_CARDS.length) })}
          data-testid="draw-card"
        >
          🃏 Karte ziehen
        </button>
        <button onClick={() => confirm('Überraschungskarte überspringen?') && dispatch({ type: 'SKIP_STATION' })} data-testid="skip-station">
          ⏭ Überspringen (Kürzungsregel 1)
        </button>
        {run.surpriseCard !== null && <span class="info">Gezogen: {SURPRISE_CARDS[run.surpriseCard].text}</span>}
      </section>
    );

  if (st.kind === 'santa') {
    const a = run.santa.assignment;
    return (
      <section class="c-box controls santa-controls">
        <button
          class="primary"
          disabled={run.elves.length < 2}
          onClick={() => (!a || confirm('Neu auslosen?')) && dispatch({ type: 'DRAW_SANTA', assignment: drawSecretSanta(run.elves.length) })}
          data-testid="draw-santa"
        >
          🎲 {a ? 'Neu auslosen' : 'Auslosen'}
        </button>
        {a && (
          <>
            <button onClick={() => dispatch({ type: 'ALL_GIVEN' })} data-testid="all-given">
              ✅ Alle beschenkt
            </button>
            <ul class="handover">
              {handoverOrder(a).map((g) => (
                <li key={g}>
                  <label>
                    <input type="checkbox" checked={run.santa.given[g]} onChange={() => dispatch({ type: 'TOGGLE_GIVEN', giver: g })} data-testid={`given-${g}`} />
                    {run.elves[g]} → {run.elves[a[g]]}
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
        {step?.id === 'draw' && !a && <span class="info">Tipp: Auslosen, sobald alle bereit sind.</span>}
      </section>
    );
  }

  if (st.kind === 'finale') {
    const isRanking = step.id === 'ranking';
    return (
      <section class="c-box controls">
        {isRanking && (
          <button class="primary" onClick={() => dispatch({ type: 'REVEAL_RANKING' })} disabled={run.rankingRevealAt !== null} data-testid="reveal-ranking">
            🥁 Ranking enthüllen
          </button>
        )}
        {run.finishedAt !== null && (
          <a class="button" href={`#/certificate/${run.id}`} target="_blank" data-testid="certificate-link">
            📜 Zertifikat (PDF)
          </a>
        )}
        {step.id === 'checkout' && <span class="info">Keystone „Check-out“ abhaken, sobald alle einen Satz gesagt haben.</span>}
      </section>
    );
  }
  return null;
}

function ElfEditor({ run, dispatch }: { run: RunState; dispatch: (a: Action) => void }) {
  const [text, setText] = useState(run.elves.join('\n'));
  useEffect(() => setText(run.elves.join('\n')), [run.id]);
  const apply = (t: string) => {
    setText(t);
    const elves = t.split('\n').map((e) => e.trim()).filter(Boolean);
    if (elves.join('|') !== run.elves.join('|')) dispatch({ type: 'SET_ELVES', elves });
  };
  return (
    <div class="elf-editor">
      <label>
        Elfennamen (einer pro Zeile)
        <textarea rows={5} value={text} onInput={(e) => apply((e.target as HTMLTextAreaElement).value)} data-testid="elves-live" />
      </label>
      <button onClick={() => apply((text.trim() ? text.trim() + '\n' : '') + randomElfName())}>✨ Namensvorschlag</button>
    </div>
  );
}

