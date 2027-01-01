const HERE = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(/\/$/, ''); // docs/brand/tools/illo-tools
// Renders contact.png (every piece, labelled, plus a 96px legibility row) and zoomed montages.
// SVGs are inlined so the page's @font-face (Bricolage Grotesque, embedded as base64) reaches sticker text.
import fs from 'node:fs';
import nodePath from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const DIR = HERE + '/../../illos';
const TOOLS = HERE;
const PREV = nodePath.join(TOOLS, 'preview');
fs.mkdirSync(PREV, { recursive: true });

const spots = ['spot-red-pen', 'spot-verb', 'spot-modifier', 'spot-context', 'spot-connector', 'spot-dictionary', 'spot-stamp', 'spot-cursor'];
const patterns = ['pattern-proofmarks', 'pattern-highlighters'];
const stickers = ['sticker-parsed', 'sticker-practised', 'sticker-level-a1', 'sticker-red-pen', 'sticker-hot-take', 'sticker-field-notes'];
const all = [...spots, 'mascot-parsley', ...patterns, ...stickers];

const fontB64 = fs.readFileSync(nodePath.join(TOOLS, 'fonts/bricolage-800-latin.woff2')).toString('base64');
const svgText = (n) => fs.readFileSync(nodePath.join(DIR, `${n}.svg`), 'utf8');
const inline = (n, px) => `<div class="art" style="width:${px}px;height:${px}px">${svgText(n)}</div>`;
const cell = (n, px, note = '') => `<figure class="cell">${inline(n, px)}<figcaption>${n}.svg${note ? ` <span>${note}</span>` : ''}</figcaption></figure>`;
const CSS = `
@font-face{font-family:'Bricolage Grotesque';src:url(data:font/woff2;base64,${fontB64}) format('woff2');font-weight:800;font-style:normal}
*{box-sizing:border-box}
body{margin:0;background:#F1EAE0;color:#340404;font-family:Inter,Arial,sans-serif}
.art svg{width:100%;height:100%;display:block}
.sheet{width:1320px;padding:38px 44px 46px}
header{display:flex;align-items:baseline;gap:18px;border-bottom:4px solid #340404;padding-bottom:12px;margin-bottom:6px}
h1{font:800 30px/1 'Bricolage Grotesque',sans-serif;margin:0}
header p{margin:0;font-size:14px}
.sw{display:inline-flex;gap:6px;margin-left:auto}
.sw i{width:24px;height:24px;border:2px solid #340404;border-radius:6px;display:block}
h2{font:800 15px/1.2 'Bricolage Grotesque',sans-serif;margin:26px 0 12px}
h2 span{font:400 13px Inter,Arial,sans-serif;margin-left:8px}
.row{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}
figure{margin:0}
.cell{border:2px solid #340404;border-radius:14px;padding:10px 10px 8px;background:#F1EAE0}
figcaption{font:600 12px/1.3 'DejaVu Sans Mono',monospace;margin-top:6px}
figcaption span{font-weight:400;opacity:.7}
.small{display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end}
.small figure{display:flex;flex-direction:column;align-items:center;gap:4px;font:10px 'DejaVu Sans Mono',monospace;width:104px}
.dark{background:#340404;border-radius:14px;padding:16px;display:flex;gap:16px;flex-wrap:wrap}
`;
const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`;

const swatches = ['#F1EAE0', '#FFF3E7', '#340404', '#D7DC38', '#C4BBFE', '#8F69AF', '#9FBBDA', '#F14141', '#FFFFFF'];
const contact = page(`<div class="sheet">
<header><h1>AGS | illustration set</h1><p>oat ground &middot; oxblood ink &middot; spots 240 &middot; mascot 400 &middot; patterns 480 &middot; stickers 200 (die-cut)</p>
<div class="sw">${swatches.map((c) => `<i style="background:${c}"></i>`).join('')}</div></header>
<h2>The cast, spot illustrations <span>240&times;240, shown 1:1</span></h2>
<div class="row">${spots.map((n) => cell(n, 240)).join('')}</div>
<h2>Mascot and patterns <span>mascot 400 board shown at 0.75; patterns 480 boards shown at 0.625 (2&times;2 tiles, check seams)</span></h2>
<div class="row">${cell('mascot-parsley', 300)}${patterns.map((n) => cell(n, 300)).join('')}</div>
<h2>Stickers <span>200&times;200 die-cut, shown at 0.9; type is Bricolage Grotesque 800</span></h2>
<div class="row">${stickers.map((n) => cell(n, 180)).join('')}</div>
<h2>96 px check <span>every file at 96 px wide</span></h2>
<div class="small">${all.map((n) => `<figure>${inline(n, 96)}<span>${n.replace('sticker-', 's-').replace('pattern-', 'p-')}</span></figure>`).join('')}</div>
<h2>Stickers on ink, and as standalone files with the fallback font <span>(no Bricolage installed on this machine)</span></h2>
<div class="dark">${stickers.map((n) => inline(n, 120)).join('')}${stickers.map((n) => `<img src="file://${DIR}/${n}.svg" width="120" height="120">`).join('')}</div>
</div>`);

const browser = await chromium.launch();
const shot = async (html, file, width, full = true) => {
  const hp = nodePath.join(PREV, nodePath.basename(file).replace(/\.png$/, '.html'));
  fs.writeFileSync(hp, html);
  const pg = await browser.newPage({ viewport: { width, height: 600 }, deviceScaleFactor: 1 });
  await pg.goto(`file://${hp}`);
  await pg.waitForLoadState('networkidle');
  await pg.evaluate(() => document.fonts.ready);
  const fontOk = await pg.evaluate(() => document.fonts.check("800 20px 'Bricolage Grotesque'"));
  const broken = await pg.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src));
  if (broken.length) console.log('BROKEN', broken);
  await pg.screenshot({ path: file.startsWith('/') ? file : nodePath.join(PREV, file), fullPage: full });
  await pg.close();
  return fontOk;
};
const ok = await shot(contact, nodePath.join(DIR, 'contact.png'), 1320);
console.log('contact.png rendered; Bricolage loaded:', ok);

// zoomed montages for inspection
const grid = (items, px, cols) => page(`<div style="display:grid;grid-template-columns:repeat(${cols},${px}px);gap:6px;padding:6px;width:max-content">${items.map((n) => `<div style="outline:1px solid #d6cbb8">${inline(n, px)}</div>`).join('')}</div>`);
const only = process.argv.slice(2);
const montages = {
  'm-a.png': [spots.slice(0, 4), 480, 2],
  'm-b.png': [spots.slice(4), 480, 2],
  'm-mascot.png': [['mascot-parsley'], 640, 1],
  'm-stickers.png': [stickers, 360, 3],
  'm-patterns.png': [patterns, 480, 2],
};
for (const [file, [items, px, cols]] of Object.entries(montages)) {
  if (only.length && !only.includes(file)) continue;
  await shot(grid(items, px, cols), file, cols * px + (cols + 1) * 6 + 12);
}
await browser.close();
console.log('montages rendered');
