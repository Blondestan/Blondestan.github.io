import { Page, expect } from '@playwright/test';

/** Collects page errors, blocked content and failed scripts, so a test can ask for none. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  return errors;
}

export async function goOutside(page: Page): Promise<void> {
  await page.getByRole('button', { name: /^(Go outside|Set sail)$/ }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('.sign').first()).toBeVisible();
}

/** Runs in a page: the average brightness of a PNG picture, from 0 to 255. */
export async function averageBrightness(picture: string): Promise<number> {
  const bytes = Uint8Array.from(atob(picture), (letter) => letter.charCodeAt(0));
  const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
  canvas.drawImage(image, 0, 0);
  const { data } = canvas.getImageData(0, 0, image.width, image.height);
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
  return sum / (data.length / 4);
}

export function mockProjects(page: Page, projects: unknown[]): Promise<void> {
  return page.route('**/projects.json', (route) => route.fulfill({ json: { projects } }));
}

export const PROJECT = {
  name: 'game',
  description: 'A game',
  language: 'TypeScript',
  topics: ['fun'],
  stars: 1,
  fork: false,
  updated: '2026-01-01',
  repoUrl: 'https://github.com/Blondestan/game',
  siteUrl: '',
  playUrl: '/game/',
};
