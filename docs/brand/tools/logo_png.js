// Renders every logo file in ../marks/family/ to a 2000 x 2000 PNG, transparent outside the circle.
// The SVGs have their letters as shapes, so no font is needed. Run after logo_family.py.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FAM = path.resolve(__dirname, '../marks/family') + '/';
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 2000, height: 2000 }, deviceScaleFactor: 1 })).newPage();
  fs.mkdirSync(FAM + 'png', { recursive: true });
  const files = fs.readdirSync(FAM).filter(f => f.endsWith('.svg'));
  for (const f of files) {
    const s = fs.readFileSync(FAM + f, 'utf8').replace('width="400" height="400"', 'width="2000" height="2000"');
    await p.setContent(`<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block}</style></head><body>${s}</body></html>`);
    await p.screenshot({ path: FAM + 'png/' + f.replace('.svg', '.png'), omitBackground: true, clip: { x: 0, y: 0, width: 2000, height: 2000 } });
  }
  console.log(files.length, 'PNGs in', FAM + 'png/');
  await b.close();
})();
