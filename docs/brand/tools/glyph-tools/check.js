'use strict';
// Validate the built glyph set: structure, colour-freeness, sprite parity and painted bounds.
const fs = require('fs');
const path = require('path');
const OUT = path.resolve(__dirname, '..', 'glyphs');

const meta = JSON.parse(fs.readFileSync(path.join(OUT, 'glyphs.json'), 'utf8'));
const sprite = fs.readFileSync(path.join(OUT, 'sprite.svg'), 'utf8');
const problems = [];
const COLOUR = /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|\b(black|white|red|blue|navy|green)\b/i;
const ROOT = /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="stroke-width:var\(--ags-stroke,2\)">/;

for (const g of meta) {
  const file = path.join(OUT, `${g.id}.svg`);
  if (!fs.existsSync(file)) {
    problems.push(`${g.id}: missing file`);
    continue;
  }
  const svg = fs.readFileSync(file, 'utf8');
  if (!ROOT.test(svg)) problems.push(`${g.id}: root attributes differ`);
  if (COLOUR.test(svg)) problems.push(`${g.id}: colour literal found`);
  if (/<text|transform=/.test(svg)) problems.push(`${g.id}: text or transform found`);
  const kids = svg.replace(ROOT, '').replace('</svg>', '').trim();
  const tags = [...kids.matchAll(/<(\w+)([^>]*)\/>/g)];
  for (const [, tag, attrs] of tags) {
    if (!['path', 'circle'].includes(tag)) problems.push(`${g.id}: unexpected <${tag}>`);
    if (/\b(fill|stroke|stroke-width|style|color)=/.test(attrs)) problems.push(`${g.id}: child sets paint/width: ${attrs}`);
  }
  const sym = sprite.match(new RegExp(`<symbol id="ags-${g.id}" viewBox="0 0 24 24" ([^>]*)>(.*?)</symbol>`));
  if (!sym) problems.push(`${g.id}: not in sprite`);
  else if (sym[2] !== kids) problems.push(`${g.id}: sprite content differs from file`);
  if (!['planet', 'sign', 'element', 'mode', 'aspect', 'angle', 'point', 'marker'].includes(g.category))
    problems.push(`${g.id}: bad category`);
  if (typeof g.conventional !== 'boolean') problems.push(`${g.id}: missing conventional flag`);
  if (g.category === 'aspect' && !('angle' in g)) problems.push(`${g.id}: aspect without angle field`);
  if (g.unicode !== null && !/^U\+[0-9A-F]{4,5}$/.test(g.unicode)) problems.push(`${g.id}: bad unicode ${g.unicode}`);
  for (const a of g.aliases || []) {
    if (meta.some((m) => m.id === a.id)) problems.push(`${a.id}: alias collides with a glyph id`);
    if (fs.existsSync(path.join(OUT, `${a.id}.svg`))) problems.push(`${a.id}: alias must not have its own file`);
  }
}
const ids = meta.map((m) => m.id);
if (new Set(ids).size !== ids.length) problems.push('duplicate ids in glyphs.json');

// the original glyphs must be byte-identical to the saved baseline
const BASE = path.join(__dirname, 'baseline-41');
if (fs.existsSync(BASE)) {
  let same = 0;
  for (const f of fs.readdirSync(BASE).filter((f) => f.endsWith('.svg') && f !== 'sprite.svg')) {
    const now = path.join(OUT, f);
    if (!fs.existsSync(now)) problems.push(`baseline ${f}: missing now`);
    else if (fs.readFileSync(now, 'utf8') !== fs.readFileSync(path.join(BASE, f), 'utf8')) problems.push(`baseline ${f}: changed`);
    else same++;
    const sym = (s) => (s.match(new RegExp(`<symbol id="ags-${f.replace('.svg', '')}"[^\\n]*`)) || [''])[0];
    if (sym(sprite) !== sym(fs.readFileSync(path.join(BASE, 'sprite.svg'), 'utf8'))) problems.push(`baseline ${f}: sprite symbol changed`);
  }
  console.log(`baseline: ${same} original files byte-identical`);
}
const symCount = (sprite.match(/<symbol /g) || []).length;
if (symCount !== meta.length) problems.push(`sprite has ${symCount} symbols, json has ${meta.length}`);
if (COLOUR.test(sprite)) problems.push('sprite: colour literal found');

(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 300, height: 300 } });
  const SCALE = 10;
  const report = [];
  for (const g of meta) {
    const svg = fs.readFileSync(path.join(OUT, `${g.id}.svg`), 'utf8').replace('width="24" height="24"', `width="${24 * SCALE}" height="${24 * SCALE}"`);
    await p.setContent(`<html><body style="margin:0;background:transparent;color:#000">${svg}</body></html>`);
    const bounds = await p.evaluate(async (S) => {
      const el = document.querySelector('svg');
      const xml = new XMLSerializer().serializeToString(el).replace(/currentColor/g, '#000');
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
      await img.decode();
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
      for (let y = 0; y < c.height; y++)
        for (let x = 0; x < c.width; x++)
          if (d[(y * c.width + x) * 4 + 3] > 40) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
      return [x0 / S, y0 / S, (x1 + 1) / S, (y1 + 1) / S];
    }, SCALE);
    const [x0, y0, x1, y1] = bounds;
    const tol = 0.15;
    if (x0 < 2 - tol || y0 < 2 - tol || x1 > 22 + tol || y1 > 22 + tol)
      problems.push(`${g.id}: painted bounds outside 2..22 -> ${bounds.map((v) => v.toFixed(2)).join(', ')}`);
    report.push(`${g.id.padEnd(24)} x ${x0.toFixed(2)}..${x1.toFixed(2)}  y ${y0.toFixed(2)}..${y1.toFixed(2)}  centre ${((x0 + x1) / 2).toFixed(2)}, ${((y0 + y1) / 2).toFixed(2)}`);
  }
  await b.close();
  console.log(report.join('\n'));
  console.log(problems.length ? '\nPROBLEMS:\n' + problems.join('\n') : `\nAll ${meta.length} glyphs pass: structure, colour-free, sprite parity, painted bounds inside 2..22.`);
  process.exit(problems.length ? 1 : 0);
})();
