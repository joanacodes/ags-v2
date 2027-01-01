'use strict';
// Build the AGS glyph set: per-glyph SVGs, sprite.svg, glyphs.json, contact.png.
// Usage: node build.js [--inspect]
const fs = require('fs');
const path = require('path');
const { fmt } = require('./geom');

const OUT = path.resolve(__dirname, '..', 'glyphs');
const INSPECT = path.resolve(__dirname, 'inspect');
// Contact-sheet colours only. The glyphs themselves carry no colour at all.
const INK = '#340405';
const CREAM = '#F1EAE0';
// Set once per file root / sprite symbol, never on child elements.
// stroke-width="2" is the fallback for tools without CSS variables; the style
// declaration lets any page override it with --ags-stroke (it reaches <use> instances).
const STROKE = 2;
const ROOT_ATTRS = `fill="none" stroke="currentColor" stroke-width="${STROKE}" stroke-linecap="round" stroke-linejoin="round" style="stroke-width:var(--ags-stroke,${STROKE})"`;

delete require.cache[require.resolve('./glyphs')];
const glyphs = require('./glyphs');

function elementMarkup(e) {
  if (e.t === 'path') return `<path d="${e.d}"/>`;
  if (e.t === 'circle') return `<circle cx="${fmt(e.cx)}" cy="${fmt(e.cy)}" r="${fmt(e.r)}"/>`;
  // a dot is drawn by the stroke itself: a 0.01-long round-capped segment is a solid
  // dot of radius stroke/2. Colour-free, fill stays none, scales with --ags-stroke.
  if (e.t === 'dot') return `<path d="M${fmt(e.cx)} ${fmt(e.cy)}h.01"/>`;
  throw new Error('unknown element ' + e.t);
}
const inner = (g) => g.elements.map(elementMarkup).join('');
const fileSvg = (g) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" ${ROOT_ATTRS}>${inner(g)}</svg>\n`;

function build() {
  fs.mkdirSync(OUT, { recursive: true });
  // clear old glyph svgs (keep nothing stale)
  for (const f of fs.readdirSync(OUT)) if (/\.(svg|json|png)$/.test(f)) fs.unlinkSync(path.join(OUT, f));

  for (const g of glyphs) fs.writeFileSync(path.join(OUT, `${g.id}.svg`), fileSvg(g));

  const symbols = glyphs
    .map((g) => `  <symbol id="ags-${g.id}" viewBox="0 0 24 24" ${ROOT_ATTRS}>${inner(g)}</symbol>`)
    .join('\n');
  const sprite = `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols}\n</svg>\n`;
  fs.writeFileSync(path.join(OUT, 'sprite.svg'), sprite);

  // label: text form of AGS letter-and-number glyphs; angle: aspects only;
  // aliases: library entries drawn with this glyph because they share its angle.
  const meta = glyphs.map(({ id, name, category, grammarRole, unicode, conventional, label, angle, aliases }) => ({
    id,
    name,
    category,
    grammarRole,
    unicode,
    conventional,
    ...(label !== undefined && { label }),
    ...(category === 'aspect' && { angle: angle ?? null }),
    ...(aliases && { aliases }),
  }));
  fs.writeFileSync(path.join(OUT, 'glyphs.json'), JSON.stringify(meta, null, 2) + '\n');
  return sprite;
}

const SECTIONS = [
  ['planet', 'Planets', 'Verb'],
  ['sign', 'Signs', 'Modifier'],
  ['element', 'Elements', 'Modifier · sign context, alchemical triangles'],
  ['mode', 'Modes', 'Modifier · sign context, AGS marks'],
  ['aspect', 'Aspects', 'Connector · lettered forms are AGS notation for the library’s harmonic aspects'],
  ['angle', 'Angles', 'Frame'],
  ['point', 'Points', 'Direction · Point'],
  ['marker', 'Markers', 'Condition'],
];

