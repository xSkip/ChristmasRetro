import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { BONUS_RIDDLE, RIDDLE, STATIONS } from '../src/content/content';
import { createRun, ELVES, nextUntil, openBeamer, openConsole } from './helpers';

test('setup validates input', async ({ context }) => {
  const page = await openConsole(context);
  await page.getByTestId('create-run').click();
  await expect(page.getByTestId('setup-error')).toContainText('Teamnamen');
  await page.getByTestId('team-name').fill('Team X');
  await page.getByTestId('elves').fill('A\nB');
  await page.getByTestId('create-run').click();
  await expect(page.getByTestId('setup-error')).toContainText('Mindestens 3');
  await page.getByTestId('elves').fill('A\nB\na');
  await page.getByTestId('create-run').click();
  await expect(page.getByTestId('setup-error')).toContainText('einmal');
});

test('full retro with two synchronised windows', async ({ context }) => {
  const consolePage = await openConsole(context);
  const beamer = await openBeamer(context);
  await expect(beamer.getByTestId('title-screen')).toBeVisible();

  await createRun(consolePage);
  await expect(beamer.getByTestId('title-screen')).toContainText('Team Rudolph');

  // Start → intro briefing
  await consolePage.getByTestId('next').click();
  await expect(beamer.getByTestId('beamer')).toHaveAttribute('data-station', 'intro');
  await expect(beamer.getByTestId('briefing')).toBeVisible();

  // Intro work → names step shows the elves
  await nextUntil(consolePage, /Elfennamen/);
  for (const e of ELVES) await expect(beamer.getByTestId('elf-names')).toContainText(e);
  await consolePage.keyboard.press('1'); // keystone "accepted"
  await nextUntil(consolePage, /Notruf.*Missions-Check/);
  await expect(beamer.getByTestId('ks-accepted')).toHaveAttribute('data-achieved', 'true');
  await expect(beamer.getByTestId('total')).toHaveAttribute('data-value', '50');
  await consolePage.getByTestId('next').click();
  await expect(beamer.getByTestId('reward')).toBeVisible();
  await expect(beamer.getByTestId('rescue-meter').first()).toHaveAttribute('data-value', '10');

  // Riddle: buy one hint, solve
  await nextUntil(consolePage, /Krimi.*Ja\/Nein/);
  await expect(beamer.getByTestId('riddle')).toContainText(RIDDLE.text);
  await expect(beamer.getByTestId('riddle')).not.toContainText(RIDDLE.solution);
  await consolePage.getByTestId('buy-hint').click();
  await expect(beamer.getByTestId('hints')).toContainText(RIDDLE.hints[0]);
  await expect(beamer.getByTestId('riddle')).not.toContainText(RIDDLE.hints[1]);
  await consolePage.getByTestId('riddle-solved').click();
  await expect(beamer.getByTestId('solution')).toContainText(RIDDLE.solution);
  // solved within seconds → bonus riddle offered
  await consolePage.getByTestId('start-bonus').click();
  await expect(beamer.getByTestId('bonus-riddle')).toContainText(BONUS_RIDDLE.text);
  await expect(beamer.getByTestId('bonus-riddle')).not.toContainText(BONUS_RIDDLE.solution);
  await consolePage.getByTestId('bonus-solved').click();
  await expect(beamer.getByTestId('bonus-solution')).toContainText(BONUS_RIDDLE.solution);
  await consolePage.getByTestId('next').click(); // → check
  // 50 intro + 100 solved + 50 time (5 full minutes left) + 50 bonus − 30 hint
  await expect(beamer.getByTestId('total')).toHaveAttribute('data-value', '220');

  // Mission 1: check all manual keystones via keyboard
  await nextUntil(consolePage, /Geschenkfabrik.*Missions-Check/);
  for (const k of ['1', '2', '3', '4', '5']) await consolePage.keyboard.press(k);
  await expect(beamer.getByTestId('ks-bottleneck')).toHaveAttribute('data-achieved', 'true');
  await expect(beamer.getByTestId('ks-timebox')).toHaveAttribute('data-achieved', 'true');
  await expect(beamer.getByTestId('station-total')).toHaveAttribute('data-value', '270');

  // Undo the last keystone and redo it
  await consolePage.getByTestId('undo').click();
  await expect(beamer.getByTestId('ks-example')).toHaveAttribute('data-achieved', 'false');
  await consolePage.keyboard.press('5');

  // Surprise card
  await nextUntil(consolePage, /Überraschungskarte.*Karte/);
  await consolePage.getByTestId('draw-card').click();
  await expect(beamer.locator('.card.flipped')).toBeVisible();

  // Secret Santa
  await nextUntil(consolePage, /Secret Santa.*Auslosung/);
  await consolePage.getByTestId('draw-santa').click();
  await expect(beamer.getByTestId('santa-chain').locator('li')).toHaveCount(ELVES.length);
  await nextUntil(consolePage, /Secret Santa.*Überlegen/);
  await expect(beamer.getByTestId('gift-gallery')).toBeVisible();
  await nextUntil(consolePage, /Secret Santa.*überreichen/);
  await consolePage.getByTestId('all-given').click();
  await nextUntil(consolePage, /Secret Santa.*Belohnung/);
  await expect(beamer.getByTestId('reward')).toContainText('POWER-UP');

  // Mission 5 with power-up
  await nextUntil(consolePage, /Weihnachtsrettungsplan.*Arbeit/);
  await expect(beamer.locator('.work-side .powerup-badge')).toBeVisible();

  // Finale
  await nextUntil(consolePage, /Finale · Check-out/);
  await expect(beamer.getByTestId('checkout')).toBeVisible();
  await consolePage.keyboard.press('1');
  await nextUntil(consolePage, /Finale · Bilanz/);
  await expect(beamer.getByTestId('summary')).toBeVisible();
  await expect(beamer.getByTestId('team-title')).toContainText('Euer Teamtitel');
  await nextUntil(consolePage, /Finale · Ranking/);
  await expect(beamer.getByTestId('ranking-teaser')).toBeVisible();
  await consolePage.getByTestId('reveal-ranking').click();
  await expect(beamer.getByTestId('ranking-row')).toHaveCount(1);
  await expect(beamer.getByTestId('all-teams')).toContainText('erste Team');

  // Admin shows the entry
  await consolePage.getByTestId('tab-admin').click();
  await expect(consolePage.getByTestId('admin-ranking')).toContainText('Team Rudolph');
});

