// the logo section: every tile shows, each SVG and PNG button saves the exact file, and the ZIP holds all 21 of each
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path'), fs = require('fs');
const OUT = path.resolve(__dirname, '../../.build/kit'); const DL = __dirname + '/dl/'; fs.mkdirSync(DL, { recursive: true });
(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8771', '--bind', '127.0.0.1', '--directory', OUT], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1200));
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 900 }, acceptDownloads: true });
  const p = await ctx.newPage(); const errs = [], bad = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('response', r => { if (r.url().includes('/files/logo') && r.status() !== 200) bad.push(r.status() + ' ' + r.url()); });
  await p.goto('http://127.0.0.1:8771/index.html', { waitUntil: 'load' }); await p.waitForTimeout(800);
  const out = { tiles: await p.locator('#marks .lgt').count(), rows: await p.locator('#marks .lggrid').count() };
  await p.locator('#marks').scrollIntoViewIfNeeded();
  out.imgsOk = await p.evaluate(async () => { const im = [...document.querySelectorAll('#marks .lgt img, .boardtop .lock img, .xav img')]; for (const i of im) { i.loading = 'eager'; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; }); } return im.map(i => i.naturalWidth > 0).filter(Boolean).length + '/' + im.length; });
  const grab = async (sel, name) => { await p.locator(sel).scrollIntoViewIfNeeded(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click(sel)]); await d.saveAs(DL + name); return d.suggestedFilename(); };
  out.svg = await grab('#marks .lgx[data-file="ags-logo-seal-lilac-green.svg"]', 'seal.svg');
  out.png = await grab('#marks .lgx[data-file="ags-logo-name-reversed-beige.png"]', 'name.png');
  out.beige = await grab('#marks .lgx[data-file="ags-logo-seal-beige-lilac.svg"]', 'beige.svg');
  out.zip = await grab('#marks .lgx[data-file="ags-logo-family.zip"]', 'family.zip');
  out.footStars = await p.evaluate(() => document.querySelectorAll('.foot .logo .lstar').length);
  out.coverStar = await p.evaluate(() => document.querySelectorAll('.cv-mast .lstar').length);
  out.oldBars = await p.evaluate(() => document.querySelectorAll('.foot .logo i, .cv-mast i, .bt i').length);
  out.errs = errs; out.bad = bad; console.log(JSON.stringify(out)); await b.close(); srv.kill();
})();
