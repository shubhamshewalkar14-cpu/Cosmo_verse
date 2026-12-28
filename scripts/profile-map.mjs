// Production, cold Chromium contexts. Keep third-party availability out of comparisons.
import { build, preview } from 'vite';
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const label = process.argv[2] || 'after';
const dir = 'docs/v3.2';
mkdirSync(dir, { recursive: true });
const composition = {};
const mapFiles = new Set();
await build({ logLevel: 'error', plugins: [{
  name: 'measure-rendered-modules',
  generateBundle(_, bundle) {
    for (const chunk of Object.values(bundle)) {
      if (chunk.type !== 'chunk') continue;
      const entries = Object.entries(chunk.modules);
      if (!entries.some(([p]) => p.includes('/@cesium/'))) continue;
      mapFiles.add(chunk.fileName);
      const groups = {};
      for (const [path, mod] of entries) {
        const group = path.split('/node_modules/').pop().split('/').slice(0,path.includes('/@cesium/') ? 4 : 1).join('/');
        groups[group] = (groups[group] || 0) + mod.renderedLength;
      }
      composition[chunk.fileName] = Object.fromEntries(Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,15));
    }
  }
}] });
const sizes = readdirSync('dist/assets').filter(f=>f.endsWith('.js')).map(file=>{
  const buf=readFileSync('dist/assets/'+file);
  return {file, raw:buf.length, gzip:gzipSync(buf).length};
});
const metrics = {raw: sizes.reduce((a,b)=>a+b.raw,0), gzip:sizes.reduce((a,b)=>a+b.gzip,0),
  mapChunks:sizes.filter(s=>mapFiles.has('assets/'+s.file)), renderedCharactersBeforeMinify:composition, samples:[]};
const server = await preview({preview:{host:'127.0.0.1',port:4192,strictPort:true}});
const origin = 'http://127.0.0.1:4192';
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']});
try {
  for (const route of ['/', '/dashboard', '/planets', ...Array(3).fill('/planets?body=earth&mode=map')]) {
    const page = await browser.newPage({viewport:{width:1366,height:768}});
    const local=[], remote=[];
    await page.route('**/*', r=>{
      const u=new URL(r.request().url());
      if (u.origin!==origin) { remote.push(u.hostname); return r.abort(); }
      local.push(u.pathname);
      return r.continue();
    });
    await page.addInitScript(()=>{
      const observer=new MutationObserver(()=>{
        if (!window.canvasAt && document.querySelector('.cesium-widget canvas')) window.canvasAt=performance.now();
        if (!window.layerAt && document.querySelector('[data-testid=map-source]')?.textContent.includes('Offline · Solar')) window.layerAt=performance.now();
      });
      observer.observe(document,{subtree:true,childList:true,characterData:true});
    });
    await page.goto(origin+route);
    if (route.includes('mode=')) {
      await page.waitForFunction(()=>window.layerAt);
      await page.locator('.cesium-widget canvas').scrollIntoViewIfNeeded();
    } else await page.locator('h1').first().waitFor();
    await page.waitForTimeout(4000);
    const timing=await page.evaluate(()=>({
      fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime),
      mapCanvas: Math.round(window.canvasAt)||null, offlineProvider: Math.round(window.layerAt)||null
    }));
    const js=sizes.filter(s=>local.includes('/assets/'+s.file));
    const sample={route,ms:timing,localRequests:local.length,remoteAttempts:remote,
      cesiumRequests:local.filter(p=>p.startsWith('/cesium/')||mapFiles.has(p.slice(1))||p.includes('EarthMapExplorer')),
      requestedJsRaw:js.reduce((a,b)=>a+b.raw,0),requestedJsGzip:js.reduce((a,b)=>a+b.gzip,0),local};
    console.log(route,timing,local.length,sample.requestedJsGzip);
    metrics.samples.push(sample);
    // Software WebGL readback can be slow. Capture after timing the sample.
    await page.screenshot({path:dir+'/'+label+'-'+(route.includes('?')?'map':route.slice(1)||'landing')+'.jpg',quality:83,timeout:120000});
    await page.close();
  }
  writeFileSync(dir+'/'+label+'.json', JSON.stringify(metrics,null,2)+'\n');
} finally {await browser.close(); server.httpServer.close();}
