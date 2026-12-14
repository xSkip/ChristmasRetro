import { useRef, useState } from 'preact/hooks';
import { rankEntries, totalAllTeams } from '../game/ranking';
import type { Action } from '../game/state';
import { exportJson, importJson } from '../game/storage';
import type { AppState } from '../game/types';
import { sound } from './sound';
import { downloadRankingPng } from './rankingImage';

function download(name: string, content: string | Blob, type = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Admin({ state, dispatch }: { state: AppState; dispatch: (a: Action) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const ranked = rankEntries(state.history, state.settings.followUpBonus);
  const trials = state.history.filter((h) => h.isTrial);
  const s = state.settings;

  const onImport = async (file: File) => {
    try {
      const next = importJson(await file.text());
      if (!confirm(`Import ersetzt alle Daten (${next.history.length} Durchläufe). Fortfahren?`)) return;
      dispatch({ type: 'REPLACE_STATE', state: next });
      setMsg('✅ Import erfolgreich.');
    } catch (e) {
      setMsg(`❌ ${(e as Error).message}`);
    }
  };

  return (
    <div class="admin" data-testid="admin">
      <section class="c-box">
        <h1>🏆 Ranking</h1>
        <p>Alle Teams zusammen: {totalAllTeams(state.history, s.followUpBonus)} 🎁</p>
        <table class="admin-table" data-testid="admin-ranking">
          <thead>
            <tr>
              <th>Platz</th>
              <th>Team</th>
              <th>Titel</th>
              <th>🎁</th>
              <th>Datum</th>
              <th>Follow-up (+{s.followUpBonus})</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {[...ranked.map((r) => ({ e: r.entry, rank: String(r.rank), pts: r.points })), ...trials.map((e) => ({ e, rank: 'Probe', pts: e.total }))].map(({ e, rank, pts }) => (
              <tr key={e.id}>
                <td>{rank}</td>
                <td>{e.teamName}</td>
                <td>{e.title}</td>
                <td>{pts}</td>
                <td>{new Date(e.finishedAt).toLocaleDateString('de-AT')}</td>
                <td>
                  <input type="checkbox" checked={e.followUpDone} onChange={() => dispatch({ type: 'TOGGLE_FOLLOWUP', id: e.id })} title="Experiment umgesetzt" />
                </td>
                <td class="actions">
                  <a class="button" href={`#/certificate/${e.id}`} target="_blank">
                    📜
                  </a>
                  <button
                    onClick={() => {
                      const n = prompt('Neuer Teamname', e.teamName);
                      if (n?.trim()) dispatch({ type: 'RENAME_ENTRY', id: e.id, teamName: n.trim() });
                    }}
                  >
                    ✏️
                  </button>
                  <button onClick={() => dispatch({ type: 'TOGGLE_TRIAL', id: e.id })} title="Probelauf an/aus">
                    {e.isTrial ? '➕ zählen' : '🧪 Probe'}
                  </button>
                  <button onClick={() => confirm(`„${e.teamName}“ wirklich löschen?`) && dispatch({ type: 'DELETE_ENTRY', id: e.id })} data-testid={`delete-${e.id}`}>
                    🗑️
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div class="row">
          <button onClick={() => downloadRankingPng(state)} disabled={!ranked.length} data-testid="ranking-png">
            🖼️ Ranking als Bild
          </button>
        </div>
      </section>

      <section class="c-box">
        <h2>💾 Daten</h2>
        <div class="row">
          <button onClick={() => download(`christmas-retro-${new Date().toISOString().slice(0, 10)}.json`, exportJson(state))} data-testid="export">
            ⬇️ Export (JSON)
          </button>
          <button onClick={() => fileRef.current?.click()}>⬆️ Import</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            data-testid="import-file"
            onChange={(e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (f) onImport(f);
              (e.target as HTMLInputElement).value = '';
            }}
          />
          {state.current && (
            <button
              onClick={() => confirm(`Aktuellen Durchlauf „${state.current!.teamName}“ beenden und neuen anlegen? (Abgeschlossene Ergebnisse bleiben im Ranking.)`) && dispatch({ type: 'ABORT_RUN' })}
              data-testid="abort-run"
            >
              🆕 Neuer Durchlauf
            </button>
          )}
        </div>
        {msg && (
          <p data-testid="admin-msg">
            {msg}
          </p>
        )}
      </section>

      <section class="c-box settings">
        <h2>⚙️ Einstellungen</h2>
        <label>
          Lautstärke {Math.round(s.volume * 100)} %
          <input type="range" min="0" max="1" step="0.05" value={s.volume} onInput={(e) => dispatch({ type: 'UPDATE_SETTINGS', patch: { volume: Number((e.target as HTMLInputElement).value) } })} />
        </label>
        <button onClick={() => sound.play('ding')}>🔔 Ton testen</button>
        <label class="inline">
          <input type="checkbox" checked={s.sfx} onChange={() => dispatch({ type: 'UPDATE_SETTINGS', patch: { sfx: !s.sfx } })} /> Soundeffekte
        </label>
        <label class="inline">
          <input type="checkbox" checked={s.voice} onChange={() => dispatch({ type: 'UPDATE_SETTINGS', patch: { voice: !s.voice } })} /> Sprachausgabe
        </label>
        <label>
          Schmelzdauer Zeitbonus (Min.)
          <input type="number" min="0" max="10" step="0.5" value={s.meltMinutes} onInput={(e) => dispatch({ type: 'UPDATE_SETTINGS', patch: { meltMinutes: Number((e.target as HTMLInputElement).value) } })} data-testid="melt-minutes" />
        </label>
        <label>
          Bonusrätsel ab Restzeit (Min.)
          <input type="number" min="0" max="6" step="0.5" value={s.bonusRiddleThresholdMinutes} onInput={(e) => dispatch({ type: 'UPDATE_SETTINGS', patch: { bonusRiddleThresholdMinutes: Number((e.target as HTMLInputElement).value) } })} />
        </label>
        <label>
          Nachweihnachts-Bonus (🎁)
          <input type="number" min="0" step="10" value={s.followUpBonus} onInput={(e) => dispatch({ type: 'UPDATE_SETTINGS', patch: { followUpBonus: Number((e.target as HTMLInputElement).value) } })} />
        </label>
      </section>
    </div>
  );
}
