// Pixel check: every icon at exactly 20 px and 24 px, then the strip is scaled up 4x without smoothing.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const load = set => fs.readdirSync(path.join(ROOT, set)).filter(f => f.endsWith('.svg')).sort().map(f => ({ name: f.slice(0, -4), svg: fs.readFileSync(path.join(ROOT, set, f), 'utf8') }));
const sized = (s, px) => s.replace('<svg ', `<svg width="${px}" height="${px}" `);
(async () => {
  const items = [...load('basic'), ...load('houses')];
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:6px;background:#F1EAE0;color:#340404;font:9px system-ui">
  <div style="display:grid;grid-template-columns:repeat(12,58px);gap:4px">${items.map(it => `<div style="display:flex;flex-direction:column;align-items:center;gap:2px"><div style="display:flex;gap:6px;align-items:flex-end">${sized(it.svg, 24)}${sized(it.svg, 20)}</div><div style="font-size:7px;white-space:nowrap;overflow:hidden;max-width:58px">${it.name}</div></div>`).join('')}</div></body></html>`;
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 760, height: 300 }, deviceScaleFactor: 1 });
  await pg.setContent(html);
  const buf = await pg.screenshot({ fullPage: true });
  // upscale 3x, nearest neighbour, by drawing the screenshot into a pixelated canvas
  const pg2 = await b.newPage({ viewport: { width: 2300, height: 900 }, deviceScaleFactor: 1 });
  await pg2.setContent(`<body style="margin:0"><img id="i" src="data:image/png;base64,${buf.toString('base64')}" style="image-rendering:pixelated;transform-origin:0 0;transform:scale(3)"></body>`);
  await pg2.waitForTimeout(200);
  const dims = await pg2.evaluate(() => { const i = document.getElementById('i'); return { w: i.naturalWidth * 3, h: i.naturalHeight * 3 }; });
  await pg2.setViewportSize({ width: dims.w, height: dims.h });
  await pg2.screenshot({ path: path.join(ROOT, '_contact', 'pixels-icons.png'), clip: { x: 0, y: 0, width: dims.w, height: dims.h } });
  await b.close();
  console.log('wrote', path.join(ROOT, '_contact', 'pixels-icons.png'), dims);
})();
