import { expect, test, type Page } from '@playwright/test';
const BUNDLED_SATELLITES = [{
  id: 'iss', name: 'ISS (ZARYA)', noradId: '25544', category: 'station', operator: 'International',
  tleLine1: '1 25544U 98067A   25015.51234567  .00016717  00000-0  30152-3 0  9995',
  tleLine2: '2 25544  51.6416 142.3456 0006789 215.1234 144.9876 15.49812345491234',
  epochIso: '2025-01-15T12:17:46.665888Z', description: 'ISS', provenance: 'OFFLINE', source: 'fixture',
}];

const mapPath = '/planets?body=earth&mode=map';
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.beforeEach(async ({ page, baseURL }) => {
  await page.route('**/*', route => {
    const url = route.request().url();
    if (url.startsWith(baseURL + '/')) return route.continue();
    if (url.includes('/api/')) return route.fulfill({ status: 503, json: { detail: 'unavailable' } });
    return route.abort();
  });
});

test('switch worlds and Earth lighting without accumulating canvases', async ({ page }) => {
  await page.goto('/planets?body=earth');
  const canvas = page.locator('main canvas');
  await expect(canvas).toBeVisible();
  for (const mode of ['Night', 'Realistic', 'Daylight']) {
    await button(page, mode).click();
    await expect(button(page, mode)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Mode: ' + mode.toLowerCase(), { exact: false })).toBeVisible();
  }
  for (const planet of ['Mars', 'Saturn', 'Sun', 'Earth']) {
    await button(page, planet).click();
    expect(new URL(page.url()).searchParams.get('body')).toBe(planet.toLowerCase());
    await expect(button(page, planet)).toHaveAttribute('aria-pressed', 'true');
    await expect(button(page, 'Earth Map')).toHaveCount(planet === 'Earth' ? 1 : 0);
    await expect(canvas).toHaveCount(1);
  }
});

test('single imagery request, real fallback, zoom, history, direct link and reload', async ({ page }) => {
  let streetRequests = 0;
  let offlineRequests = 0;
  page.on('request', request => {
    if (request.url().endsWith('/textures/2k_earth_daymap.jpg')) offlineRequests++;
  });
  await page.route('https://tile.openstreetmap.org/**', route => {
    streetRequests++;
    return route.abort();
  });
  let esriRequests = 0;
  await page.route('https://services.arcgisonline.com/**', route => {
    esriRequests++;
    return route.abort();
  });
  await page.goto('/planets?body=earth');
  await button(page, 'Earth Map').click();
  const map = page.getByTestId('earth-map');
  const source = page.getByTestId('map-source');
  await expect(source).toContainText('Offline · Solar System Scope');
  await expect(source).not.toContainText('Esri');
  await expect(button(page, 'Offline')).toHaveAttribute('aria-pressed', 'true');
  expect(esriRequests).toBe(1);
  await expect(page.locator('main canvas')).toHaveCount(1);
  const altitude = map.getByText(/^Alt:/);
  const start = await altitude.textContent();
  await map.getByTitle('Zoom in', {exact:true}).click();
  await expect(altitude).not.toHaveText(start!);
  const zoomed = await altitude.textContent();
  await page.goBack();
  await expect(map).toHaveCount(0);
  await expect(button(page, 'Planet View')).toHaveAttribute('aria-pressed', 'true');
  await page.goForward();
  await expect(altitude).toHaveText(zoomed!);
  await page.reload();
  await expect(source).toContainText('Offline');
  await button(page, 'Mars').click();
  await expect(map).toHaveCount(0);
  await page.goto(mapPath);
  await expect(map).toBeVisible();
  await expect(source).toContainText('Offline');
  const beforeStreet = offlineRequests;
  await button(page, 'Street').click();
  await expect.poll(() => streetRequests).toBeGreaterThan(0);
  await expect(button(page, 'Offline')).toHaveAttribute('aria-pressed', 'true');
  expect(offlineRequests).toBe(beforeStreet);
  const search = page.getByLabel('Search map');
  await search.fill('18.52, 73.85');
  await search.press('Enter');
  await expect(map.getByRole('heading', { name: 'Coordinates' })).toBeVisible();
  await expect(altitude).toHaveText(/Alt: 320 km/);
  await button(page, 'Planet View').click();
  await expect(map).toHaveCount(0);
  await expect(page.locator('main canvas')).toHaveCount(1);
});

test('tilted camera keeps a coordinate search centered with reduced motion', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(mapPath);
  const map = page.getByTestId('earth-map');
  await expect(page.getByTestId('map-source')).toContainText('Offline');
  const search = page.getByLabel('Search map');
  await search.fill('18.52, 73.85');
  await search.press('Enter');
  await expect(map.getByText(/^Alt:/)).toHaveText('Alt: 320 km');
  await map.getByTitle('Perspective View').click();
  await expect(map.getByText(/^Alt:/)).not.toHaveText('Alt: 320 km');
  await button(page, 'Close location panel').click();
  await map.locator('canvas').first().hover();
  // Allow for sub-pixel rounding of the mouse position in Chromium.
  await expect(map.locator('span').filter({ hasText: /^18\.5\d+° N, 73\.8\d+° E$/ })).toBeVisible();
});