function contactHtml(sprite) {
  const fileMarkup = (g, size) => fs.readFileSync(path.join(OUT, `${g.id}.svg`), 'utf8').replace(
    'width="24" height="24"',
    `width="${size}" height="${size}"`
  );
  let body = '';
  for (const [cat, title, role] of SECTIONS) {
    const list = glyphs.filter((g) => g.category === cat);
    body += `<section><h2>${title}<span>${role}</span></h2><div class="grid">`;
    for (const g of list) {
      body += `<figure><div class="big">${fileMarkup(g, 96)}</div><div class="small">${fileMarkup(
        g,
        20
      )}</div><figcaption>${g.name}${
        g.aliases ? `<br><span class="alias">= ${g.aliases.map((a) => a.name).join(', ')}</span>` : ''
      }${g.conventional === false ? '<br><span class="alias">AGS form</span>' : ''}</figcaption></figure>`;
    }
    body += '</div></section>';
  }
  body += `<section class="dark"><h2>All glyphs at 20 px, cream on ink<span>rendered from sprite.svg</span></h2><div class="strip">`;
  for (const g of glyphs) {
    body += `<figure><svg width="20" height="20"><use href="#ags-${g.id}"/></svg><figcaption>${g.name}</figcaption></figure>`;
  }
  body += '</div></section>';
  const spriteInline = sprite.replace('<svg xmlns="http://www.w3.org/2000/svg">', '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute">');
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{background:${CREAM};color:${INK};font-family:Inter,sans-serif;padding:36px 40px 40px;width:1640px}
  header{display:flex;justify-content:space-between;align-items:baseline;border-bottom:1.5px solid ${INK};padding-bottom:14px;margin-bottom:8px}
  header h1{font-size:26px;font-weight:600;letter-spacing:.01em}
  header p{font-size:13px;opacity:.75}
  section{padding:18px 0 6px}
  h2{font-size:15px;font-weight:600;text-transform:uppercase;letter-spacing:.12em;margin-bottom:10px;display:flex;gap:14px;align-items:baseline}
  h2 span{font-weight:400;text-transform:none;letter-spacing:.02em;opacity:.7;font-size:14px}
  .grid{display:grid;grid-template-columns:repeat(12,130px);row-gap:14px}
  figure{display:flex;flex-direction:column;align-items:center}
  .big{width:112px;height:112px;display:flex;align-items:center;justify-content:center;border:1px solid rgba(52,4,5,.14);border-radius:6px;background:rgba(255,255,255,.35)}
  .small{height:32px;display:flex;align-items:center;justify-content:center}
  figcaption{font-size:12px;line-height:1.2;text-align:center;max-width:124px}
  .alias{font-size:10.5px;opacity:.7}
  .dark{background:${INK};color:${CREAM};margin:18px -40px -40px;padding:22px 40px 30px}
  .dark h2{color:${CREAM}}
  .strip{display:grid;grid-template-columns:repeat(14,1fr);row-gap:16px}
  .strip figure{gap:6px}
  .strip figcaption{font-size:11px;opacity:.85}
  </style></head><body>${spriteInline}
  <header><h1>AGS · Astrology Grammar System — glyph set</h1><p>${glyphs.length} glyphs · 24 grid · stroke ${STROKE} · ink #340405 on #F1EAE0 · shown at 96 px and 20 px</p></header>
  ${body}</body></html>`;
}

function inspectHtml(scale) {
  // big glyphs with construction guides
  const S = 24 * scale;
  let cells = '';
  for (const g of glyphs) {
    cells += `<figure><svg width="${S}" height="${S}" viewBox="0 0 24 24">
      <g stroke="#d9cdb8" stroke-width="0.04">${Array.from({ length: 25 }, (_, i) => `<line x1="${i}" y1="0" x2="${i}" y2="24"/><line x1="0" y1="${i}" x2="24" y2="${i}"/>`).join('')}</g>
      <rect x="2" y="2" width="20" height="20" fill="none" stroke="#e07a5f" stroke-width="0.06"/>
      <line x1="0" y1="3" x2="24" y2="3" stroke="#3d85c6" stroke-width="0.05"/><line x1="0" y1="21" x2="24" y2="21" stroke="#3d85c6" stroke-width="0.05"/>
      <line x1="12" y1="0" x2="12" y2="24" stroke="#3d85c6" stroke-width="0.04"/><line x1="0" y1="12" x2="24" y2="12" stroke="#3d85c6" stroke-width="0.04"/>
      <g color="${INK}" ${ROOT_ATTRS} opacity="0.92">${inner(g)}</g>
      <g fill="none" stroke="#e07a5f" stroke-width="0.06">${g.elements
        .filter((e) => e.t === 'path')
        .map((e) => `<path d="${e.d}"/>`)
        .join('')}</g>
    </svg><figcaption>${g.id}</figcaption></figure>`;
  }
  return `<!doctype html><html><head><style>body{margin:12px;background:#fff;font-family:Inter,sans-serif}
  .g{display:grid;grid-template-columns:repeat(6,${S + 12}px);gap:10px}figure{margin:0}figcaption{font-size:12px}</style></head><body><div class="g">${cells}</div></body></html>`;
}

function smallHtml(size, dark) {
  let cells = '';
  for (const g of glyphs) {
    cells += `<div class="c">${fs
      .readFileSync(path.join(OUT, `${g.id}.svg`), 'utf8')
      .replace('width="24" height="24"', `width="${size}" height="${size}"`)}</div>`;
  }
  return `<!doctype html><html><head><style>body{margin:4px;background:${dark ? INK : CREAM};color:${dark ? CREAM : INK}}
  .g{display:grid;grid-template-columns:repeat(11,${size + 8}px);gap:4px}.c{width:${size + 8}px;height:${size + 8}px;display:flex;align-items:center;justify-content:center}</style></head><body><div class="g">${cells}</div></body></html>`;
}

async function render(sprite, inspect) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1640, height: 1000 }, deviceScaleFactor: 2 });
  await page.setContent(contactHtml(sprite), { waitUntil: 'load' });
  await page.screenshot({ path: path.join(OUT, 'contact.png'), fullPage: true });
  await page.close();
  if (inspect) {
    fs.mkdirSync(INSPECT, { recursive: true });
    const p2 = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
    await p2.setContent(inspectHtml(9));
    await p2.screenshot({ path: path.join(INSPECT, 'guides.png'), fullPage: true });
    // true 20px renders at 1x, then blown up with nearest-neighbour so pixels can be judged
    for (const [name, dark, dpr] of [
      ['px20-ink', false, 1],
      ['px20-cream', true, 1],
      ['px20-ink-2x', false, 2],
    ]) {
      const p3 = await browser.newPage({ viewport: { width: 400, height: 200 }, deviceScaleFactor: dpr });
      await p3.setContent(smallHtml(20, dark));
      const buf = await p3.screenshot({ fullPage: true });
      await p3.close();
      const p4 = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
      const b64 = buf.toString('base64');
      const zoom = dpr === 1 ? 4 : 2;
      await p4.setContent(
        `<html><body style="margin:0;background:#888"><img id="i" style="image-rendering:pixelated" src="data:image/png;base64,${b64}"></body></html>`
      );
      await p4.evaluate((z) => {
        const i = document.getElementById('i');
        i.style.width = i.naturalWidth * z + 'px';
      }, zoom);
      await p4.screenshot({ path: path.join(INSPECT, `${name}.png`), fullPage: true });
      await p4.close();
    }
    await p2.close();
  }
  await browser.close();
}

(async () => {
  const sprite = build();
  await render(sprite, process.argv.includes('--inspect'));
  console.log(`built ${glyphs.length} glyphs into ${OUT}`);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
