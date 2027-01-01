// Tests the notes boxes and Send to Claude, in two modes:
// 1) no Claude runtime (this device only), 2) a fake runtime with db, user and comments.
const {chromium} = require('playwright');
const PAGE = 'file://' + require('path').resolve(__dirname, '../../.build/kit/index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (cond, label) => { console.log((cond ? 'PASS ' : 'FAIL ') + label); if (!cond) fails++; };

const fake = (preload, opts) => {
  // runs in the page before its scripts
  const docs = new Map(Object.entries(preload || {}));
  const listeners = [];
  const snap = prefix => {
    const ds = [...docs.entries()].filter(([k]) => k.startsWith(prefix + '/') && !k.slice(prefix.length + 1).includes('/'))
      .map(([k, v]) => ({id: k.split('/').pop(), exists: true, data: () => Object.freeze({...v}), metadata: {fromCache: false, hasPendingWrites: false}}));
    return {docs: ds, size: ds.length, empty: !ds.length, metadata: {fromCache: false, hasPendingWrites: false}, docChanges: () => []};
  };
  const fire = () => listeners.forEach(l => l.fn(snap(l.prefix)));
  window.__writes = [];
  const db = {
    doc: p => ({path: p, set: async d => { window.__writes.push([p, JSON.parse(JSON.stringify(d))]); docs.set(p, JSON.parse(JSON.stringify(d))); setTimeout(fire, 10); }}),
    collection: p => ({path: p, onSnapshot: (fn, err) => { listeners.push({prefix: p, fn}); setTimeout(() => fn(snap(p)), 80); return () => {}; }})
  };
  window.__docs = docs;
  const comments = {
    canSendToClaude: async () => (opts && opts.can) || 'available',
    anchorFor: async el => ({path: 'h1', x: 1, y: 1}),
    sendToClaude: async t => { if (opts && opts.fail) { const e = new Error('x'); e.code = opts.fail; throw e; } window.__sent = t; return {threadId: 't1', commentId: 'c1'}; }
  };
  window.claude = {use: async n => ({db, user: {id: async () => 'u_test'}, comments}[n] || null)};
};

(async () => {
  const b = await chromium.launch();
  // ---------- 1: no runtime ----------
  {
    const ctx = await b.newContext({viewport: {width: 1280, height: 900}});
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(PAGE, {waitUntil: 'load'});
    const n = await p.$$eval('.hn-btn', els => els.length);
    ok(n >= 120, 'a note button on every heading (' + n + ')');
    ok(await p.$eval('#hn-colours', el => el.hidden), 'boxes start closed');
    await p.click('#colours h2 .hn-btn');
    ok(!(await p.$eval('#hn-colours', el => el.hidden)), 'tapping + Note opens the box under the heading');
    ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'nt-colours'), 'focus goes to the box');
    await p.fill('#nt-colours', 'Love the purple. Try the butter yellow?');
    const sub = await p.$('#colours h3 .hn-btn'); await sub.click();
    const subKey = await p.$eval('#colours h3 .hn-btn', bt => bt.getAttribute('aria-controls').slice(3));
    await p.fill('#nt-' + subKey, 'Fine.');
    await sleep(1000);
    ok((await p.textContent('#hn-colours .mn-st')).includes('Saved on this device'), 'local status shows');
    ok((await p.textContent('#send-count')) === '2', 'count is 2');
    ok((await p.textContent('#colours h2 .hn-btn')).includes('✓'), 'pill marks a heading with a note');
    await p.reload({waitUntil: 'load'});
    ok((await p.inputValue('#nt-colours')) === 'Love the purple. Try the butter yellow?' && !(await p.$eval('#hn-colours', el => el.hidden)), 'note survives a reload and shows open');
    await p.click('#send-fab');
    ok(await p.$eval('#send-sheet', d => d.open), 'sheet opens');
    ok(await p.$eval('#sh-send', bt => bt.hidden), 'send hidden without the runtime');
    const pv = await p.inputValue('#sh-pre');
    ok(pv.includes('## Colours') && pv.includes('### ') && pv.includes('Fine.'), 'preview groups notes by section and heading');
    ok(errs.length === 0, 'no errors (' + errs.join(' | ') + ')');
    await ctx.close();
  }
  // ---------- 2: fake runtime ----------
  {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true});
    await ctx.addInitScript(fake, {'data/users/u_test/note-type': {text: 'The serif is lovely.', t: 1000}, 'data/users/u_test/note-gone--old-heading': {text: 'An old note.', t: 900, title: 'Gone › Old heading'}});
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(PAGE, {waitUntil: 'load'});
    await sleep(600);
    ok((await p.inputValue('#nt-type')) === 'The serif is lovely.' && !(await p.$eval('#hn-type', el => el.hidden)), 'loads a note saved in the account, open');
    ok((await p.textContent('#send-count')) === '2', 'count includes an older note (' + (await p.textContent('#send-count')) + ')');
    const k = await p.$eval('#library h3:has-text("Stickers") .hn-btn', bt => bt.getAttribute('aria-controls').slice(3));
    await p.click('#library h3:has-text("Stickers") .hn-btn');
    await p.fill('#nt-' + k, 'Stickers are nice.');
    await sleep(1100);
    const w = await p.evaluate(() => window.__writes);
    ok(w.length === 1 && w[0][0] === 'data/users/u_test/note-' + k && w[0][1].title.startsWith('Illustrations › '), 'saves to data/users/<id>/note-' + k);
    ok((await p.textContent('#hn-' + k + ' .mn-st')).startsWith('Saved '), 'saved status');
    await p.click('#goal h2 .hn-btn');
    await p.type('#nt-goal', 'abc', {delay: 60});
    await sleep(1100);
    const w2 = await p.evaluate(() => window.__writes.filter(x => x[0].endsWith('note-goal')).length);
    ok(w2 === 1, 'one write per pause (' + w2 + ')');
    await p.click('#send-fab');
    await sleep(200);
    ok(!(await p.$eval('#sh-send', bt => bt.hidden)), 'send shown when Claude can receive');
    await p.click('#sh-send');
    await sleep(300);
    const sent = await p.evaluate(() => window.__sent);
    ok(sent && sent.text.includes('## Fonts') && sent.text.includes('## Illustrations') && sent.text.includes('### Stickers') && sent.text.includes('## Goal') && sent.text.includes('## Other notes'), 'sent text holds every note, grouped');
    ok(sent && new TextEncoder().encode(sent.text).length <= 4096, 'sent text within 4 KiB');
    ok((await p.textContent('#sh-msg')).startsWith('Sent.'), 'sent message');
    await sleep(200);
    ok(await p.evaluate(() => window.__docs.has('data/users/u_test/sent-latest')), 'keeps a copy of what was sent');
    await p.screenshot({path: __dirname + '/shots/notes-sheet-390.png'});
    ok(errs.length === 0, 'no errors (' + errs.join(' | ') + ')');
    await ctx.close();
  }
  // ---------- 3: long notes are cut to fit, and refusals are explained ----------
  {
    const ctx = await b.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(fake, {});
    const p = await ctx.newPage();
    await p.goto(PAGE, {waitUntil: 'load'}); await sleep(400);
    const long = 'Long note with accents é and quotes “ ”. '.repeat(70);
    for (const id of ['goal', 'enemy', 'voice', 'colours']) { await p.click('#' + id + ' h2 .hn-btn'); await p.fill('#nt-' + id, long); }
    await sleep(1000);
    await p.click('#send-fab'); await sleep(200); await p.click('#sh-send'); await sleep(300);
    const sent = await p.evaluate(() => window.__sent);
    const n = sent ? new TextEncoder().encode(sent.text).length : 0;
    ok(sent && n <= 4096 && /saved in the kit/.test(sent.text), 'long notes cut to fit with a pointer (' + n + ' bytes)');
    await ctx.close();
    const ctx2 = await b.newContext();
    await ctx2.addInitScript(([f, o]) => { eval('(' + f + ')')({}, o); }, [fake.toString(), {fail: 'consent_required'}]);
    const p2 = await ctx2.newPage();
    await p2.goto(PAGE, {waitUntil: 'load'}); await sleep(400);
    await p2.click('#goal h2 .hn-btn'); await p2.fill('#nt-goal', 'x'); await sleep(900);
    await p2.click('#send-fab'); await sleep(200); await p2.click('#sh-send'); await sleep(300);
    ok((await p2.textContent('#sh-msg')).includes('needs your OK'), 'consent refusal explained');
    await ctx2.close();
  }
  await b.close();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
})();
