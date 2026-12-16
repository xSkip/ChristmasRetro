// Usage: node scripts/screenshots.mjs <baseUrl> <outDir> [scale]
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
const [base = 'http://127.0.0.1:4173/', out = 'screenshots', scale = '1'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: Number(scale) });
const c = await ctx.newPage();
await c.goto(base);
await c.evaluate(() => localStorage.clear());
await c.reload();
await c.getByTestId('team-name').fill('Team Rudolph');
await c.getByTestId('elves').fill('Zimtzapfen\nGlitzerbart\nLebkuchennase\nFunkelmütze\nSchneeflocke\nMarzipanherz');
await c.getByTestId('create-run').click();
const b = await ctx.newPage();
await b.goto(base + '#/beamer');
let n = 0;
const shot = async (name) => { await b.waitForTimeout(1300); await b.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` }); };
await shot('title');
await c.screenshot({ path: `${out}/00-console-start.png` });
const next = () => c.getByTestId('next').click();
const where = async () => `${await c.locator('.c-head h1').textContent()} ${await c.getByTestId('console-where').textContent()}`;
const seen = new Set();
for (let i = 0; i < 70; i++) {
  await next();
  const w = await where();
  if (seen.has(w)) break;
  seen.add(w);
  if (w.includes('Krimi') && w.includes('Ja/Nein')) { await shot('riddle-questions'); await c.getByTestId('buy-hint').click(); await c.getByTestId('riddle-solved').click(); await c.getByTestId('start-bonus').click(); }
  if (w.includes('Geschenkfabrik') && w.includes('Missions-Check')) { for (const k of '1245') await c.keyboard.press(k); }
  if (w.includes('Überraschungskarte') && w.includes('Karte')) await c.getByTestId('draw-card').click();
  if (w.includes('Secret Santa') && w.includes('Auslosung')) await c.getByTestId('draw-santa').click();
  if (w.includes('Secret Santa') && w.includes('überreichen')) { await c.getByTestId('given-0').check(); await c.getByTestId('given-1').check(); }
  if (w.includes('Secret Santa') && w.includes('Missions-Check')) await c.getByTestId('all-given').click();
  if (w.includes('Finale · Ranking')) { await shot('ranking-teaser'); await c.getByTestId('reveal-ranking').click(); await b.waitForTimeout(2500); }
  await shot(w.replace(/[^\wäöüÄÖÜß]+/g, '-').slice(0, 60));
  if (w.includes('Geschenkfabrik') && w.includes("Inventur")) await c.screenshot({ path: `${out}/00-console-m1.png` });
  if (w.includes('Abschluss')) break;
}
await browser.close();
console.log('screenshots:', n);
