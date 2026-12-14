import { useState } from 'preact/hooks';
import { randomElfName, validateElves } from '../game/names';
import type { Action } from '../game/state';
import type { AppState } from '../game/types';
import { openBeamer } from './Console';

export function Setup({ state, dispatch }: { state: AppState; dispatch: (a: Action) => void }) {
  const [team, setTeam] = useState('');
  const [elves, setElves] = useState('');
  const [trial, setTrial] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const elfList = elves.split('\n').map((e) => e.trim()).filter(Boolean);

  const create = () => {
    if (!team.trim()) return setError('Bitte einen Teamnamen eingeben.');
    // Elf names may also be collected later in the "Notruf" station; allow an empty list here.
    if (elfList.length > 0) {
      const err = validateElves(elfList);
      if (err) return setError(err);
    }
    if (state.history.some((h) => h.teamName.toLocaleLowerCase('de') === team.trim().toLocaleLowerCase('de') && !h.isTrial) && !trial) {
      if (!confirm(`Es gibt schon einen Durchlauf von „${team.trim()}“ im Ranking. Trotzdem anlegen?`)) return;
    }
    setError(null);
    dispatch({ type: 'NEW_RUN', id: `run-${Date.now()}`, teamName: team, elves: elfList, isTrial: trial });
  };

  return (
    <div class="setup" data-testid="setup">
      <section class="c-box">
        <h1>🎄 Neuer Durchlauf</h1>
        <label>
          Teamname
          <input value={team} onInput={(e) => setTeam((e.target as HTMLInputElement).value)} placeholder="z. B. Team Rudolph" data-testid="team-name" />
        </label>
        <label>
          Elfennamen (einer pro Zeile – geht auch später im Notruf)
          <textarea rows={8} value={elves} onInput={(e) => setElves((e.target as HTMLTextAreaElement).value)} data-testid="elves" />
        </label>
        <button onClick={() => setElves((elves.trim() ? elves.trim() + '\n' : '') + randomElfName())}>✨ Namensvorschlag</button>
        <label class="inline">
          <input type="checkbox" checked={trial} onChange={() => setTrial(!trial)} data-testid="trial" /> Probelauf (zählt nicht im Ranking)
        </label>
        {error && (
          <p class="error" data-testid="setup-error">
            {error}
          </p>
        )}
        <button class="big primary" onClick={create} data-testid="create-run">
          Durchlauf anlegen
        </button>
      </section>
      <section class="c-box">
        <h2>Checkliste vor dem Start</h2>
        <ol>
          <li>Bildschirm erweitern (Windows: Win + P → „Erweitern“).</li>
          <li>
            <button onClick={openBeamer}>📽️ Beamer-Fenster öffnen</button>, auf den Beamer ziehen, dort <kbd>F</kbd> für Vollbild.
          </li>
          <li>Benachrichtigungen (Teams/Outlook) ausschalten.</li>
          <li>Ton testen.</li>
        </ol>
      </section>
    </div>
  );
}
