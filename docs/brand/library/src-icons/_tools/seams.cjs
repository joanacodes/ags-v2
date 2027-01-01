// Seam check: each pattern tiled 2 x 2 (480 px square) from the build output, chartreuse and mono colourways.
// Usage: node src-icons/_tools/seams.cjs   (after: node tools/build.cjs --set patterns)
const fs = require('fs'), path = require('path');
const LIB = path.resolve(__dirname, '..', '..');
const names = fs.readdirSync(path.join(LIB, 'src', 'patterns')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1520, height: 800 }, deviceScaleFactor: 1 });
  const cell = (n, cw, bg) => `<div><div style="width:480px;height:480px;background:${bg} url('file://${path.join(LIB, 'out', 'patterns', `${n}--${cw}.svg`)}') 0 0/240px 240px repeat;border-radius:6px"></div><p>${n} · ${cw} · 2 × 2 tiles</p></div>`;
  const html = `<body style="margin:0;padding:16px;background:#F1EAE0;color:#340404;font:12px system-ui"><div style="display:grid;grid-template-columns:repeat(3,480px);gap:14px 16px">${names.map(n => cell(n, 'chartreuse', '#FFF3E7')).join('')}${names.map(n => cell(n, 'mono', '#F1EAE0')).join('')}</div></body>`;
  const hp = path.join(LIB, 'src-icons', '_contact', 'seams.html');
  fs.writeFileSync(hp, html);
  await pg.goto('file://' + hp); await pg.waitForTimeout(400);
  await pg.screenshot({ path: path.join(LIB, 'src-icons', '_contact', 'seams-patterns.png'), fullPage: true });
  await b.close();
  console.log('wrote', path.join(LIB, 'src-icons', '_contact', 'seams-patterns.png'));
})();
