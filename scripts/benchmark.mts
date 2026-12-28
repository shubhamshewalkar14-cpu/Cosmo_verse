// Run against a production preview. Block remote services for a repeatable fallback path.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const [label = 'after', origin = 'http://127.0.0.1:4173', root = 'dist'] = process.argv.slice(2);
const dir = 'docs/v3.1';
mkdirSync(dir, { recursive: true });
const js = readdirSync(root + '/assets').filter(f => f.endsWith('.js'));
const sizes = js.map(f => {
  const bytes = readFileSync(root + '/assets/' + f);
  return { file: f, raw: bytes.length, gzip: gzipSync(bytes).length };
});
declare global {
  interface Window { framesDrawn: number[] }
  interface Performance { memory: { usedJSHeapSize: number } }
}

const metrics = {
  js: sizes.reduce((a,b) => a+b.raw, 0),
  compressedJs: sizes.reduce((a,b) => a+b.gzip, 0),
  map: sizes.find(s => s.file.startsWith('EarthMapExplorer')),
  samples: [] as Record<string, unknown>[],
};
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--enable-precise-memory-info'] });
try {
  for (const [path, name, width, height] of [
    ['/', 'landing', 1366, 768],
    ['/planets?body=earth&mode=map', 'map', 1366, 768],
    ['/satellites', 'satellites', 390, 844],
    ['/solar-system', 'solar', 360, 800],
    ['/galaxy', 'galaxy', 390, 844],
  ] as const) {
    const page = await browser.newPage({viewport: { width, height }});
    page.on('pageerror', error => console.error(name, error.message));
    const requests: Record<string, number> = {};
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin === origin) return route.continue();
      requests[url.host] = (requests[url.host] || 0) + 1;
      return route.abort();
    });
    await page.addInitScript(() => {
      // Count distinct animation frames with GPU submissions, not idle rAF callbacks.
      const frames: number[] = [];
      window.framesDrawn = frames;
      let tick = 0;
      function stamp(t: number) { tick = t; requestAnimationFrame(stamp); }
      requestAnimationFrame(stamp);
      for (const op of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']) {
        const proto = WebGL2RenderingContext.prototype;
        const original = Reflect.get(proto, op);
        function draw(this: WebGL2RenderingContext, ...args: unknown[]) {
          if (this.canvas instanceof HTMLCanvasElement && this.canvas.isConnected && frames.at(-1) !== tick) frames.push(tick);
          return Reflect.apply(original, this, args);
        }
        Reflect.set(proto, op, draw);
      }
    });
    await page.goto(origin + path);
    await page.waitForFunction(() => window.framesDrawn.length > 0, null, {timeout:30000});
    if (name === 'map') await page.locator('.cesium-widget canvas').scrollIntoViewIfNeeded();
    await page.waitForTimeout(4500);
    const sample = await page.evaluate(async () => {
      const start = performance.now();
      await new Promise(resolve => setTimeout(resolve, 5000));
      const elapsed = performance.now() - start;
      const frames = window.framesDrawn.filter(t => t >= start);
      return {
        loadedMs: Math.round((performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).loadEventEnd),
        firstDrawMs: Math.round(window.framesDrawn[0]),
        fcpMs: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
        heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
        frames: frames.length, elapsedMs: Math.round(elapsed),
        fps: +(frames.length * 1000 / elapsed).toFixed(2),
        frameMs: frames.length > 1 ? +((frames[frames.length-1]-frames[0])/(frames.length-1)).toFixed(1) : null,
      };
    });
    metrics.samples.push({name, width, ...sample, requests});
    console.log(metrics.samples.at(-1));
    if (label === 'after' && width < 640) {
      const button = page.getByRole('button', {name: /^(Satellites|Objects|Galaxy info)$/}).first();
      if (await button.isVisible()) await button.click();
    }
    await page.screenshot({path: dir + '/' + label + '-' + name + '.jpg', quality: 85});
    await page.close();
  }
  writeFileSync(dir + '/' + label + '.json', JSON.stringify(metrics, null, 2) + '\n');
} finally { await browser.close(); }
