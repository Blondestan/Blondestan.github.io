import { expect, test } from '@playwright/test';
import profile from '../content/profile.json' with { type: 'json' };
import { PROJECT, averageBrightness, goOutside, mockProjects, watchErrors } from './helpers';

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

test('the light follows the clock, and evening comes sooner in winter', async ({ page }) => {
  for (const [month, light] of [
    [11, 'night'],
    [5, 'day'],
  ] as const) {
    await page.clock.setFixedTime(new Date(2026, month, 24, 17, 30));
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-light', light);
  }
});

for (const season of Object.keys(LEAVE)) {
  test(`${season}: the night is darker than the day, and draws without errors`, async ({ page, context }) => {
    const errors = watchErrors(page);
    const brightness: number[] = [];
    const reader = await context.newPage();
    for (const time of ['12:00', '23:59']) {
      await page.goto(`/?season=${season}&time=${time}`);
      await goOutside(page);
      const picture = (await page.screenshot()).toString('base64');
      brightness.push(await reader.evaluate(averageBrightness, picture));
    }
    expect(brightness[1]).toBeLessThan(brightness[0] * 0.75);
    expect(brightness[1]).toBeGreaterThan(20);
    expect(errors).toEqual([]);
  });
}

test('a page left open into a new season keeps the right length of day', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 30, 12) });
  await page.goto('/project/graphy_server');
  await expect(page.locator('html')).toHaveAttribute('data-season', 'autumn');
  await page.clock.fastForward('29:30:00');
  await expect(page.locator('html')).toHaveAttribute('data-light', 'night');
});

test('the focus outline stands out from the night', async ({ page }) => {
  await page.goto('/project/graphy_server?season=spring&time=23:00');
  const back = page.getByRole('link', { name: 'Back to the world' });
  await expect(back).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(back).toBeFocused();
  // The paper colour of spring.
  await expect(back).toHaveCSS('outline-color', 'rgb(251, 240, 217)');
});

test('a page without the world also gets dark while it is open', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 24, 12) });
  await page.goto('/project/graphy_server');
  await expect(page.locator('html')).toHaveAttribute('data-light', 'day');
  await page.clock.fastForward('08:00:00');
  await expect(page.locator('html')).toHaveAttribute('data-light', 'night');
});

test('a chosen time stays while moving between pages, and a wrong one is ignored', async ({ page }) => {
  await page.goto('/project/graphy_server?season=winter&time=23:00');
  await expect(page.locator('html')).toHaveAttribute('data-light', 'night');
  await page.getByRole('link', { name: 'Back to the world' }).click();
  await expect(page).toHaveURL(/season=winter&time=23(:|%3A)00$/);
  await page.clock.setFixedTime(new Date(2026, 5, 24, 12));
  await page.goto('/?time=99:99');
  await expect(page.locator('html')).toHaveAttribute('data-light', 'day');
});

test('a click outside and the Escape key both close the introduction', async ({ page }) => {
  for (const close of [() => page.mouse.click(5, 300), () => page.keyboard.press('Escape')]) {
    await page.goto('/?season=spring');
    await expect(page.getByRole('dialog')).toBeVisible();
    await close();
    await expect(page.getByRole('dialog')).toBeHidden();
  }
});

