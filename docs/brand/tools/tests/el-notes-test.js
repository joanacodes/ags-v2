// Tests notes on any element: "✎ Note anything", tap a part of the kit, write, the ✎ badge, reload, send, delete.
// 1) no Claude runtime (this device only), at phone size; 2) a fake runtime with db, user and comments.
const {chromium} = require('playwright');
const path = require('path'); const {spawn} = require('child_process');
const OUT = path.resolve(__dirname, '../../.build/kit'); const PAGE = 'http://127.0.0.1:8772/index.html';   // served, so downloads can fetch their files
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const ok = (cond, label) => { console.log((cond ? 'PASS ' : 'FAIL ') + label); if (!cond) fails++; };

const fake = (preload) => {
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
    collection: p => ({path: p, onSnapshot: (fn) => { listeners.push({prefix: p, fn}); setTimeout(() => fn(snap(p)), 80); return () => {}; }})
  };
  window.__docs = docs;
  const comments = {
    canSendToClaude: async () => 'available',
    anchorFor: async () => ({path: 'h1', x: 1, y: 1}),
    sendToClaude: async t => { window.__sent = t; return {threadId: 't1', commentId: 'c1'}; }
  };
  window.claude = {use: async n => ({db, user: {id: async () => 'u_test'}, comments}[n] || null)};
};

