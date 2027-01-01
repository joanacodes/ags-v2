const { chromium } = require('playwright');
const { spawn } = require('child_process');
const OUT = require('path').resolve(__dirname, '../../.build/kit');
require('fs').mkdirSync(__dirname + '/dl', { recursive: true });
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8769', '--bind', '127.0.0.1', '--directory', OUT], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://127.0.0.1:8769/index.html', { waitUntil: 'load' }); await p.waitForTimeout(800);
  const grab = async (sel, name) => { await p.locator(sel).scrollIntoViewIfNeeded(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(sel)]); await d.saveAs(__dirname + '/dl/' + name); return d.suggestedFilename(); };
  const out = { x1: await grab('.xt[data-href="myths/x/mono/op-art.png"]', 'x-mono.png'), x2: await grab('.xt[data-href="myths/x/styles/stained-glass.jpg"]', 'x-style.jpg'), x3: await grab('.xt[data-href="myths/x/ags-myth-silhouettes.zip"]', 'x-sil.zip') };
  out.embedFallback = await p.evaluate(() => document.querySelector('#sy-embed a')?.getAttribute('href'));
  out.errs = errs; console.log(JSON.stringify(out)); await b.close(); srv.kill();
})();
