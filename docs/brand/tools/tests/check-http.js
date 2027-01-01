const { chromium } = require('playwright');
(async () => {
  const file = process.argv[2];
  const b = await chromium.launch();
  const results = [];
  for (const scheme of ['light', 'dark']) {
    for (const w of [360, 390, 700, 1280]) {
      const ctx = await b.newContext({ viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce', deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      const errs = [];
      p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
      p.on('pageerror', e => errs.push(String(e)));
      await p.goto(file, { waitUntil: 'load' });
      await p.waitForTimeout(1500);
      const r = await p.evaluate(() => {
        const de = document.documentElement;
        const over = [];
        for (const el of document.querySelectorAll('body *')) {
          const rc = el.getBoundingClientRect();
          if (rc.width > 0 && (rc.right > de.clientWidth + 1 || rc.left < -1)) {
            // ignore elements inside scrollers or clipped artboards
            let a = el, clipped = false;
            while (a && a !== document.body) { const cs = getComputedStyle(a); if (['auto','scroll','hidden','clip'].includes(cs.overflowX) && a !== el) { clipped = true; break; } a = a.parentElement; }
            if (!clipped) over.push(el.tagName + '.' + (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className));
          }
        }
        const broken = [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
        return { sw: de.scrollWidth, cw: de.clientWidth, over: over.slice(0, 8), nOver: over.length, broken, imgs: document.images.length, h: de.scrollHeight };
      });
      results.push({ scheme, w, ...r, errs: errs.slice(0, 5) });
      await ctx.close();
    }
  }
  for (const r of results) console.log(JSON.stringify(r));
  await b.close();
})();
