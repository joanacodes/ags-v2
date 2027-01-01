const { chromium } = require('playwright');
const variants = {
  'circle r=0.3': '<circle cx="12" cy="12" r="0.3"/>',
  'M12 12h.01': '<path d="M12 12h.01"/>',
  'M12 12h0': '<path d="M12 12h0"/>',
  'M12 12z': '<path d="M12 12z"/>',
  'circle r=1 (=half stroke)': '<circle cx="12" cy="12" r="1"/>',
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1000, height: 260 }, deviceScaleFactor: 1 });
  const cells = Object.entries(variants).map(([k, v]) => `<div style="display:inline-block;margin:8px;text-align:center;font:12px sans-serif"><svg width="192" height="192" viewBox="6 6 12 12" fill="none" stroke="#340405" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="background:#F1EAE0">${v}</svg><br>${k}</div>`).join('');
  await p.setContent(`<html><body style="margin:0">${cells}</body></html>`);
  await p.screenshot({ path: __dirname + '/dot-test.png' });
  await b.close();
})();