const tapNote = async (p, sel) => { const el = p.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await el.click(); await sleep(150); };

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', '8772', '--bind', '127.0.0.1', '--directory', OUT], {stdio: 'ignore'});
  await sleep(1200);
  const b = await chromium.launch();
  // ---------- 1: no runtime, phone ----------
  {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, acceptDownloads: true});
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    let downloads = 0; p.on('download', () => downloads++);
    await p.goto(PAGE, {waitUntil: 'load'}); await sleep(500);
    const perSec = await p.evaluate(() => Object.fromEntries([...document.querySelectorAll('body > section[id]')].map(s => [s.id, s.querySelectorAll('[data-nk]').length])));
    const total = Object.values(perSec).reduce((a, c) => a + c, 0);
    const empty = Object.entries(perSec).filter(([k, v]) => !v && k !== 'symbols8').map(([k]) => k);
    ok(total > 800 && !empty.length, 'parts that take a note: ' + total + (empty.length ? ', none in ' + empty.join(', ') : ', in every section'));
    const dup = await p.evaluate(() => { const ks = [...document.querySelectorAll('[data-nk]')].map(e => e.dataset.nk); return ks.length - new Set(ks).size; });
    ok(dup === 0, 'every part has its own key');
    // the two buttons sit side by side at the bottom
    const r1 = await p.locator('#en-fab').boundingBox(), r2 = await p.locator('#send-fab').boundingBox();
    ok(r1 && r2 && r1.x + r1.width < r2.x && r1.y > 700, 'Note anything and Send to Claude both fit at the bottom (' + Math.round(r1.x + r1.width) + ' < ' + Math.round(r2.x) + ')');
    // note mode on
    await p.click('#en-fab');
    ok(await p.evaluate(() => document.body.classList.contains('en-on')) && (await p.getAttribute('#en-fab', 'aria-pressed')) === 'true', 'the button turns note mode on');
    ok(!(await p.$eval('#en-toast', t => t.hidden)), 'a hint shows what to do');
    // a logo tile
    await tapNote(p, '#marks figure.lgt:has(img[src*="seal-beige-lilac"])');
    ok(await p.$eval('#en-sheet', d => d.open), 'tapping a logo opens its note box');
    const where = await p.textContent('#en-where');
    ok(where.includes('Logo') && where.includes('The seal, on beige, lilac and green'), 'the box says what the note is on: ' + where);
    ok(await p.$eval('#en-prev img', i => i.src.includes('seal-beige-lilac')), 'and shows a picture of it');
    await p.fill('#en-ta', 'Make the centre a bit smaller.');
    await sleep(900);
    ok((await p.textContent('#en-st')).includes('Saved on this device'), 'saves as you type');
    await p.click('#en-done'); await sleep(150);
    ok(await p.$eval('#marks figure.lgt:has(img[src*="seal-beige-lilac"])', f => !!f.querySelector('.en-badge')), 'a ✎ badge marks the logo');
    ok((await p.textContent('#send-count')) === '1', 'the count goes up');
    // an icon: in note mode a tap notes it instead of downloading
    await tapNote(p, '#icons button.ic');
    ok(await p.$eval('#en-sheet', d => d.open) && (await p.textContent('#en-where')).includes('Icon: '), 'an icon takes a note: ' + (await p.textContent('#en-where')));
    await p.fill('#en-ta', 'Too thin.'); await p.click('#en-done'); await sleep(300);
    ok(downloads === 0, 'no download in note mode');
    // a sign in the signs panel
    await tapNote(p, '#signs button.sg[data-s="09-sagittarius"]');
    ok((await p.textContent('#en-where')).includes('Sagittarius'), 'a sign takes a note');
    await p.fill('#en-ta', 'Love this one.'); await p.click('#en-done'); await sleep(100);
    // a line of copy, a question, a colour, a table row
    await tapNote(p, '#copy .prose li');
    const copyWhere = await p.textContent('#en-where');
    await p.fill('#en-ta', 'Rewrite this line.'); await p.click('#en-done'); await sleep(100);
    ok(copyWhere.startsWith('Copy bank › '), 'a line of copy takes a note: ' + copyWhere.slice(0, 80));
    await tapNote(p, '#questions .prose ol li');
    await p.fill('#en-ta', 'Keep the faces.'); await p.click('#en-done'); await sleep(100);
    await tapNote(p, '#colours .swc:has-text("Butter")');
    ok((await p.textContent('#en-where')).includes('Colour: Butter'), 'a colour takes a note');
    await p.fill('#en-ta', 'Brighter?'); await p.click('#en-done'); await sleep(100);
    await tapNote(p, '#colours table tbody tr');
    ok((await p.textContent('#en-where')).includes('Row: '), 'a table row takes a note');
    await p.fill('#en-ta', 'Check this pair.'); await p.click('#en-done'); await sleep(900);
    ok((await p.textContent('#send-count')) === '7', 'count is 7 (' + (await p.textContent('#send-count')) + ')');
    // note mode off: the page works as before
    await p.click('#en-fab');
    ok(!(await p.evaluate(() => document.body.classList.contains('en-on'))), 'the button turns note mode off');
    const [dl] = await Promise.all([p.waitForEvent('download', {timeout: 15000}), p.click('#marks .lgx[data-file="ags-logo-name-lilac-green.svg"]')]);
    ok(dl && dl.suggestedFilename() === 'ags-logo-name-lilac-green.svg', 'downloads work again with note mode off');
    // the badge opens the note outside note mode
    await p.locator('#colours .swc:has-text("Butter") .en-badge').click(); await sleep(150);
    ok(await p.$eval('#en-sheet', d => d.open) && (await p.inputValue('#en-ta')) === 'Brighter?', 'the ✎ badge reopens the note');
    await p.click('#en-done');
    // reload: everything comes back
    await p.reload({waitUntil: 'load'}); await sleep(600);
    ok((await p.textContent('#send-count')) === '7', 'notes survive a reload');
    const badges = await p.$$eval('.en-badge', els => els.length);
    ok(badges === 7, 'badges come back (' + badges + ')');
    // the send sheet lists them, with Show
    await p.click('#send-fab'); await sleep(200);
    const pv = await p.inputValue('#sh-pre');
    ok(pv.includes('## Logo') && pv.includes('### On “The seal, on beige, lilac and green”') && pv.includes('Make the centre a bit smaller.')
      && pv.includes('## Colours') && pv.includes('Colour: Butter') && pv.includes('## Open questions') && pv.includes('Keep the faces.'), 'the text to send names each part');
    ok(pv.indexOf('## Logo') < pv.indexOf('## Colours') && pv.indexOf('## Colours') < pv.indexOf('## Icons'), 'in page order');
    const items = await p.$$eval('#sh-list .sh-it', els => els.length);
    ok(items === 7 && !(await p.$eval('#sh-det', d => d.hidden)), 'one line per note in the list (' + items + ')');
    await p.click('#sh-det summary');
    await p.locator('#sh-list .sh-it:has-text("Butter") .sh-show').click(); await sleep(900);
    const shown = await p.evaluate(() => { const e = document.querySelector('#colours .swc.en-has'); const r = e.getBoundingClientRect(); return e.classList.contains('en-flash') && r.top >= 0 && r.bottom <= innerHeight; });
    ok(shown && !(await p.$eval('#send-sheet', d => d.open)), 'Show takes you to the noted part');
    // delete
    await p.locator('#colours .swc:has-text("Butter") .en-badge').click(); await sleep(150);
    await p.click('#en-del'); await sleep(300);
    ok((await p.textContent('#send-count')) === '6' && !(await p.$('#colours .swc:has-text("Butter") .en-badge')), 'deleting a note removes it and its badge');
    await p.screenshot({path: __dirname + '/shots/el-notes-390.png'});
    ok(errs.length === 0, 'no errors (' + errs.join(' | ') + ')');
    await ctx.close();
  }
  // ---------- 2: fake runtime ----------
  {
    const ctx = await b.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(fake, {
      'data/users/u_test/note-el--colours--colour-butter': {text: 'From my phone.', t: 1000, title: 'Colours › Colour: Butter', sec: 'colours', kind: 'element'},
      'data/users/u_test/note-el--marks--logo-ags-logo-old-one': {text: 'An old logo note.', t: 900, title: 'Logo › The logo family › An old logo', sec: 'marks', kind: 'element'}
    });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(PAGE, {waitUntil: 'load'}); await sleep(700);
    ok(!!(await p.$('#colours .swc:has-text("Butter") .en-badge')), 'a note saved in the account shows its badge');
    ok((await p.textContent('#send-count')) === '2', 'count includes a note on a part that is gone (' + (await p.textContent('#send-count')) + ')');
    await p.click('#en-fab');
    await tapNote(p, '#library figure.lcard');
    const k = await p.$eval('#library figure.lcard', f => f.dataset.nk);
    await p.fill('#en-ta', 'Nice.'); await sleep(1100);
    const w = await p.evaluate(() => window.__writes);
    const mine = w.filter(x => x[0] === 'data/users/u_test/note-' + k);
    ok(mine.length === 1 && mine[0][1].kind === 'element' && mine[0][1].title.startsWith('Illustrations › ') && mine[0][1].text === 'Nice.', 'saves to data/users/<id>/note-' + k);
    ok((await p.textContent('#en-st')).startsWith('Saved '), 'saved status');
    await p.click('#en-done');
    await p.click('#en-fab');
    await p.click('#send-fab'); await sleep(250);
    await p.click('#sh-send'); await sleep(300);
    const sent = await p.evaluate(() => window.__sent);
    ok(sent && sent.text.includes('## Illustrations') && sent.text.includes('Nice.') && sent.text.includes('From my phone.') && sent.text.includes('### On “An old logo”'), 'sent text holds every note, even on a part that is gone');
    ok(errs.length === 0, 'no errors (' + errs.join(' | ') + ')');
    await ctx.close();
  }
  await b.close(); srv.kill();
  console.log(fails ? fails + ' FAILED' : 'ALL PASSED');
})();