test('projector never shows facilitator-only content (FA-03)', async ({ context }) => {
  const consolePage = await openConsole(context);
  const beamer = await openBeamer(context);
  await createRun(consolePage);
  const secrets = [
    RIDDLE.solution,
    RIDDLE.solvedWhen,
    ...RIDDLE.hints,
    BONUS_RIDDLE.solution,
    ...STATIONS.map((s) => s.moderation),
    ...STATIONS.flatMap((s) => s.tips ?? []),
    ...STATIONS.flatMap((s) => s.keystones.map((k) => k.rule).filter((r): r is string => !!r)),
  ];
  for (let i = 0; i < 60; i++) {
    const text = (await beamer.locator('body').textContent()) ?? '';
    for (const s of secrets) expect(text, `leaked: ${s.slice(0, 40)}`).not.toContain(s.slice(0, 60));
    const where = (await consolePage.getByTestId('console-where').textContent()) ?? '';
    if (where.includes('Abschluss')) break;
    await consolePage.getByTestId('next').click();
    await beamer.waitForTimeout(30);
  }
});

test('reload of console and projector resumes at the same place (FA-05/13/115)', async ({ context }) => {
  const consolePage = await openConsole(context);
  await createRun(consolePage);
  await nextUntil(consolePage, /Rentiere.*Arbeit/);
  await consolePage.keyboard.press('ArrowRight');
  await consolePage.reload();
  await expect(consolePage.getByTestId('console-where')).toContainText('Austausch');
  const beamer = await openBeamer(context);
  await expect(beamer.getByTestId('beamer')).toHaveAttribute('data-station', 'm2');
  await expect(beamer.getByTestId('work')).toHaveAttribute('data-step', 'share');
  await beamer.reload();
  await expect(beamer.getByTestId('work')).toHaveAttribute('data-step', 'share');
});

