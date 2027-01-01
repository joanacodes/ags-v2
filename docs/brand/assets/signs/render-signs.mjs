// AGS's twelve sign glyphs rendered in Maison Tarot's designs, with Maison Tarot's own style code (read, never changed).
//   node render-signs.mjs <outdir> [design ...] [--signs aries,leo] [--sheets dir]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const MT = '/home/user/joanacodes/maison-tarot/tools/cards/kit/';
const GLYPHS = '/home/user/ags-v2/docs/brand/glyphs/';
const { toSvg } = await import(pathToFileURL(MT + 'silhouettes/lib.mjs').href);
const OWN = ['topographic', 'op-art', 'scratchboard', 'stencil'];
const FIRST = ['line', 'brush', 'stipple', 'halftone', 'mosaic', 'constellation', 'woodcut', 'paper-cut'];
export const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];

const args = process.argv.slice(2);
const opt = (f) => (args.includes(f) ? args[args.indexOf(f) + 1] : null);
const outdir = args[0];
const words = args.slice(1).filter((a, i, all) => !a.startsWith('--') && !['--signs', '--sheets'].includes(all[i - 1] ?? args[0]));
const designs = words.length ? [...FIRST, ...OWN].filter((d) => words.includes(d)) : [...FIRST, ...OWN];
const only = opt('--signs')?.split(',');
const sheets = opt('--sheets');
const signs = SIGNS.filter((s) => !only || only.includes(s));

// uniform scale + translate of SVG path data (absolute and relative commands)
function transformPath(d, s, tx, ty) {
  const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g);
  const segs = []; let i = 0; let cmd = '';
  const n = () => parseFloat(toks[i++]);
  const f = (v) => Math.round(v * 100) / 100;
  while (i < toks.length) {
    let letter;
    if (/[a-zA-Z]/.test(toks[i])) { cmd = toks[i++]; letter = cmd; if (/z/i.test(cmd)) { segs.push(cmd); continue; } }
    else { if (cmd === 'M') cmd = 'L'; if (cmd === 'm') cmd = 'l'; letter = cmd; } // implicit repeat
    const abs = cmd === cmd.toUpperCase();
    const X = (v) => f(v * s + (abs ? tx : 0)); const Y = (v) => f(v * s + (abs ? ty : 0));
    let nums;
    switch (cmd.toUpperCase()) {
      case 'M': case 'L': case 'T': nums = [X(n()), Y(n())]; break;
      case 'H': nums = [X(n())]; break;
      case 'V': nums = [Y(n())]; break;
      case 'C': nums = [X(n()), Y(n()), X(n()), Y(n()), X(n()), Y(n())]; break;
      case 'S': case 'Q': nums = [X(n()), Y(n()), X(n()), Y(n())]; break;
      case 'A': { const rx = n(), ry = n(), rot = n(), la = n(), sw = n(); nums = [f(rx * s), f(ry * s), rot, la, sw, X(n()), Y(n())]; break; }
      default: throw new Error('path command ' + cmd);
    }
    segs.push(letter + nums.join(' '));
  }
  return segs.join('');
}
const circlePath = (cx, cy, r) => `M${cx - r} ${cy}A${r} ${r} 0 1 0 ${cx + r} ${cy}A${r} ${r} 0 1 0 ${cx - r} ${cy}Z`;

// each glyph's strokes as a list of centre lines, in the 24-unit grid
async function glyphLines(sign) {
  const svg = await readFile(`${GLYPHS}sign-${sign}.svg`, 'utf8');
  const lines = []; const rings = [];
  for (const m of svg.matchAll(/<(path|circle)\b([^>]*)\/>/g)) {
    const a = Object.fromEntries([...m[2].matchAll(/([a-z-]+)="([^"]*)"/g)].map((x) => [x[1], x[2]]));
    if (m[1] === 'path') lines.push(a.d); else { lines.push(circlePath(+a.cx, +a.cy, +a.r)); rings.push(circlePath(+a.cx, +a.cy, +a.r)); }
  }
  lines.rings = rings;
  return lines;
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 2 });
const bytes = (url) => Buffer.from(url.slice(url.indexOf(',') + 1), 'base64');
const STROKE = 2.4; // the glyphs' own weight in the 24-unit grid
const FIT = 720; // the longer side of the inked glyph on the 1000-unit canvas

