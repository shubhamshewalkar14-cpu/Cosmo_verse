import { test, expect } from '@playwright/test';

test.beforeEach(async ({page,baseURL}) => {
  await page.route('**/*', r => r.request().url().startsWith(baseURL + '/') ? r.continue() : r.abort());
});

test('sidebar groups, favorites, onboarding and keyboard search persist without loading Cesium', async ({page}) => {
  const globe: string[] = [];
  page.on('request', r => { if (/cesium|EarthMapExplorer|countries.geojson/i.test(r.url())) globe.push(r.url()); });
  await page.goto('/dashboard');
  await page.getByRole('button',{name:'Dismiss'}).click();
  await page.getByRole('button',{name:'Favorite Solar System'}).click();
  await page.getByRole('button',{name:'Explore',exact:true}).click();
  await page.reload();
  await expect(page.getByRole('button',{name:'Explore',exact:true})).toHaveAttribute('aria-expanded','false');
  await expect(page.getByRole('link',{name:'Favorites: Solar System'})).toBeVisible();
  await expect(page.getByText('Start Your Journey')).toHaveCount(0);
  const trigger = page.getByRole('button',{name:'Search destinations'});
  await trigger.focus();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('combobox');
  await expect(search).toBeFocused();
  await search.press('ArrowDown');
  await expect(page.getByRole('option',{selected:true})).toContainText('Solar System');
  await search.press('ArrowUp');
  await search.press('Escape');
  await expect(trigger).toBeFocused();
  await page.keyboard.press('Meta+k');
  await search.fill('Mars');
  await expect(page.locator('mark').first()).toHaveText('Mars');
  await search.press('Enter');
  await expect(page).toHaveURL(/body=mars/);
  await expect(page.locator('main canvas')).toBeVisible();
  await trigger.click();
  await expect(page.getByRole('dialog').getByRole('button',{name:'Mars'})).toBeVisible();
  expect(globe).toEqual([]);
});

test('mobile navigation and palette keep focus in modal', async ({page}) => {
  await page.setViewportSize({width:360,height:800});
  await page.goto('/dashboard');
  await page.getByRole('button',{name:'Open navigation menu'}).click();
  const drawer = page.getByRole('dialog',{name:'Navigation'});
  await drawer.getByRole('button',{name:'Learn'}).click();
  await expect(drawer.getByRole('link',{name:'Encyclopedia'})).toHaveCount(0);
  await drawer.getByRole('link',{name:'Settings'}).click();
  await expect(drawer).toBeHidden();
  await page.getByRole('button',{name:'Search destinations'}).click();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
});

test('failed route download leaves navigation usable and reload is user initiated', async ({page}) => {
  await page.route('**/SettingsPage-*.js', r => r.abort());
  await page.goto('/settings');
  await expect(page.getByRole('alert')).toContainText('required file');
  await page.getByRole('button',{name:'Retry', exact:true}).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.unroute('**/SettingsPage-*.js');
  await page.getByRole('button',{name:'Reload Module'}).click();
  await expect(page.locator('main h1')).toBeVisible();
});

for (const manual of [true,false]) test('backend recovery ' + (manual ? 'by button' : 'automatic'), async ({page}) => {
  let online = false;
  await page.route('**/api/health', r => online ? r.fulfill({json:{status:'ok'}}) : r.abort());
  await page.route('**/api/nasa/apod', r => online ? r.fulfill({json:{
    title:'Recovered data', date:'2026-12-28', source:'fixture', provenance:'CACHED', url:'', explanation:'Example',
  }}) : r.abort());
  await page.goto('/dashboard');
  const retry = page.getByRole('button',{name:'Retry Backend'});
  await expect(retry).toBeVisible();
  online = true;
  if (manual) await retry.click();
  await expect(page.getByText('API connected',{exact:true}).first()).toBeVisible();
  await expect(page.getByText('Recovered data')).toBeVisible();
  await expect(page.getByText('Cached data')).toBeVisible();
});