test('missing local imagery can be retried', async ({page}) => {
  let missing = true;
  await page.route('**/2k_earth_daymap.jpg', route => missing ? route.abort() : route.continue());
  await page.goto(mapPath);
  const source = page.getByTestId('map-source');
  await expect(source).toContainText('Imagery unavailable');
  missing = false;
  await button(page, 'Offline').click();
  await expect(source).toContainText('Offline · Solar System Scope');
  await expect(source).not.toContainText('Imagery unavailable');
});

test('stale TLE overrides misleading metadata; telemetry updates independently of map', async ({ page }) => {
  const now = new Date().toISOString();
  await page.route('**/api/satellites', route => route.fulfill({ json: {
    provenance: 'LIVE', source: 'CelesTrak test feed',
    items: [{ ...BUNDLED_SATELLITES[0], epochIso: now, downloadedAt: now, provenance: 'LIVE' }],
  }}));
  await page.goto('/satellites');
  await expect(page.getByText('CelesTrak test feed', { exact: false })).toBeVisible();
  await expect(page.getByText(/Stale orbital elements/)).toBeVisible();
  await expect(page.getByText(/Epoch: 2025-01-15/)).toContainText(now);
  const longitude = page.getByText('Longitude', { exact:true }).locator('..');
  await expect(longitude).not.toHaveText((await longitude.textContent())!);
  await button(page, 'Track').click();
  await expect(button(page, 'Tracking')).toHaveAttribute('aria-pressed','true');
});

test.describe('touch navigation', () => {
  test.use({ hasTouch: true, viewport: {width: 390, height: 844} });
  test('API failure, satellite search, galaxy info, fullscreen and solar controls', async ({page}) => {
    await page.goto('/dashboard');
    await expect(page.getByText(/Offline Mode.*APOD/)).toBeVisible();
    const visit = async (name: string) => {
      await button(page, 'Open navigation menu').tap();
      await page.getByRole('dialog').getByRole('link', {name, exact:true}).tap();
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await expect(page.locator('header')).toContainText(name);
    };
    await visit('Satellite Tracker');
    await button(page, 'Satellites').tap();
    await page.getByLabel('Search satellites').fill('20580');
    await page.getByRole('button', { name: /Hubble Space Telescope/ }).tap();
    await button(page, 'Telemetry').tap();
    await expect(page.getByRole('heading', { name: /Hubble/ })).toBeVisible();
    await expect(page.getByText(/Offline demonstration/)).toBeVisible();
    await visit('Galaxy Explorer');
    await button(page, 'Galaxy info').tap();
    await expect(page.getByText('Estimated Stars')).toBeVisible();
    await button(page, 'Enter fullscreen').tap();
    await button(page, 'Exit fullscreen').tap();
    await visit('Solar System');
    await button(page, 'Objects').tap();
    await page.locator('.simulation-sheet').getByRole('button', {name:'Mars',exact:true}).tap();
    await button(page, 'Info').tap();
    await expect(page.getByRole('heading', { name: 'Mars' })).toBeVisible();
    await button(page, 'Time').tap();
    await page.getByTitle('Play/Pause (Space)').tap();
    await expect(page.getByTitle('Play/Pause (Space)')).toHaveAttribute('aria-pressed','false');
    await button(page, 'Camera').tap();
    await button(page, 'Flight Mode').tap();
    await expect(button(page, 'Forward')).toBeVisible();
    await button(page, 'Exit Flight').tap();
  });

  test('mobile map: location panel, fullscreen, layer toolbar and camera', async ({page}) => {
    await page.goto(mapPath);
    const map = page.getByTestId('earth-map');
    await expect(page.getByTestId('map-source')).toContainText('Offline');
    await button(page, 'Show location info').tap();
    await button(page, 'Close location panel').tap();
    await map.getByTitle('Map fullscreen').tap();
    await expect(map.getByTitle('Exit map fullscreen')).toBeVisible();
    await map.getByTitle('Zoom in', {exact:true}).tap();
    await expect(map.getByText(/^Alt:/)).not.toHaveText(/17,500/);
    await map.getByTitle('Exit map fullscreen').tap();
    await button(page, 'Cities').tap();
  });
});
