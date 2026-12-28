import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcBase = path.join(root, 'node_modules', 'cesium', 'Build', 'Cesium');
const dstBase = path.join(root, 'public', 'cesium');
const dirs = ['Workers', 'Assets', 'Widgets', 'ThirdParty'];

if (!fs.existsSync(srcBase)) {
  console.log('[copy-cesium] cesium build assets not found; skipping.');
  process.exit(0);
}

fs.mkdirSync(dstBase, { recursive: true });
for (const dir of dirs) {
  const from = path.join(srcBase, dir);
  const to = path.join(dstBase, dir);
  if (fs.existsSync(from)) {
    fs.cpSync(from, to, { recursive: true, force: true });
  }
}
for (const notice of ['LICENSE.md', 'ThirdParty.json', 'ThirdParty.extra.json']) {
  fs.copyFileSync(path.join(root, 'node_modules', 'cesium', notice), path.join(dstBase, notice));
}
console.log('[copy-cesium] Copied Cesium static assets to public/cesium/');