test('skip surprise card, timer pause, schedule clock', async ({ context }) => {
  const page = await openConsole(context);
  await createRun(page);
  await nextUntil(page, /Geschenkfabrik.*Arbeit/);
  await expect(page.getByTestId('toggle-timer')).toHaveText(/Pause/);
  await page.keyboard.press(' ');
  await expect(page.getByTestId('toggle-timer')).toHaveText(/Start/);
  await expect(page.getByTestId('overall-clock')).toContainText('Ist');
  await nextUntil(page, /Überraschungskarte.*Briefing/);
  page.once('dialog', (d) => d.accept());
  await page.getByTestId('skip-station').click();
  await expect(page.locator('.c-head h1')).toContainText('Secret Santa');
});

test('ranking over several teams, trial excluded, export/import (FA-110..114)', async ({ context }) => {
  const page = await openConsole(context);
  // Seed two earlier teams + one trial run
  await page.evaluate(() => {
    const mk = (id: string, teamName: string, total: number, isTrial = false) => ({
      id, teamName, elves: [], title: 'Die Elfen-Allianz', badges: ['alliance'], total, stationTotals: {}, finishedAt: Date.now() - 1e6, isTrial, followUpDone: false,
    });
    localStorage.setItem(
      'christmas-retro/v1',
      JSON.stringify({ version: 1, settings: {}, current: null, undo: [], history: [mk('a', 'Team Blitzen', 900), mk('b', 'Team Comet', 400), mk('t', 'Probe', 9999, true)] }),
    );
  });
  await page.reload();
  await createRun(page, 'Team Donner');
  const beamer = await openBeamer(context);
  await nextUntil(page, /Finale · Ranking/);
  await page.getByTestId('reveal-ranking').click();
  await expect(beamer.getByTestId('ranking-row')).toHaveCount(3);
  await expect(beamer.locator('[data-testid="ranking-row"][data-visible="true"]')).toHaveCount(3, { timeout: 8000 });
  await expect(beamer.getByTestId('ranking')).not.toContainText('Probe');
  await expect(beamer.getByTestId('all-teams')).toContainText('Gemeinsam');
  await expect(beamer.locator('.ranking-list li').first()).toContainText('Team Blitzen');

  // export
  await page.getByTestId('tab-admin').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export').click()]);
  const path = await download.path();
  // wipe and import
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByTestId('tab-admin').click();
  await expect(page.getByTestId('admin-ranking')).not.toContainText('Team Blitzen');
  page.once('dialog', (d) => d.accept());
  await page.getByTestId('import-file').setInputFiles(path!);
  await expect(page.getByTestId('admin-msg')).toContainText('Import erfolgreich');
  await expect(page.getByTestId('admin-ranking')).toContainText('Team Blitzen');
  await expect(page.getByTestId('admin-ranking')).toContainText('Team Donner');
  // PNG export
  const [png] = await Promise.all([page.waitForEvent('download'), page.getByTestId('ranking-png').click()]);
  expect(png.suggestedFilename()).toMatch(/\.png$/);

  // ± correction with reason (Team Comet 400 → 340)
  const answers = ['-60', 'Rätsel irrtümlich gewertet'];
  const onDialog = (d: import('@playwright/test').Dialog) => (d.type() === 'prompt' ? d.accept(answers.shift()) : d.accept());
  page.on('dialog', onDialog);
  await page.getByTestId('correct-b').click();
  await expect(page.getByTestId('correction-b-0')).toContainText('60 · Rätsel irrtümlich gewertet');
  await expect(page.getByTestId('admin-ranking').locator('tr', { hasText: 'Team Comet' })).toContainText('340');
  page.off('dialog', onDialog);
});

