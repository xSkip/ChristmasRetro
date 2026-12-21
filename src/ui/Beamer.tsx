import { BADGES, BONUS_RIDDLE, CHECKOUT_PROMPTS, GIFTS, HINT_COST, MAX_HINTS, RIDDLE, STATIONS, SURPRISE_CARDS, SURPRISE_TASK } from '../content/content';
import { elapsed } from '../game/clock';
import { rankEntries, totalAllTeams } from '../game/ranking';
import { handoverOrder } from '../game/santa';
import {
  badges,
  MINUTE,
  powerUpActive,
  rescueMeter,
  scoreRun,
  teamTitle,
  timeboxBonus,
  stepMs,
  timeboxProgress,
  type StationScore,
} from '../game/scoring';
import { bonusRiddleAvailable, questionRemainingMs } from '../game/state';
import type { AppState, RunState, Settings, Station, Step } from '../game/types';
import { Confetti, Countdown, Gifts, Img, NorthPoleMap, RescueMeter, Snowman, Stage } from './common';

export const RANKING_STEP_MS = 1600;

export function stepRemaining(run: RunState, station: Station, settings: Settings, now: number): number {
  const step = station.steps[run.stepIndex];
  return (step ? stepMs(step, run.elves.length, settings) : 0) - elapsed(run.stepClock, now);
}

/** Step length in minutes for display, e.g. "4,5". */
export function stepMinutesLabel(step: Step, run: RunState, settings: Settings): string {
  return String(Math.round((stepMs(step, run.elves.length, settings) / MINUTE) * 10) / 10).replace('.', ',');
}

export function BeamerView({ state, now }: { state: AppState; now: number }) {
  const run = state.current;
  if (!run || run.startedAt === null) {
    return (
      <Stage>
        <TitleScreen team={run?.teamName} />
      </Stage>
    );
  }
  const st = STATIONS[run.stationIndex];
  const score = scoreRun(run, state.settings, now);
  return (
    <Stage>
      <div class={`beamer kind-${st.kind} phase-${run.phase}`} data-testid="beamer" data-station={st.id} data-phase={run.phase}>
        <header class="topbar">
          <RescueMeter value={rescueMeter(run)} />
          <div class="team-name">{run.teamName}</div>
          <Gifts value={score.total} testid="total" />
        </header>
        <main class="main">
          {st.kind === 'finale' ? (
            <Finale state={state} run={run} now={now} />
          ) : run.phase === 'briefing' ? (
            <Briefing station={st} />
          ) : run.phase === 'work' ? (
            <Work state={state} run={run} station={st} now={now} />
          ) : run.phase === 'check' ? (
            <Check score={score.stations[run.stationIndex]} station={st} run={run} />
          ) : (
            <Reward station={st} run={run} score={score.stations[run.stationIndex]} />
          )}
        </main>
        <footer class="bottombar">
          <NorthPoleMap run={run} />
        </footer>
      </div>
    </Stage>
  );
}

function TitleScreen({ team }: { team?: string }) {
  return (
    <div class="title-screen" data-testid="title-screen">
      <Img src="img/title.webp" class="bg" />
      <div class="panel title-panel">
        <h1>🎅 Save Christmas!</h1>
        <p class="subtitle">Die Weihnachts-Retro vom Nordpol</p>
        {team && <p class="team-welcome">Willkommen, {team}!</p>}
      </div>
    </div>
  );
}

function KeystoneList({ station, compact = false }: { station: Station; compact?: boolean }) {
  return (
    <ul class={`keystones-preview ${compact ? 'compact' : ''}`}>
      {station.keystones
        .filter((k) => k.points > 0)
        .map((k) => (
          <li key={k.id}>
            <span>{k.kind === 'timebox' ? '⛄ ' : ''}{k.label}</span>
            <span class="pts">{k.kind === 'timebox' ? `bis ${k.points}` : k.points} 🎁</span>
          </li>
        ))}
    </ul>
  );
}

