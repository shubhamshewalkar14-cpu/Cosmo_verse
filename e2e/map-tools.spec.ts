import { test, expect } from '@playwright/test';

for (const [width, height] of [[1366,768],[768,1024],[390,844]]) {
  test('globe measurements, satellite overlay and cleanup at ' + width, async ({page,baseURL}) => {
    await page.setViewportSize({width,height});
    await page.route('**/*',r=>r.request().url().startsWith(baseURL + '/') ? r.continue() : r.abort());
    const errors:string[]=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto('/planets?body=earth&mode=map');
    const map = page.getByTestId('earth-map');
    await expect(page.getByTestId('map-source')).toContainText('Offline');
    await map.scrollIntoViewIfNeeded();
    const button = (name:string) => map.getByRole('button',{name,exact:true});
    await button('Measure').click();
    const canvas = map.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (!box) throw Error('No Cesium canvas');
    // Cesium builds the line geometry asynchronously. A numeric result or
    // pressed button alone does not mean the line was drawn on the globe.
    const linePixels = async (color: 'cyan' | 'gold') => {
      const bounds = await canvas.boundingBox();
      if (!bounds) throw Error('Missing globe while checking path');
      const png = await page.screenshot({
        scale: 'css',
        clip: { x: bounds.x + bounds.width / 2 - 120, y: bounds.y + bounds.height / 2 - 100, width: 240, height: 140 },
      });
      return page.evaluate(async ({ data, color }) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + data;
        await image.decode();
        const ctx = document.createElement('canvas').getContext('2d')!;
        ctx.canvas.width = 240;
        ctx.canvas.height = 140;
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, 240, 140).data;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
          if (color === 'cyan' ? r < 60 && g > 220 && b > 220 : r > 220 && g > 165 && g < 245 && b < 60) count++;
        }
        return count;
      }, { data: png.toString('base64'), color });
    };
    for (const [x,y] of [[-45,-60],[45,-60],[0,-10]]) {
      await canvas.click({position:{x:box.width/2+x,y:box.height/2+y}});
    }
    const result = map.locator('output');
    await expect(result).toHaveText(/≈ .+ km$/);
    const distance = await result.innerText();
    await button('Layers').click();
    const layers = map.getByRole('complementary', { name: 'Layer opacity' });
    const borders = layers.getByRole('slider', { name: 'Borders opacity' });
    await borders.press('Home');
    await expect(button('Borders')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByTestId('map-source')).not.toContainText('Natural Earth');
    await borders.press('ArrowRight');
    await expect(borders).toHaveAttribute('aria-valuetext', '5%');
    await expect(page.getByTestId('map-source')).toContainText('Natural Earth');
    for (const name of ['Grid', 'Cities', 'Imagery']) {
      const slider = layers.getByRole('slider', { name: name + ' opacity' });
      await slider.press('ArrowLeft');
      await expect(slider).toHaveValue('95');
    }
    await button('Reset opacity').click();
    await expect(borders).toHaveValue('100');
    await page.keyboard.press('Escape');
    await expect(button('Layers')).toBeFocused();
    await expect(result).toHaveText(distance);
    await map.getByLabel('Measurement units').selectOption('1');
    await expect(result).toHaveText(/ mi$/);
    await button('Area').click();
    await expect(result).toHaveText(/≈ [1-9].+ m²$/);
    await map.getByLabel('Measurement units').selectOption('0');
    await expect(result).toHaveText(/ km²$/);
    await expect.poll(() => linePixels('cyan')).toBeGreaterThan(140);
    if (process.env.CAPTURE) await map.screenshot({path:'docs/v3.2/measure-'+width+'.jpg'});
    await button('Undo').click();
    await expect(result).toContainText('Tap');
    await button('Clear measurements').click();
    await expect(map.getByText(/^0 points/)).toBeVisible();
    await expect.poll(() => linePixels('cyan')).toBeLessThan(140);
    await button('Satellites').click();
    const panel = map.getByRole('complementary',{name:'Satellites'});
    await expect(panel).toContainText('Epoch: 2025-01-15T12:17:46.666Z');
    await expect(panel).toContainText('Stale orbital elements');
    await map.getByLabel('Satellite selection').selectOption('hubble');
    await expect(panel).toContainText('km/s');
    await button('Follow').click();
    await expect(button('Following')).toHaveAttribute('aria-pressed','true');
    await expect.poll(() => linePixels('gold')).toBeGreaterThan(55);
    if (process.env.CAPTURE) await map.screenshot({path:'docs/v3.2/orbit-'+width+'.jpg'});
    await panel.getByRole('button',{name:/Ground/}).click();
    await expect(panel.getByRole('button',{name:/Ground/})).toHaveAttribute('aria-pressed','false');
    await map.getByTitle('Reset Globe View').click();
    await expect(button('Follow')).toHaveAttribute('aria-pressed','false');
    await button('Close map tool').click();
    await expect(panel).toHaveCount(0);
    await page.getByRole('button',{name:'Planet View',exact:true}).click();
    await expect(page.locator('.cesium-widget')).toHaveCount(0);
    await expect(page.locator('main canvas')).toHaveCount(1);
    expect(errors).toEqual([]);
  });
}
