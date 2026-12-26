// Compact review grid: node tools/review.cjs <set> <colourway> [cols]
const fs = require('fs'), path = require('path');
const [,, set, cw = 'chartreuse', cols = '6'] = process.argv;
const OUT = path.resolve(__dirname, '../out');
const idx = JSON.parse(fs.readFileSync(path.join(OUT, 'index.json'), 'utf8'))[set] || [];
const tile = cw === 'mono' ? '#F1EAE0' : '#FFF3E7';
const cells = idx.map(it => `<figure><div style="background:${tile}"><img src="${set}/${it.name}--${cw}.svg"></div><figcaption>${it.name}</figcaption></figure>`).join('');
const html = `<!DOCTYPE html><html><body style="margin:0;padding:14px;background:#d9d0c3;font:12px system-ui;color:#340404"><div style="display:grid;grid-template-columns:repeat(${cols},220px);gap:10px">${cells}</div><style>figure{margin:0}figure div{border-radius:12px;padding:6px}img{width:208px;height:208px;display:block}figcaption{margin-top:3px}</style></body></html>`;
const hp = path.join(OUT, `review-${set}-${cw}.html`); fs.writeFileSync(hp, html);
(async () => { const { chromium } = require('playwright'); const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 14 * 2 + cols * 230, height: 400 }, deviceScaleFactor: 1 });
  await p.goto('file://' + hp); await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(OUT, `review-${set}-${cw}.png`), fullPage: true }); await b.close();
  console.log(path.join(OUT, `review-${set}-${cw}.png`)); })();