function Briefing({ station }: { station: Station }) {
  if (station.kind === 'intro')
    return (
      <div class="briefing incoming" data-testid="briefing">
        <Img src={station.image} class="hero" />
        <div class="panel incoming-call">
          <h1>📞 Eingehender Anruf …</h1>
          <p class="story-text">Absender: Nordpol · Priorität: SEHR HOCH</p>
        </div>
      </div>
    );
  return (
    <div class="briefing" data-testid="briefing">
      <Img src={station.image} class="hero" />
      <div class="panel story">
        <h1>
          {station.emoji} {station.title}
        </h1>
        <p class="story-text">{station.story}</p>
      </div>
      <div class="panel earn">
        <h2>So verdient ihr Geschenke</h2>
        <KeystoneList station={station} />
        {station.multiplierWithPowerUp && <p class="powerup-note">⚡ Mit Power-up zählt diese Mission ×{String(station.multiplierWithPowerUp).replace('.', ',')}!</p>}
      </div>
    </div>
  );
}

function StepList({ station, run, settings }: { station: Station; run: RunState; settings: Settings }) {
  return (
    <ol class="steps">
      {station.steps.map((s, i) => (
        <li key={s.id} class={i < run.stepIndex ? 'done' : i === run.stepIndex ? 'current' : ''}>
          {s.title} <small>{stepMinutesLabel(s, run, settings)} Min.</small>
        </li>
      ))}
    </ol>
  );
}

function Work({ state, run, station, now }: { state: AppState; run: RunState; station: Station; now: number }) {
  const step = station.steps[run.stepIndex];
  const remaining = stepRemaining(run, station, state.settings, now);
  const tb = station.keystones.find((k) => k.kind === 'timebox');
  const side = (
    <aside class="work-side">
      <StepList station={station} run={run} settings={state.settings} />
      {tb && <Snowman value={timeboxBonus(run, station, state.settings, now)} max={tb.points} sun={timeboxProgress(run, station, state.settings, now)} />}
      {station.multiplierWithPowerUp && powerUpActive(run) && <div class="powerup-badge">⚡ Power-up aktiv ×1,5</div>}
    </aside>
  );
  let body;
  if (station.kind === 'intro') body = <IntroWork run={run} station={station} />;
  else if (station.kind === 'riddle') body = <RiddleWork state={state} run={run} remaining={remaining} now={now} />;
  else if (station.kind === 'surprise') body = <SurpriseWork run={run} />;
  else if (station.kind === 'santa') body = <SantaWork run={run} stepId={step.id} />;
  else
    body = (
      <div class="panel prompt" data-testid="prompt">
        <h2>{step.title}</h2>
        <p class="prompt-text">{step.prompt}</p>
        {step.example && <p class="prompt-example" data-testid="prompt-example">💡 Beispiel: {step.example}</p>}
      </div>
    );
  return (
    <div class="work" data-testid="work" data-step={step.id}>
      <div class="work-main">
        <div class="work-head">
          <h1>
            {station.emoji} {station.title}
          </h1>
          {!(station.kind === 'riddle' && step.id === 'questions') && <Countdown remainingMs={remaining} big />}
        </div>
        {body}
      </div>
      {side}
    </div>
  );
}

function IntroWork({ run, station }: { run: RunState; station: Station }) {
  const step = station.steps[run.stepIndex];
  if (step.id === 'alarm')
    return (
      <div class="panel alarm" data-testid="alarm">
        <h2>🚨 BREAKING NEWS AUS DEM NORDPOL 🚨</h2>
        <p class="story-text">{station.story}</p>
      </div>
    );
  if (step.id === 'rules')
    return (
      <div class="rules">
        <div class="panel rule">
          <h3>🎄 Rescue Meter</h3>
          <p>Jede Mission bringt Weihnachten ein Stück näher an die Rettung.</p>
        </div>
        <div class="panel rule">
          <h3>🎁 Geschenke</h3>
          <p>Für alles, was eine Retro besser macht: alle sind dabei, wir werden konkret, wir bleiben in der Zeit.</p>
        </div>
        <div class="panel rule">
          <h3>✅ Missions-Check</h3>
          <p>Nach jeder Mission prüfen wir gemeinsam, was ihr geschafft habt.</p>
        </div>
        <div class="panel rule">
          <h3>⛄ Zeitbonus</h3>
          <p>Der Schneemann ist euer Zeitbonus. Überzieht ihr die Zeit, schmilzt er!</p>
        </div>
      </div>
    );
  if (step.id === 'names')
    return (
      <div class="panel names" data-testid="elf-names">
        <h2>{step.prompt}</h2>
        <div class="name-badges">
          {run.elves.map((e) => (
            <span class="name-badge" key={e}>
              🧝 {e}
            </span>
          ))}
        </div>
      </div>
    );
  const accepted = !!run.keystones.intro?.accepted;
  return (
    <div class="panel accept">
      <h2>{step.prompt}</h2>
      {accepted && <p class="accepted">✅ Mission angenommen! Ho-ho-ho!</p>}
    </div>
  );
}

