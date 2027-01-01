const HERE = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(/\/$/, ''); // docs/brand/tools/illo-tools
// Native-resolution check: every file rendered at exactly 96 px wide on the oat ground.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const DIR = HERE + '/../../illos';
const T = HERE;
const names = ['spot-red-pen','spot-verb','spot-modifier','spot-context','spot-connector','spot-dictionary','spot-stamp','spot-cursor','mascot-parsley','pattern-proofmarks','pattern-highlighters','sticker-parsed','sticker-practised','sticker-level-a1','sticker-red-pen','sticker-hot-take','sticker-field-notes'];
const font = fs.readFileSync(`${T}/fonts/bricolage-800-latin.woff2`).toString('base64');
const html = `<html><head><style>@font-face{font-family:'Bricolage Grotesque';src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:800}
body{margin:0;background:#F1EAE0;display:grid;grid-template-columns:repeat(9,96px);gap:8px;padding:8px;width:max-content}div svg{width:96px;height:96px;display:block}</style></head><body>${names.map(n=>`<div>${fs.readFileSync(`${DIR}/${n}.svg`,'utf8')}</div>`).join('')}</body></html>`;
fs.writeFileSync(`${T}/preview/check96.html`, html);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 960, height: 240 }, deviceScaleFactor: 1 });
await p.goto(`file://${T}/preview/check96.html`); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: `${T}/preview/check96.png`, fullPage: true }); await b.close(); console.log('ok');
