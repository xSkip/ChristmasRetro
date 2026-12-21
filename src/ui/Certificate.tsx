import { BADGES } from '../content/content';
import { loadState } from '../game/storage';
import { entryPoints } from '../game/ranking';

/** Printable A4 landscape certificate (FA-106). Saved as PDF via the print dialog. */
export function Certificate({ id }: { id: string }) {
  const state = loadState(localStorage);
  const e = state.history.find((h) => h.id === id);
  if (!e) return <p class="cert-missing">Kein abgeschlossener Durchlauf mit dieser ID gefunden.</p>;
  const fields = ['Beobachtetes Problem', 'Gewünschte Verbesserung', 'Experiment für die nächsten zwei Sprints', 'Woran erkennen wir Erfolg?', 'Wer achtet auf die Umsetzung?', 'Review-Termin'];
  return (
    <div class="cert-page">
      <div class="no-print cert-actions">
        <button class="big primary" onClick={() => print()}>
          🖨️ Drucken / Als PDF speichern
        </button>
        <span>Im Druckdialog „Als PDF speichern“ und Querformat wählen.</span>
      </div>
      <article class="certificate" data-testid="certificate">
        <header>
          <h1>🎄 Christmas Promise 🎄</h1>
          <p class="cert-sub">Hiermit bestätigt der Nordpol: Weihnachten wurde gerettet von</p>
          <h2>{e.teamName}</h2>
          <p class="cert-title">
            „{e.title}“ · {entryPoints(e, state.settings.followUpBonus).toLocaleString('de-AT')} Geschenke gerettet
          </p>
          <p class="cert-badges">
            {e.badges.map((b) => `${BADGES[b]?.emoji ?? ''} ${BADGES[b]?.name ?? b}`).join('  ·  ')}
          </p>
        </header>
        <section class="cert-fields">
          {fields.map((f) => (
            <div class="cert-field" key={f}>
              <span>{f}:</span>
              <span class="line" />
            </div>
          ))}
        </section>
        <footer>
          <p class="cert-elves">Unterzeichnet von den Elfen: {e.elves.join(' · ') || '________________'}</p>
          <p class="cert-date">
            Nordpol, {new Date(e.finishedAt).toLocaleDateString('de-AT')} · 🎅 Santa Claus, Head of Christmas Operations
          </p>
        </footer>
      </article>
    </div>
  );
}