function RiddleWork({ state, run, remaining, now }: { state: AppState; run: RunState; remaining: number; now: number }) {
  const r = run.riddle;
  const qStep = STATIONS.find((s) => s.id === 'riddle')!.steps[run.stepIndex]?.id === 'questions';
  const qRemaining = qStep ? remaining : questionRemainingMs(run, now);
  return (
    <div class={`riddle ${r.bonusActive ? 'with-bonus' : ''}`} data-testid="riddle">
      <div class={`panel riddle-card ${r.hintsBought > 0 && (r.solved || r.revealed) ? 'dense' : ''}`}>
        <h2>🔍 {RIDDLE.title}</h2>
        {!r.bonusActive && <p class="riddle-text">{RIDDLE.text}</p>}
        {r.hintsBought > 0 && !r.bonusActive && (
          <ul class="hints" data-testid="hints">
            {RIDDLE.hints.slice(0, r.hintsBought).map((h, i) => (
              <li key={i}>💡 Hinweis {i + 1}: {h}</li>
            ))}
          </ul>
        )}
        {(r.solved || r.revealed) && (
          <div class={`solution ${r.solved ? 'ok' : ''}`} data-testid="solution">
            <strong>{r.solved ? '🎉 Gelöst!' : 'Die Auflösung:'}</strong> {RIDDLE.solution}
          </div>
        )}
      </div>
      {r.bonusActive && (
        <div class="panel riddle-card bonus" data-testid="bonus-riddle">
          <h2>⭐ Bonusfall: {BONUS_RIDDLE.title}</h2>
          <p class="riddle-text">{BONUS_RIDDLE.text}</p>
          <p class="note">Keine Hinweise – nur eure Restzeit. Lösung bringt 50 🎁.</p>
          {(r.bonusSolved || r.bonusRevealed) && (
            <div class={`solution ${r.bonusSolved ? 'ok' : ''}`} data-testid="bonus-solution">
              <strong>{r.bonusSolved ? '🎉 Gelöst!' : 'Die Auflösung:'}</strong> {BONUS_RIDDLE.solution}
            </div>
          )}
        </div>
      )}
      <div class="riddle-side">
        {qStep && !(r.solved && !r.bonusActive) && !r.revealed && <Countdown remainingMs={qRemaining} big />}
        {!r.solved && !r.revealed && (
          <div class="panel hint-shop">
            {r.hintsBought < MAX_HINTS ? `💡 Hinweis kaufen: −${HINT_COST} 🎁 (${MAX_HINTS - r.hintsBought} übrig)` : '💡 Keine Hinweise mehr'}
          </div>
        )}
        {r.solved && !r.bonusActive && bonusRiddleAvailable(run, state.settings) && <div class="panel note">⭐ Ihr wart schnell! Santa hat noch einen Fall …</div>}
      </div>
    </div>
  );
}

