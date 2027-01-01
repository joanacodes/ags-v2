// Stickers at 2x on a chartreuse tile and an ink tile, to check the die-cut edge and the thin outline.
const fs = require('fs'), path = require('path');
const LIB = path.resolve(__dirname, '..', '..');
const names = fs.readdirSync(path.join(LIB, 'src', 'stickers')).filter(f => f.endsWith('.svg')).map(f => f.slice(0, -4)).sort();
(async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1500, height: 800 }, deviceScaleFactor: 1 });
  const img = (n, cw) => `<img src="file://${path.join(LIB, 'out', 'stickers', `${n}--${cw}.svg`)}" width="240" height="240">`;
  const html = `<body style="margin:0;padding:14px;background:#F1EAE0;font:12px system-ui;color:#340404"><div style="display:grid;grid-template-columns:repeat(6,240px);gap:10px">
  ${names.map(n => `<div style="background:#D7DC38;border-radius:10px">${img(n, 'purple')}</div>`).join('')}
  ${names.map(n => `<div style="background:#C4BBFE;border-radius:10px">${img(n, 'chartreuse')}</div>`).join('')}
  ${names.map(n => `<div style="background:#340404;border-radius:10px">${img(n, 'sky')}</div>`).join('')}
  ${names.map(n => `<div style="background:#F1EAE0;border:1px solid #e0d5c6;border-radius:10px">${img(n, 'mono')}</div>`).join('')}
  </div></body>`;
  const hp = path.join(LIB, 'src-icons', '_contact', 'zoom-stickers.html');
  fs.writeFileSync(hp, html);
  await pg.goto('file://' + hp); await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(LIB, 'src-icons', '_contact', 'zoom-stickers.png'), fullPage: true });
  await b.close();
  console.log('wrote', path.join(LIB, 'src-icons', '_contact', 'zoom-stickers.png'));
})();