test('every certificate on the scroll links to its proof', async ({ page }) => {
  await page.goto('/');
  for (const { title, url } of profile.certifications) {
    const link = page.getByRole('link', { name: title });
    await expect(link).toHaveAttribute('href', url);
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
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

test('a playable project opens at its own address, and the way back skips the introduction', async ({ page }) => {
  await page.route('**/seasonal-tic-tac-toe/', (route) => route.fulfill({ contentType: 'text/html', body: '<a href="/">Main page</a>' }));
  await page.goto('/');
  await goOutside(page);
  await page.getByRole('button', { name: /^Seasonal tic tac toe/ }).dispatchEvent('click');
  await expect(page.getByRole('link', { name: 'See the code on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/Blondestan/seasonal-tic-tac-toe',
  );
  await page.getByRole('link', { name: 'Check it out' }).click();
  await expect(page).toHaveURL('/seasonal-tic-tac-toe/');
  await page.getByRole('link', { name: 'Main page' }).click();
  await expect(page.locator('.sign').first()).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'About David Ivušić' })).toBeVisible();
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

test('a project chosen from the list is where the traveller goes, with the mouse at rest', async ({ page }) => {
  test.slow();
  await page.goto('/?season=spring');
  await goOutside(page);
  const sign = page.locator('.anchor').nth(3);
  await expect(sign).not.toHaveClass(/focused/);
  await page.getByRole('button', { name: 'All projects' }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Seasonal tic tac toe/ })
    .click();
  await expect(page.getByRole('link', { name: 'Check it out' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sign).toHaveClass(/focused/, { timeout: 60_000 });
  await expect(page.getByRole('button', { name: 'All projects' })).toBeFocused();
});

test('selecting text past the edge of the scroll keeps it open', async ({ page }) => {
  await page.goto('/?season=spring');
  const heading = page.getByRole('heading', { name: 'David Ivušić' });
  await expect(heading).toBeInViewport();
  await page.waitForTimeout(900);
  const box = (await heading.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(10, box.y + 20, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('a lost graphics context or a failed download leads to the list', async ({ page }) => {
  await page.goto('/?season=winter');
  await goOutside(page);
  await page.evaluate(() => document.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost')));
  await expect(page.getByText('cannot draw the 3D world')).toBeVisible();

  await page.route(/chunk-.*\.js/, async (route) => {
    const body = await (await route.fetch()).text();
    return body.includes('WebGLRenderer') ? route.abort() : route.continue();
  });
  await page.reload();
  await page.getByRole('button', { name: 'Go outside' }).click();
  await expect(page.getByRole('dialog', { name: 'All projects' })).toBeVisible();
});

test('on a phone, signs at the edges point to every project', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?season=autumn');
  await goOutside(page);
  await expect(page.locator('.sign:visible')).toHaveCount(4);
  for (const box of await page.locator('.sign').evaluateAll((signs) => signs.map((sign) => sign.getBoundingClientRect().toJSON()))) {
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(390);
  }
});

test('a tap leaves no coloured overlay from the browser', async ({ page }) => {
  await page.goto('/?season=winter');
  await expect(page.locator('.sign').first()).toBeAttached();
  const colors = await page
    .locator('canvas, button, a')
    .evaluateAll((items) => items.map((item) => getComputedStyle(item).getPropertyValue('-webkit-tap-highlight-color')));
  expect(new Set(colors)).toEqual(new Set(['rgba(0, 0, 0, 0)']));
});

test('every visit asks the server for the newest list of projects', async ({ page }) => {
  const network = await page.context().newCDPSession(page);
  await network.send('Network.enable');
  const fromCache: boolean[] = [];
  network.on('Network.responseReceived', ({ response }) => {
    if (response.url.endsWith('/projects.json')) fromCache.push(!!response.fromDiskCache);
  });
  for (const season of ['winter', 'summer']) {
    await page.goto(`/project/graphy_server?season=${season}`);
    await expect(page.getByRole('heading', { name: 'Graphy server' })).toBeVisible();
  }
  expect(fromCache).toEqual([false, false]);
});

test('nothing is wider than a phone screen, even with a long name', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await mockProjects(page, [{ ...PROJECT, name: 'x'.repeat(100), playUrl: '' }]);
  for (const path of ['/?season=summer', `/project/${'x'.repeat(100)}`]) {
    await page.goto(path);
    await expect(page.locator('h1:visible')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const clipped = await page
      .locator('.sheet:visible')
      .evaluateAll((sheets) => sheets.some((sheet) => sheet.scrollWidth > sheet.clientWidth));
    expect(clipped).toBe(false);
  }
});
