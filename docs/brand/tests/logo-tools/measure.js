const { chromium } = require('playwright');
const items = [
  ['Astrology', 800, 24, -0.02], ['Grammar', 800, 24, -0.02], ['System', 800, 24, -0.02],
  ['Astrology Grammar System', 800, 24, -0.02], ['AGS', 800, 12, -0.03], ['Astrology Grammar System', 700, 24, 0.0],
  ['Astrology ', 800, 24, -0.02], ['[', 800, 24, -0.02], ['Grammar', 800, 24, -0.02], [']', 800, 24, -0.02], [' System', 800, 24, -0.02],
];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.setContent(`<html><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,200..800&display=block"></head><body><svg id="s" width="2000" height="200"></svg></body></html>`);
  await p.waitForTimeout(1200); await p.evaluate(() => document.fonts.load("800 100px 'Bricolage Grotesque'"));
  const out = await p.evaluate((items) => items.map(([t, w, o, ls]) => {
    const s = document.getElementById('s'); s.innerHTML = '';
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    el.setAttribute('font-family', "'Bricolage Grotesque'"); el.setAttribute('font-weight', w); el.setAttribute('font-size', 100);
    el.setAttribute('style', `font-variation-settings:'opsz' ${o};letter-spacing:${ls}em;white-space:pre`); el.setAttribute('y', 100); el.textContent = t; s.appendChild(el);
    const bb = el.getBBox(); return [t, w, o, +el.getComputedTextLength().toFixed(1), +bb.width.toFixed(1), +bb.y.toFixed(1), +bb.height.toFixed(1)];
  }), items);
  console.log(JSON.stringify(out)); await b.close();
})();
