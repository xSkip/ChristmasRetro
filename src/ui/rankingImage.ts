import { rankEntries, totalAllTeams } from '../game/ranking';
import type { AppState } from '../game/types';

const FONT = "'Fraunces Variable', Georgia, serif";

/** Renders the ranking as a 1920×1080 PNG (FA-114). */
export function renderRankingCanvas(state: AppState): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 1920;
  c.height = 1080;
  const g = c.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, '#1d2b22');
  bg.addColorStop(1, '#3b1414');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1920, 1080);

  g.fillStyle = '#f6e7c1';
  g.textAlign = 'center';
  g.font = `bold 80px ${FONT}`;
  g.fillText('🏆 Das Christmas-Rescue-Ranking', 960, 140);
  g.font = `36px ${FONT}`;
  g.fillStyle = '#e8c872';
  g.fillText(`Gemeinsam ${totalAllTeams(state.history, state.settings.followUpBonus).toLocaleString('de-AT')} Geschenke gerettet`, 960, 210);

  const ranked = rankEntries(state.history, state.settings.followUpBonus).slice(0, 10);
  const rowH = Math.min(78, 760 / Math.max(1, ranked.length));
  ranked.forEach((r, i) => {
    const y = 280 + i * rowH;
    g.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)';
    g.fillRect(260, y, 1400, rowH - 8);
    g.fillStyle = '#f6e7c1';
    g.textAlign = 'left';
    g.font = `bold ${Math.round(rowH * 0.5)}px ${FONT}`;
    g.fillText(`${r.rank}.`, 290, y + rowH * 0.62);
    g.fillText(r.entry.teamName, 400, y + rowH * 0.62);
    g.font = `${Math.round(rowH * 0.32)}px ${FONT}`;
    const size = r.entry.elves.length;
    if (size > 0) {
      g.fillStyle = '#cdbf9b';
      g.fillText(`👥 ${size}`, 960, y + rowH * 0.6);
    }
    g.fillStyle = '#e8c872';
    g.fillText(r.entry.title, 1060, y + rowH * 0.6);
    g.textAlign = 'right';
    g.fillStyle = '#f6e7c1';
    g.font = `bold ${Math.round(rowH * 0.5)}px ${FONT}`;
    g.fillText(`${r.points.toLocaleString('de-AT')} 🎁`, 1630, y + rowH * 0.62);
  });
  g.textAlign = 'center';
  g.font = `28px ${FONT}`;
  g.fillStyle = '#cdbf9b';
  g.fillText(`Stand ${new Date().toLocaleDateString('de-AT')} · 👥 = Personen im Team · Merry Christmas! 🎄`, 960, 1050);
  return c;
}

export function downloadRankingPng(state: AppState) {
  const c = renderRankingCanvas(state);
  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `christmas-ranking-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
}
