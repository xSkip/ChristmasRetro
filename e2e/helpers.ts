import { expect, type BrowserContext, type Page } from '@playwright/test';

export const ELVES = ['Zimtzapfen', 'Glitzerbart', 'Lebkuchennase', 'Funkelmütze', 'Schneeflocke'];

export async function openConsole(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.getByTestId('console')).toBeVisible();
  return page;
}

export async function openBeamer(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto('./#/beamer');
  await expect(page.getByTestId('stage')).toBeVisible();
  return page;
}

export async function createRun(page: Page, team = 'Team Rudolph', elves = ELVES, trial = false) {
  await page.getByTestId('team-name').fill(team);
  await page.getByTestId('elves').fill(elves.join('\n'));
  if (trial) await page.getByTestId('trial').check();
  await page.getByTestId('create-run').click();
  await expect(page.getByTestId('console-where')).toHaveText('Noch nicht gestartet');
}

/** Presses NEXT until the console shows the given station title fragment and phase text. */
export async function nextUntil(page: Page, where: RegExp, max = 80) {
  for (let i = 0; i < max; i++) {
    const text = (await page.getByTestId('console-where').textContent()) ?? '';
    const title = (await page.locator('.c-head h1').textContent()) ?? '';
    if (where.test(`${title} | ${text}`)) return;
    await page.getByTestId('next').click();
  }
  throw new Error(`never reached ${where}`);
}

export async function beamerStation(beamer: Page) {
  return beamer.getByTestId('beamer').getAttribute('data-station');
}
