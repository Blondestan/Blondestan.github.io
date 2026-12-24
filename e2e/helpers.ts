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
