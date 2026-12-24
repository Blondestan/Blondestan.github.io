import { expect, test } from '@playwright/test';
import { PROJECT, mockProjects } from './helpers';

test('text from GitHub is never run as HTML or script', async ({ page }) => {
  const attack = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>';
  await mockProjects(page, [{ ...PROJECT, description: attack, language: attack, topics: [attack], playUrl: '' }]);
  await page.goto('/project/game');
  await expect(page.getByText(attack).first()).toBeVisible();
  expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
});

test('dangerous links are neutralised', async ({ page }) => {
  await mockProjects(page, [{ ...PROJECT, siteUrl: 'javascript:alert(1)', playUrl: '//evil.example/' }]);
  await page.goto('/project/game');
  await expect(page.getByRole('link', { name: 'See the code on GitHub' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open its website' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Open it', exact: true })).toHaveCount(0);
});

test('the content policy blocks inline scripts, eval and other servers', async ({ page }) => {
  await page.goto('/project/graphy_server');
  await expect(page.getByRole('heading', { name: 'Graphy server' })).toBeVisible();
  const result = await page.evaluate(async () => {
    const script = document.createElement('script');
    script.textContent = 'window.inline = 1';
    document.body.append(script);
    const button = document.createElement('button');
    button.setAttribute('onclick', 'window.handler = 1');
    document.body.append(button);
    button.click();
    const outside = await fetch('https://example.com/').then(
      () => 'open',
      () => 'blocked',
    );
    return { inline: 'inline' in window, handler: 'handler' in window, outside };
  });
  expect(result).toEqual({ inline: false, handler: false, outside: 'blocked' });
});

for (const path of [
  '/project/..%2f..%2fetc',
  '/project/%3Cscript%3Ealert(1)%3C%2Fscript%3E',
  '/project/__proto__',
  '/project/constructor',
]) {
  test(`an unknown project stays harmless: ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: 'No such project' })).toBeVisible();
    await expect(page.getByRole('link')).toHaveCount(1);
  });
}