test('certificate page renders for a finished run', async ({ context }) => {
  const page = await openConsole(context);
  await createRun(page, 'Team Vixen');
  await nextUntil(page, /Finale · Ranking/);
  const [cert] = await Promise.all([context.waitForEvent('page'), page.getByTestId('certificate-link').click()]);
  await expect(cert.getByTestId('certificate')).toContainText('Team Vixen');
  await expect(cert.getByTestId('certificate')).toContainText('Zimtzapfen');
});

test('no requests to foreign domains (NFA-07)', async ({ context }) => {
  const foreign: string[] = [];
  context.on('request', (r) => {
    const u = new URL(r.url());
    if (!['127.0.0.1', 'localhost'].includes(u.hostname) && u.protocol.startsWith('http')) foreign.push(r.url());
  });
  const page = await openConsole(context);
  await createRun(page);
  const beamer = await openBeamer(context);
  await nextUntil(page, /Geschenkfabrik.*Arbeit/);
  await beamer.waitForTimeout(300);
  expect(foreign).toEqual([]);
});

test('works offline after the first visit (NFA-03)', async ({ context }) => {
  const page = await openConsole(context);
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  await page.reload(); // now controlled by the service worker
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('console')).toBeVisible();
  const beamer = await context.newPage();
  await beamer.goto('./#/beamer');
  await expect(beamer.getByTestId('stage')).toBeVisible();
  await context.setOffline(false);
});

test('single-window fallback hides the console until H (FA-04)', async ({ context }) => {
  const page = await context.newPage();
  await page.goto('./#/solo');
  await expect(page.getByTestId('solo-drawer')).toHaveAttribute('data-open', 'false');
  await page.keyboard.press('h');
  await expect(page.getByTestId('solo-drawer')).toHaveAttribute('data-open', 'true');
  await expect(page.getByTestId('console')).toBeVisible();
});

test('projector text has sufficient contrast (NFA-01)', async ({ context }) => {
  const consolePage = await openConsole(context);
  await createRun(consolePage);
  const beamer = await openBeamer(context);
  for (const where of [/Notruf.*Briefing/, /Geschenkfabrik.*Inventur/, /Geschenkfabrik.*Missions-Check/, /Rentiere.*Belohnung/]) {
    await nextUntil(consolePage, where);
    await beamer.waitForTimeout(1200); // let animations settle
    const results = await new AxeBuilder({ page: beamer as never }).withRules(['color-contrast']).analyze();
    expect(results.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ')))).toEqual([]);
  }
});

test('riddle cards stay above the station map (no overflow)', async ({ context }) => {
  const c = await openConsole(context);
  c.on('dialog', (d) => d.accept());
  await createRun(c);
  const b = await openBeamer(context);
  await nextUntil(c, /Krimi.*Ja\/Nein/);
  const mapTop = async () => (await b.getByTestId('map').boundingBox())?.y ?? 970;
  const cardsBottom = async () => Math.max(...(await b.locator('.riddle-card').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().bottom))));
  // worst case 1: two hints + revealed solution
  await c.getByTestId('buy-hint').click();
  await c.getByTestId('buy-hint').click();
  await c.getByTestId('riddle-reveal').click();
  await expect(b.getByTestId('solution')).toBeVisible();
  expect(await cardsBottom()).toBeLessThanOrEqual(await mapTop());
  // worst case 2: solved with hints + bonus riddle revealed
  await c.getByTestId('undo').click();
  await c.getByTestId('riddle-solved').click();
  await c.getByTestId('start-bonus').click();
  await c.getByTestId('bonus-reveal').click();
  await expect(b.getByTestId('bonus-solution')).toBeVisible();
  expect(await cardsBottom()).toBeLessThanOrEqual(await mapTop());
});
