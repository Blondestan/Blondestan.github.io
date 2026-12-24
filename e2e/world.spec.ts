import { expect, test } from '@playwright/test';
import { PROJECT, goOutside, mockProjects, watchErrors } from './helpers';

const LEAVE = { spring: 'Go outside', summer: 'Set sail', autumn: 'Go outside', winter: 'Go outside' };

for (const [season, leave] of Object.entries(LEAVE)) {
  test(`${season}: the scroll opens, rolls away and shows the world`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(`/?season=${season}`);
    await expect(page.locator('html')).toHaveAttribute('data-season', season);
    await expect(page.getByRole('dialog', { name: 'About David Ivušić' })).toBeVisible();
    await expect(page.getByRole('button', { name: leave, exact: true })).toBeAttached();
    await goOutside(page);
    expect(errors).toEqual([]);
  });
}

test('the season follows the date when the address does not name one', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 9, 10));
  await page.goto('/?season=nonsense');
  await expect(page.locator('html')).toHaveAttribute('data-season', 'autumn');
});

test('a click outside and the Escape key both close the introduction', async ({ page }) => {
  for (const close of [() => page.mouse.click(5, 300), () => page.keyboard.press('Escape')]) {
    await page.goto('/?season=spring');
    await expect(page.getByRole('dialog')).toBeVisible();
    await close();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
});

test('moving the mouse moves the traveller through the world', async ({ page }) => {
  await page.goto('/?season=spring');
  await goOutside(page);
  const sign = page.locator('.anchor').first();
  await page.mouse.move(300, 300);
  const before = await sign.getAttribute('style');
  await page.mouse.move(480, 560);
  await expect(async () => expect(await sign.getAttribute('style')).not.toBe(before)).toPass();
});

test('a sign leads to the project scroll and its own page, and back without the introduction', async ({ page }) => {
  await page.goto('/?season=winter');
  await goOutside(page);
  // Signs move with the camera, so the click goes straight to the element.
  await page.getByRole('button', { name: /^Graphy server/ }).dispatchEvent('click');
  await expect(page.getByRole('dialog', { name: 'Graphy server' })).toBeVisible();
  await page.getByRole('link', { name: 'Check it out' }).click();
  await expect(page).toHaveURL('/project/graphy_server?season=winter');
  await expect(page.getByRole('heading', { name: 'Graphy server' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to the world' }).click();
  await expect(page.locator('.sign').first()).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-season', 'winter');
});

test('every project is in the list, also without WebGL', async ({ page }) => {
  await page.addInitScript(() => (HTMLCanvasElement.prototype.getContext = () => null));
  await page.goto('/?season=summer');
  await expect(page.getByText('cannot draw the 3D world')).toBeAttached();
  await page.getByRole('button', { name: 'Set sail' }).click();
  const list = page.getByRole('dialog', { name: 'All projects' });
  await expect(list.getByRole('listitem')).toHaveCount(4);
  await list.getByRole('button', { name: /Seasonal tic tac toe/ }).click();
  await expect(page.getByRole('link', { name: 'Check it out' })).toBeVisible();
});

test('an empty list and a missing list both leave a working page', async ({ page }) => {
  await mockProjects(page, []);
  await page.goto('/?season=spring');
  await page.getByRole('button', { name: 'Go outside' }).click();
  await page.getByRole('button', { name: 'All projects' }).click();
  await expect(page.getByText('There are no public projects yet.')).toBeVisible();

  await page.route('**/projects.json', (route) => route.fulfill({ status: 500 }));
  await page.reload();
  await page.getByRole('button', { name: 'Go outside' }).click();
  await page.getByRole('button', { name: 'All projects' }).click();
  await expect(page.getByText('did not load')).toBeVisible();
});

test('a world with many projects still starts', async ({ page }) => {
  await mockProjects(
    page,
    Array.from({ length: 60 }, (_, i) => ({ ...PROJECT, name: `project-${i}` })),
  );
  await page.goto('/?season=autumn');
  await goOutside(page);
  await expect(page.locator('.anchor')).toHaveCount(60);
});

test('nothing is wider than a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ['/?season=summer', '/project/seasonal-tic-tac-toe?season=summer']) {
    await page.goto(path);
    await expect(page.locator('h1:visible')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
});