function SurpriseWork({ run }: { run: RunState }) {
  const card = run.surpriseCard !== null ? SURPRISE_CARDS[run.surpriseCard] : null;
  return (
    <div class="surprise" data-testid="surprise">
      <div class={`card ${card ? 'flipped' : ''}`}>
        <div class="card-inner">
          <div class="card-back">🃏</div>
          <div class="card-front" data-testid="card-front">
            {card && (
              <>
                <span class="card-emoji">{card.emoji}</span>
                <p>{card.text}</p>
                <p class="card-task" data-testid="card-task">{SURPRISE_TASK}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SantaWork({ run, stepId }: { run: RunState; stepId: string }) {
  const a = run.santa.assignment;
  if (stepId === 'think')
    return (
      <div class="panel gallery" data-testid="gift-gallery">
        <h2>🎁 Geschenk-Galerie</h2>
        <div class="gift-grid">
          {GIFTS.map((g) => (
            <div class="gift" key={g.name}>
              <span class="gift-emoji">{g.emoji}</span>
              <strong>{g.name}</strong>
              <small>… weil du {g.strength}</small>
            </div>
          ))}
        </div>
      </div>
    );
  if (!a)
    return (
      <div class="panel prompt">
        <h2>🎲 Das Los entscheidet …</h2>
        <p class="prompt-text">Wer beschenkt wen?</p>
      </div>
    );
  const order = handoverOrder(a);
  const currentGiver = stepId === 'handover' ? order.find((g) => !run.santa.given[g]) : undefined;
  return (
    <div class="panel santa-chain" data-testid="santa-chain">
      <h2>{stepId === 'handover' ? '🎁 Geschenke überreichen' : '🎲 Die Auslosung'}</h2>
      <ul>
        {order.map((g, i) => (
          <li
            key={g}
            class={`${run.santa.given[g] ? 'given' : ''} ${g === currentGiver ? 'current' : ''}`}
            style={{ animationDelay: `${i * 0.35}s` }}
          >
            <span>🧝 {run.elves[g]}</span>
            <span class="arrow">🎁 →</span>
            <span>🧝 {run.elves[a[g]]}</span>
            {run.santa.given[g] && <span class="tick">✅</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Check({ score, station, run }: { score: StationScore; station: Station; run: RunState }) {
  return (
    <div class="check" data-testid="check">
      <div class="panel check-panel">
        <h1>
          ✅ Missions-Check: {station.emoji} {station.title}
        </h1>
        <ul class="check-list">
          {score.items
            .filter((i) => i.keystone.points > 0 || i.points !== 0)
            .map((i) => (
              <li key={i.keystone.id} class={i.achieved ? 'achieved' : 'open'} data-testid={`ks-${i.keystone.id}`} data-achieved={String(i.achieved)}>
                <span class="mark">{i.achieved ? (i.points < 0 ? '💡' : '✅') : '⬜'}</span>
                <span class="label">
                  {i.keystone.kind === 'timebox' ? '⛄ ' : ''}
                  {i.keystone.label}
                  {i.keystone.id === 'hints' && run.riddle.hintsBought > 0 ? ` (${run.riddle.hintsBought}×)` : ''}
                </span>
                <span class="pts">{i.points > 0 ? `+${i.points}` : i.points} 🎁</span>
              </li>
            ))}
        </ul>
        <div class="check-total">
          {score.multiplier > 1 && <span class="powerup-badge">⚡ ×1,5</span>}
          <span>Mission:</span> <Gifts value={score.total} testid="station-total" />
        </div>
      </div>
    </div>
  );
}

function Reward({ station, run, score }: { station: Station; run: RunState; score: StationScore }) {
  return (
    <div class="reward" data-testid="reward">
      <Confetti count={40} />
      <div class="panel reward-panel">
        <h1>🎉 Mission geschafft!</h1>
        <h2>
          {station.emoji} {station.title}
        </h2>
        <p class="reward-gifts">
          <Gifts value={score.total} /> gerettet
        </p>
        <RescueMeter value={rescueMeter(run)} big />
        {station.kind === 'santa' && powerUpActive(run) && <p class="powerup-badge big">⚡ POWER-UP aktiviert: Mission 5 zählt ×1,5!</p>}
      </div>
    </div>
  );
}

function Finale({ state, run, now }: { state: AppState; run: RunState; now: number }) {
  const station = STATIONS[run.stationIndex];
  const step = station.steps[run.stepIndex].id;
  const score = scoreRun(run, state.settings, now);
  const b = badges(run, state.settings, now);
  if (step === 'accomplished')
    return (
      <div class="finale-accomplished" data-testid="finale-accomplished">
        <Confetti />
        <div class="panel story">
          <h1>🎅 MISSION ACCOMPLISHED!</h1>
          <p class="story-text">{station.story}</p>
        </div>
        <RescueMeter value={100} big />
      </div>
    );
  if (step === 'checkout')
    return (
      <div class="panel checkout" data-testid="checkout">
        <h1>💬 Check-out</h1>
        <p>Jede Person beendet einen Satz:</p>
        <ul>
          {CHECKOUT_PROMPTS.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </div>
    );
  if (step === 'summary')
    return (
      <div class="summary" data-testid="summary">
        <div class="panel">
          <h1>📜 Eure Bilanz</h1>
          <table class="summary-table">
            <tbody>
              {score.stations
                .filter((s) => !run.skipped.includes(s.stationId))
                .map((s) => {
                  const st = STATIONS.find((x) => x.id === s.stationId)!;
                  return (
                    <tr key={s.stationId}>
                      <td>
                        {st.emoji} {st.title}
                      </td>
                      <td class="num">{s.total} 🎁</td>
                    </tr>
                  );
                })}
              <tr class="sum">
                <td>Gesamt</td>
                <td class="num">
                  <Gifts value={score.total} testid="summary-total" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div class="panel badges-panel">
          <h2>Eure Abzeichen</h2>
          <div class="badges">
            {b.length === 0 && <p>Noch keine Abzeichen – aber Weihnachten ist gerettet!</p>}
            {b.map((id) => (
              <div class="badge" key={id}>
                <span>{BADGES[id].emoji}</span>
                <strong>{BADGES[id].name}</strong>
                <small>{BADGES[id].description}</small>
              </div>
            ))}
          </div>
          <p class="team-title" data-testid="team-title">
            Euer Teamtitel: <strong>{teamTitle(b)}</strong>
          </p>
        </div>
      </div>
    );
  if (step === 'ranking') return <Ranking state={state} run={run} now={now} />;
  return (
    <div class="finale-end" data-testid="finale-end">
      <Confetti count={50} />
      <div class="panel story">
        <h1>🎄 Merry Christmas, {run.teamName}!</h1>
        <p class="story-text">
          Euer Christmas Promise hängt an der Wand. In zwei Sprints schauen wir, ob es gewirkt hat.
        </p>
        <p class="story-text">
          🤫 <strong>Nordpol-Schweigegelübde:</strong> Erzählt gern herum, wie viel Spaß es gemacht hat – aber verratet nicht die Lösung des Krimis!
        </p>
      </div>
    </div>
  );
}

function Ranking({ state, run, now }: { state: AppState; run: RunState; now: number }) {
  // A trial run sees itself in the ranking, but it is never stored as a real entry.
  const history = run.isTrial ? state.history.map((h) => (h.id === run.id ? { ...h, isTrial: false } : h)) : state.history;
  const ranked = rankEntries(history, state.settings.followUpBonus);
  const revealAt = run.rankingRevealAt;
  if (revealAt === null)
    return (
      <div class="panel ranking-teaser" data-testid="ranking-teaser">
        <h1>🥁 Ihr seid nicht das einzige Rescue Team …</h1>
        <p class="story-text">Auch andere Teams haben in den letzten Tagen Weihnachten gerettet. Wo steht ihr?</p>
      </div>
    );
  const shown = Math.min(ranked.length, Math.floor((now - revealAt) / RANKING_STEP_MS) + 1);
  const firstVisible = ranked.length - shown;
  const allShown = shown >= ranked.length;
  const onlyOne = ranked.length === 1;
  return (
    <div class="ranking" data-testid="ranking">
      {allShown && <Confetti count={60} />}
      <div class="panel ranking-panel">
        <h1>🏆 Das Christmas-Rescue-Ranking</h1>
        <ol class="ranking-list">
          {ranked.map((r, i) => (
            <li
              key={r.entry.id}
              class={`${i >= firstVisible ? 'visible' : 'hidden'} ${r.entry.id === run.id ? 'me' : ''}`}
              data-testid="ranking-row"
              data-visible={String(i >= firstVisible)}
            >
              <span class="rank">{r.rank}.</span>
              <span class="rteam">
                {r.entry.teamName}
                <small>{r.entry.title}</small>
              </span>
              <span class="rpts">{r.points.toLocaleString('de-AT')} 🎁</span>
            </li>
          ))}
        </ol>
        {allShown && (
          <p class="all-teams" data-testid="all-teams">
            {onlyOne
              ? 'Ihr seid das erste Team – Platz 1, vorläufig! Das finale Ranking kommt, wenn alle Teams durch sind.'
              : `Gemeinsam haben alle Teams schon ${totalAllTeams(history, state.settings.followUpBonus).toLocaleString('de-AT')} Geschenke gerettet!`}
          </p>
        )}
        {run.isTrial && <p class="note">(Probelauf – zählt nicht im Ranking)</p>}
      </div>
    </div>
  );
}