// measure each glyph once (geometry + stroke) and build its figure
const figs = [];
for (const sign of signs) {
  const lines = await glyphLines(sign);
  await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240"><g id="g">${lines.map((d) => `<path d="${d}" fill="none" stroke="#000" stroke-width="${STROKE}"/>`).join('')}</g></svg>`);
  const b = await page.evaluate(() => { const r = document.getElementById('g').getBBox(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  const w = b.w + STROKE; const h = b.h + STROKE;
  const s = FIT / Math.max(w, h);
  const cx = b.x + b.w / 2; const cy = b.y + b.h / 2;
  const tx = 500 - cx * s; const ty = 500 - cy * s;
  const shapes = lines.map((d) => ({ stroke: transformPath(d, s, tx, ty), width: Math.round(STROKE * s * 10) / 10 }));
  // a symbol floats (no ground, no sun behind it) and its rings stay shut in the woodcut's black halo
  const solid = [...shapes, ...lines.rings.map((d) => ({ d: transformPath(d, s, tx, ty) }))];
  figs.push({ slug: `${String(SIGNS.indexOf(sign) + 1).padStart(2, '0')}-${sign}`, draw: () => shapes, floating: true, solid: () => solid });
}

await mkdir(`${outdir}/silhouettes`, { recursive: true });
for (const fig of figs) await writeFile(`${outdir}/silhouettes/${fig.slug}.svg`, toSvg(fig.draw(), { fg: '#000', bg: null }));

const kit = await readFile(`${MT}styles/canvas-kit.js`, 'utf8');
const own = []; const first = [];
for (const design of designs) {
  const style = await import(pathToFileURL(`${MT}styles/mono/${design}.mjs`).href);
  await mkdir(`${outdir}/${design}`, { recursive: true });
  const t0 = Date.now(); const cells = [];
  for (const fig of figs) {
    let white;
    if (style.svg) {
      await page.setContent(`<html><body style="margin:0">${style.svg(fig)}</body></html>`);
      white = await page.locator('svg').first().screenshot({ type: 'png' });
    } else {
      await page.setContent('<html><body style="margin:0"></body></html>');
      await page.addScriptTag({ content: kit });
      white = bytes(await page.evaluate(style.paint, style.args(fig)));
    }
    const p = `${outdir}/${design}/${fig.slug}--white-on-black.png`;
    await writeFile(p, white);
    (OWN.includes(design) ? own : first).push(p);
    if (sheets) cells.push(`<figure style="margin:0"><img src="data:image/png;base64,${white.toString('base64')}" style="width:240px;height:240px;display:block"><figcaption style="font:12px sans-serif;color:#bbb;padding:4px 0 8px">${fig.slug}</figcaption></figure>`);
  }
  console.log(`done ${design}: ${figs.length} signs (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  if (sheets) {
    await mkdir(sheets, { recursive: true });
    const sh = await browser.newPage({ viewport: { width: 6 * 250 + 10, height: 600 } });
    await sh.setContent(`<html><body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(6,240px);gap:10px;padding:10px">${cells.join('')}</body></html>`);
    await sh.screenshot({ path: `${sheets}/${design}.png`, fullPage: true }); await sh.close();
  }
}
await browser.close();
const all = [...own, ...first];
for (let i = 0; i < all.length; i += 200) execFileSync('python3', ['-I', `${MT}styles/grey.py`, ...all.slice(i, i + 200)]);
for (let i = 0; i < own.length; i += 200) execFileSync('python3', ['-I', `${MT}styles/versions.py`, '--gold', ...own.slice(i, i + 200)]);
for (let i = 0; i < first.length; i += 200) execFileSync('python3', ['-I', `${MT}styles/versions.py`, ...first.slice(i, i + 200)]);
console.log(`${own.length * 6 + first.length * 4} pictures written`);
