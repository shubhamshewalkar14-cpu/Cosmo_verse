import { test, expect } from '@playwright/test';

test('serves Search Console verification and crawler assets in the raw HTML response', async ({ request }) => {
  const response = await request.get('/');
  expect(response.ok()).toBeTruthy();
  const html = await response.text();
  expect(html).toMatch(/<head\b[\s\S]*<meta name="google-site-verification" content="KLGQRXbUzjJGCwugjYtXOPA35CkOvH4VrFlf8bSyfow"\s*\/?\s*>[\s\S]*<\/head>/i);
  expect(html).toContain('property="og:title"');
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  expect(jsonLd).not.toBeNull();
  expect(JSON.parse(jsonLd![1])['@graph']).toHaveLength(2);
  expect(html.toLowerCase()).not.toContain('noindex');

  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain('Sitemap: https://cosmoverse-v32-staging.vercel.app/sitemap.xml');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBeTruthy();
  expect(sitemap.headers()['content-type']).toContain('xml');
  expect(await sitemap.text()).toContain('/planets?body=earth&amp;mode=map');
  const image = await request.get('/cosmoverse-social.jpg');
  expect(image.ok()).toBeTruthy();
  expect(image.headers()['content-type']).toContain('image/jpeg');
});

test('updates route title, description and canonical metadata for client navigation', async ({ page, baseURL }) => {
  await page.goto('/solar-system');
  await expect(page).toHaveTitle('Interactive 3D Solar System Explorer | CosmoVerse');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${baseURL}/solar-system`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /planetary orbits/);

  await page.goto('/planets?body=earth&mode=map');
  await expect(page).toHaveTitle('Interactive Earth Map and Satellite Layers | CosmoVerse');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${baseURL}/planets?body=earth&mode=map`);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `${baseURL}/planets?body=earth&mode=map`);

  await page.goto('/settings');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
});
