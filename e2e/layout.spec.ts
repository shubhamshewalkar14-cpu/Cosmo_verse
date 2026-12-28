import { expect, test } from '@playwright/test';

test.use({ trace: 'off' });
const sizes = [[360,800], [390,844], [768,1024], [1024,768], [1366,768], [1920,1080]];
const routes = ['/', '/dashboard', '/solar-system', '/planets', '/galaxy', '/black-hole',
  '/satellites', '/gravity-sandbox', '/missions', '/events', '/exoplanets', '/stellar-evolution',
  '/eclipses', '/surface', '/assistant', '/encyclopedia', '/settings', '/planets?body=earth&mode=map'];

for (const route of routes) {
  test('layout and route: ' + route, async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', r => r.request().url().startsWith(baseURL + '/') ? r.continue() : r.abort());
    // Exercise the supported low-power profile in the viewport matrix.
    // The interaction suite and before/after benchmarks use application defaults.
    await page.addInitScript(() => localStorage.setItem('cosmoverse-settings-v1',
      JSON.stringify({ state: { graphicsQuality: 'low' }, version: 0 })));
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto(route);
    await expect(page.locator(route === '/' ? 'h1' : 'main')).toBeVisible();
    await expect(page.getByText(/^(Loading module|Opening module|Preparing planet and charts)/)).toHaveCount(0);
    await expect(page.getByRole('alert').filter({hasText:'This view'})).toHaveCount(0);
    expect(new URL(page.url()).pathname).toBe(route.split('?')[0]);
    if (route.includes('mode=map')) {
      await expect(page.getByTestId('map-source')).toContainText('Offline');
    }
    for (const [width, height] of sizes) {
      await page.setViewportSize({width, height});
      await page.evaluate(() => new Promise<void>(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const overflow = await page.evaluate(() => {
        const root = document.querySelector('main') ?? document.documentElement;
        return Math.max(root.scrollWidth - root.clientWidth, document.documentElement.scrollWidth - innerWidth);
      });
      expect.soft(overflow, route + ' horizontal overflow at ' + width).toBeLessThanOrEqual(1);
      const issues = await page.evaluate(async () => {
        const problems: string[] = [];
        const tabs = document.querySelectorAll<HTMLButtonElement>('.simulation-tabs button');
        for (const tab of tabs) {
          if (!tab.offsetWidth) continue;
          const rect = tab.getBoundingClientRect();
          if (rect.height < 40 || rect.left < 0 || rect.right > innerWidth) problems.push('target: ' + tab.innerText);
          tab.click();
          await Promise.resolve();
          const sheet = document.getElementById(tab.getAttribute('aria-controls')!);
          if (!sheet?.offsetHeight || sheet.scrollWidth > sheet.clientWidth + 1) problems.push('sheet: ' + tab.innerText);
          tab.click();
          await Promise.resolve();
        }
        return problems;
      });
      expect.soft(issues, route + ' at ' + width).toEqual([]);
      if (process.env.CAPTURE && [360, 1366].includes(width)) {
        await page.screenshot({ path: 'test-results/layout-' + route.replace(/[^a-z-]/g, '') + width + '.jpg' });
      }
    }
    await expect(page.getByText(/WebGL Viewport Unavailable|Earth Map unavailable/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}
