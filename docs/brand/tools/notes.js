{
  // Notes, saved as you type and sent to Claude in one go.
  // 1. Every heading has "+ Note": a box opens right under it.
  // 2. "✎ Note anything" (bottom left) turns on note mode: tap any part of the kit (a logo, a colour, a rule,
  //    a line of copy, an icon, a table row…) and write a note on that very thing. A ✎ badge marks it.
  // Notes live in the viewer's private space (data/users/<id>/note-<key>), with a copy on this device.
  // "Send to Claude" posts every note as one comment, grouped by section, with a copy fallback.
  const SEC_NAMES = {summary: 'The kit in 30 seconds', board: 'The brand board', notes: 'Reading notes', goal: 'Goal', enemy: 'Enemy',
    voice: 'Voice', copy: 'Copy bank', marks: 'Logo', colours: 'Colours', type: 'Fonts', images: 'Images', signs: 'Signs',
    myths: 'Sign illustrations', symbols8: 'Symbols', library: 'Illustrations', icons: 'Icons', layout: 'Layout',
    templates: 'Templates', profiles: 'Profiles', prompt: 'Brand prompt', files: 'Files', appendix: 'Appendix', questions: 'Open questions'};
  const LS = 'ags-kit-notes-v1';
  const $ = id => document.getElementById(id);
  const N = {};            // every note, heading (kind h) or element (kind e): key -> record
  const orphans = {};      // heading notes saved under a heading that no longer exists
  const meta = new Map();  // element key -> {el, sec, kind, name, sub, ctx}
  const store = {db: null, uid: null, ready: false, mode: 'pending'}; // pending | cloud | local | readonly
  const use = (window.claude && typeof window.claude.use === 'function')
    ? n => Promise.resolve().then(() => window.claude.use(n)).catch(() => null) : null;
  if (!use) store.mode = 'local';
  let lsOK = true, lastSent = '';
  const recs = () => Object.values(N);
  const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { lsOK = false; return {}; } };
  const lsWrite = () => {
    if (!lsOK) return;
    try {
      const o = {};
      for (const n of recs()) if (n.t) o[n.key] = n.kind === 'e' ? {text: n.text, t: n.t, title: n.title, sec: n.sec, ctx: n.ctx || ''} : {text: n.text, t: n.t, title: n.title};
      for (const [k, v] of Object.entries(orphans)) if (v.t) o[k] = v;
      localStorage.setItem(LS, JSON.stringify(o));
    } catch (e) { lsOK = false; }
  };
  const two = x => String(x).padStart(2, '0');
  const hhmm = t => { const d = new Date(t); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) + ', ' + hhmm(d); };
  const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(62, ta.scrollHeight + 2) + 'px'; };
  const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'part';
  const txt = e => (e ? e.textContent : '').replace(/\s+/g, ' ').trim();
  const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
  const h32 = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const safe = s => { const x = s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); return x.length > 90 ? x.slice(0, 80) + '-' + h32(x) : x; };
  const blank = () => ({text: '', t: 0, syncedT: 0, inflight: false, again: false, timer: 0, retried: false, pending: null});
  const has = n => !!(n && n.text.trim());

  // ---------- 1. one note per heading ----------
  const makeNote = (key, sec, secName, heading, label, pillHost, after) => {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'hn-btn'; btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'hn-' + key); btn.setAttribute('aria-label', 'Note on ' + label);
    btn.textContent = '+ Note';
    pillHost.appendChild(btn);
    const box = document.createElement('div'); box.className = 'hnote'; box.id = 'hn-' + key; box.hidden = true;
    const ta = document.createElement('textarea'); ta.className = 'mn-ta'; ta.id = 'nt-' + key; ta.rows = 2;
    ta.setAttribute('aria-label', 'Your note on ' + label);
    ta.placeholder = 'Your note on “' + label + '”. It saves as you type.';
    const st = document.createElement('p'); st.className = 'mn-st'; st.setAttribute('aria-live', 'polite');
    box.append(ta, st); after.insertAdjacentElement('afterend', box);
    const title = heading ? secName + ' › ' + heading : secName;
    N[key] = Object.assign(blank(), {key, kind: 'h', sec, secName, heading, title, btn, box, ta, st, hEl: pillHost});
    btn.addEventListener('click', () => {
      const open = box.hidden;
      box.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      if (open) { grow(ta); ta.focus(); }
    });
  };
  const SECTIONS = [...document.querySelectorAll('body > section[id]')];
  SECTIONS.forEach(sec => {
    const id = sec.id, used = {};
    const hs = [...sec.querySelectorAll('h1, h2, h3, h4')].filter(h => !h.closest('.art, .hnote, dialog'));
    const top = hs[0];
    const secName = SEC_NAMES[id] || (top ? top.textContent.trim() : id);
    if (!hs.length) {
      const anchor = sec.querySelector('.cap') || sec.querySelector('.wrap') || sec;
      const row = document.createElement('p'); row.className = 'hn-row';
      anchor.insertAdjacentElement('afterend', row);
      makeNote(id, id, secName, '', secName, row, row);
      return;
    }
    hs.forEach((h, i) => {
      const text = h.textContent.trim();
      if (i === 0) { makeNote(id, id, secName, '', secName, h, h); return; }
      let k = id + '--' + slug(text);
      if (used[k]) { used[k]++; k += '-' + used[k]; } else used[k] = 1;
      makeNote(k, id, secName, text, text, h, h);
    });
  });

  // ---------- 2. a note on any element ----------
  // what can take a note, most specific first; a tap finds the innermost one
  const UNITS = [
    ['figure', 'fig'], ['.bgrid > .art', 'board'], ['.xhead', 'card'], ['.swc', 'colour'], ['.role', 'role'], ['.spec', 'spec'],
    ['.fact', 'fact'], ['.hlc', 'hl'], ['.file', 'file'], ['.stk', 'sticker'], ['button.ic', 'icon'], ['button.sym', 'sym'],
    ['button.sg', 'sg'], ['.chipset > button', 'design'], ['p.lgrow', 'ver'],
    ['.prose > p', 'p'], ['.prose > blockquote', 'q'], ['.prose li', 'li'], ['p.intro', 'p'], ['p.cap', 'p'], ['pre', 'pre'],
    ['ul.lgrules > li', 'li'], ['ul.lgroles > li', 'li'], ['ol.rules > li', 'li'], ['table tbody tr', 'tr']
  ];
  const INLINE = {p: 1, q: 1, li: 1, pre: 1, tr: 1, ver: 1, design: 1};   // these get the badge in the text, the rest in a corner
  const SKIP = '.hnote, dialog, .sendfab, .enfab, .en-ui, .hn-btn, .hn-row, .notehint';
  const own = el => {   // an element's own words: line breaks become spaces, nested lists and note UI are left out
    const c = el.cloneNode(true);
    c.querySelectorAll('ul, ol, .en-badge, .hn-btn, .hnote, button.copy, script, style').forEach(x => x.remove());
    c.querySelectorAll('br').forEach(x => x.replaceWith(' '));
    return txt(c);
  };
  const chipName = sec => { const c = sec && sec.querySelector('.chipset button[aria-pressed="true"]'); return c ? txt(c) : ''; };
  const describe = (el, kind) => {
    const cap = el.querySelector(':scope > figcaption');
    let name = '', key = '', ctx = '';
    if (kind === 'fig') {
      if (el.classList.contains('lgt')) {
        const f = el.querySelector('[data-file]'), g = el.closest('.lggrid'), row = g && g.previousElementSibling;
        name = txt(cap) + (row && row.classList.contains('lgrow') ? ', ' + txt(row).toLowerCase() : '');
        key = 'logo-' + (f ? f.dataset.file.replace(/\.[a-z]+$/, '') : h32(name));
      } else if (el.classList.contains('lcard')) {
        const im = el.querySelector('img');
        name = ((im && im.alt) || el.dataset.name || 'Illustration') + ' (' + (el.dataset.set || 'illustration') + ')';
        key = 'ill-' + (el.dataset.set || '') + '-' + (el.dataset.name || h32(name));
      } else if (el.classList.contains('pat')) {
        const sw = el.querySelector('[aria-label]'); name = 'Pattern: ' + (sw ? sw.getAttribute('aria-label') : txt(cap)); key = 'pat-' + name;
      } else {
        const c = txt(cap) || (el.querySelector('img') || {}).alt || own(el);
        name = cut(c, 90); key = 'fig-' + h32(c.toLowerCase());
      }
    } else if (kind === 'board' || kind === 'card') {
      const c = own(el); name = (kind === 'board' ? 'Board card: ' : '') + cut(c, 70); key = kind + '-' + h32(c.toLowerCase());
    } else if (kind === 'colour') { const s = txt(el.querySelector('strong')); name = 'Colour: ' + s; ctx = cut(own(el), 160); key = 'colour-' + s; }
    else if (kind === 'role') { const s = txt(el.querySelector('strong')); name = 'Colour role: ' + cut(own(el), 70); key = 'role-' + s; }
    else if (kind === 'fact') { const s = txt(el.querySelector('dt')); name = s + ': ' + cut(txt(el.querySelector('dd')), 70); key = 'fact-' + s; }
    else if (kind === 'hl') { const s = txt(el.querySelector('span')) || own(el); name = 'Highlight: ' + s; key = 'hl-' + s; }
    else if (kind === 'file') { const s = txt(el.querySelector('a')) || own(el); name = 'File: ' + s; key = 'file-' + s; }
    else if (kind === 'sticker') { const im = el.querySelector('img'); const s = (im && im.alt) || own(el) || 'sticker'; name = 'Sticker: ' + s; key = 'stk-' + h32(s + (im ? im.src.slice(-120) : '')); }
    else if (kind === 'icon') { const s = txt(el.querySelector('span')) || el.dataset.sym || ''; name = 'Icon: ' + s; key = 'icon-' + (el.dataset.file || s); }
    else if (kind === 'sym') { const s = (el.getAttribute('aria-label') || '').replace(/^Download the /, ''); name = 'Symbol: ' + s; key = 'sym-' + (el.dataset.file || s); }
    else if (kind === 'sg') { name = (el.dataset.name || '') + (el.dataset.sub ? ': ' + el.dataset.sub : ''); key = 'sg-' + (el.dataset.s || name); }
    else if (kind === 'design') { const s = txt(el); name = 'Design: ' + s; key = 'design-' + (el.dataset.sgd || s); }
    else if (kind === 'ver') { const s = txt(el); name = 'Logo version: ' + s; key = 'ver-' + s; }
    else if (kind === 'tr') { const cells = [...el.cells].map(c => own(c)); const s = cells.join(' · '); name = 'Row: ' + cut(s, 90); ctx = cut(s, 300); key = 'tr-' + h32(cells.join('|').toLowerCase().slice(0, 400)); }
    else { const s = own(el); name = cut(s, 90); ctx = cut(s, 300); key = kind + '-' + h32(s.toLowerCase().slice(0, 400)); }
    return {name: name || 'this part', key: safe(key) || h32(name), ctx};
  };
  const headText = h => { const c = h.cloneNode(true); c.querySelectorAll('.hn-btn').forEach(x => x.remove()); return txt(c); };
  const subs = () => {   // the heading each element sits under
    for (const sec of SECTIONS) {
      const w = document.createTreeWalker(sec, NodeFilter.SHOW_ELEMENT); let cur = '';
      while (w.nextNode()) {
        const e = w.currentNode;
        if (/^H[2-4]$/.test(e.tagName) && !e.closest('.art, .hnote, dialog')) cur = headText(e);
        else if (e.dataset && e.dataset.nk && meta.has(e.dataset.nk)) meta.get(e.dataset.nk).sub = cur;
      }
    }
  };
  const seenK = {};
  const markAll = () => {
    let added = 0;
    for (const sec of SECTIONS) {
      const sid = sec.id, seen = seenK[sid] || (seenK[sid] = {});
      for (const [sel, kind] of UNITS) for (const el of sec.querySelectorAll(sel)) {
        if (el.dataset.nk || el.closest(SKIP)) continue;
        const art = el.closest('.art'); if (art && art !== el) continue;
        const d = describe(el, kind);
        let k = 'el--' + sid + '--' + d.key;
        if (seen[k]) { seen[k]++; k += '-' + seen[k]; } else seen[k] = 1;
        el.dataset.nk = k; el.classList.add('en-u');
        meta.set(k, {el, sec: sid, kind, name: d.name, ctx: d.ctx, sub: ''});
        added++;
      }
    }
    if (added) { subs(); for (const [k, m] of meta) if (N[k]) { N[k].el = m.el; updBadge(k); } }
    return added;
  };
  const secTitle = s => SEC_NAMES[s] || s;
  const elTitle = k => { const m = meta.get(k); if (!m) return N[k] ? N[k].title : k; return secTitle(m.sec) + (m.sub && m.sub !== secTitle(m.sec) ? ' › ' + m.sub : '') + ' › ' + m.name; };
  const ctxNow = k => { const m = meta.get(k); if (!m) return N[k] ? N[k].ctx : ''; return m.kind === 'sg' ? 'Showing the ' + (chipName(m.el.closest('section')) || 'chosen') + ' design' : (m.ctx || ''); };
  const elRec = (k, data) => {
    if (N[k]) return N[k];
    const m = meta.get(k);
    const sec = (m && m.sec) || (data && data.sec) || k.split('--')[1] || '';
    N[k] = Object.assign(blank(), {key: k, kind: 'e', sec, secName: secTitle(sec), title: (data && String(data.title || '')) || (m ? elTitle(k) : k),
      ctx: (data && String(data.ctx || '')) || '', el: m ? m.el : null});
    return N[k];
  };
  const elName = n => {
    const m = meta.get(n.key); if (m) return {name: m.name, sub: m.sub && m.sub !== secTitle(m.sec) ? m.sub : ''};
    const parts = (n.title || n.key).split(' › ');
    return {name: parts[parts.length - 1], sub: parts.length > 2 ? parts.slice(1, -1).join(' › ') : ''};
  };
  const updBadge = k => {
    const n = N[k], m = meta.get(k); if (!m || !m.el) return;
    const el = m.el, on = has(n), inline = !!INLINE[m.kind];
    const host = el.tagName === 'TR' ? (el.cells[0] || el) : el;
    el.classList.toggle('en-has', on); el.classList.toggle('en-t', on && inline); host.classList.toggle('en-host', on && !inline);
    let b = host.querySelector(':scope > .en-badge');
    if (on && !b) {
      b = document.createElement(el.tagName === 'BUTTON' ? 'span' : 'button');
      if (b.tagName === 'BUTTON') b.type = 'button';
      b.className = 'en-badge' + (inline ? ' in' : ''); b.textContent = '✎';
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); openEd(k); });
      const nest = el.tagName === 'LI' ? el.querySelector(':scope > ul, :scope > ol') : null;
      if (nest) el.insertBefore(b, nest); else if (m.kind === 'pre') host.insertBefore(b, host.firstChild); else host.appendChild(b);
    } else if (!on && b) b.remove();
    if (b && on) { b.setAttribute('aria-label', 'Your note on ' + m.name); b.title = 'Your note: ' + cut(n.text.trim(), 80); }
  };
  markAll();

  // ---------- saving ----------
  const show = n => {
    if (n.kind !== 'h') { updBadge(n.key); return; }
    n.btn.classList.toggle('has', has(n)); n.btn.textContent = has(n) ? 'Note ✓' : '+ Note';
    n.box.classList.toggle('has', has(n));
    if (has(n) && n.box.hidden) { n.box.hidden = false; n.btn.setAttribute('aria-expanded', 'true'); grow(n.ta); }
  };
  const count = () => recs().filter(has).length + Object.values(orphans).filter(o => (o.text || '').trim()).length;
  const updCount = () => { const c = count(); $('send-count').textContent = String(c); $('send-fab').setAttribute('aria-label', 'Send to Claude, ' + c + ' note' + (c === 1 ? '' : 's')); };
  const ed = $('en-sheet'), edTa = $('en-ta'), edSt = $('en-st'), edWhere = $('en-where'), edPrev = $('en-prev'), edDel = $('en-del');
  let edKey = null;
  const status = (k, kind) => {
    const n = N[k]; if (!n) return;
    const msg = {
      saving: 'Saving…',
      saved: 'Saved ' + hhmm(n.t),
      local: lsOK ? 'Saved on this device' : 'Not saved: this view can’t keep notes. Copy them before you leave.',
      waiting: 'Saved on this device. Syncing…',
      error: 'Not synced yet, but kept on this device. Type again to retry.',
      readonly: 'This view can’t save to your account. Kept on this device.',
      typing: ''
    }[kind];
    if (msg === undefined) return;
    if (n.kind === 'h') n.st.textContent = msg; else if (edKey === k) edSt.textContent = msg;
  };

  // this device's copy first; the account's copy wins when it is newer
  const cached = lsRead();
  for (const [k, c] of Object.entries(cached)) {
    if (!c || typeof c.text !== 'string') continue;
    const n = N[k];
    if (n && n.kind === 'h') { n.text = c.text; n.t = +c.t || 0; n.ta.value = c.text; show(n); }
    else if (k.startsWith('el--')) { const r = elRec(k, c); r.text = c.text; r.t = +c.t || 0; show(r); }
    else orphans[k] = {text: c.text, t: +c.t || 0, title: c.title || k};
  }
  updCount();

  const save = async k => {
    const n = N[k]; if (!n) return; clearTimeout(n.timer);
    if (!store.ready) { status(k, store.mode === 'pending' ? 'waiting' : store.mode === 'readonly' ? 'readonly' : 'local'); return; }
    if (n.t <= n.syncedT) { status(k, has(n) ? 'saved' : 'typing'); return; }
    if (n.inflight) { n.again = true; return; }
    n.inflight = true; status(k, 'saving');
    const t = n.t, text = n.text;
    const doc = {key: k, sec: n.sec, title: n.title, text, t, updatedAt: new Date(t).toISOString()};
    if (n.kind === 'e') { doc.kind = 'element'; doc.ctx = n.ctx || ''; }
    try {
      await store.db.doc('data/users/' + store.uid + '/note-' + k).set(doc);
      n.syncedT = Math.max(n.syncedT, t); n.retried = false;
      if (n.t <= n.syncedT) status(k, text.trim() ? 'saved' : 'typing');
    } catch (e) {
      const code = e && e.code;
      if (code === 'invalid_argument') status(k, 'readonly');
      else if (code === 'unavailable' && !n.retried) { n.retried = true; setTimeout(() => save(k), 2000 + Math.random() * 2000); }
      else status(k, 'error');
    } finally {
      n.inflight = false;
      if (n.again) { n.again = false; save(k); }
      else if (n.pending) applyPending(k);
    }
  };
  const merge = (k, data) => {
    const rt = Number(data.t) || 0, rtext = typeof data.text === 'string' ? data.text : '';
    let n = N[k];
    if (!n && k.startsWith('el--')) n = elRec(k, data);
    if (!n) { if (!orphans[k] || rt > orphans[k].t) orphans[k] = {text: rtext, t: rt, title: String(data.title || k)}; return; }
    if (rt > n.t) {
      const typing = n.kind === 'h' ? document.activeElement === n.ta : (edKey === k && document.activeElement === edTa);
      if (typing || n.inflight) { n.pending = {t: rt, text: rtext}; return; }
      n.text = rtext; n.t = rt; n.syncedT = Math.max(n.syncedT, rt);
      if (n.kind === 'h') { n.ta.value = rtext; grow(n.ta); } else if (edKey === k) edTa.value = rtext;
      show(n); lsWrite();
      status(k, rtext.trim() ? 'saved' : 'typing');
    } else n.syncedT = Math.max(n.syncedT, rt);
  };
  const applyPending = k => { const n = N[k], p = n.pending; n.pending = null; if (p && p.t > n.t) merge(k, p); updCount(); };
  const typed = (n, value) => {
    n.text = value; n.t = Date.now(); n.pending = null;
    if (n.kind === 'e') { n.title = elTitle(n.key); n.ctx = ctxNow(n.key); }
    lsWrite(); show(n); updCount(); status(n.key, 'typing');
    clearTimeout(n.timer); n.timer = setTimeout(() => save(n.key), 700);
  };
  for (const n of recs()) if (n.kind === 'h') {
    n.ta.addEventListener('input', () => { typed(n, n.ta.value); grow(n.ta); });
    n.ta.addEventListener('blur', () => { if (n.t > n.syncedT) save(n.key); else if (n.pending) applyPending(n.key); });
  }
  const flushAll = () => recs().forEach(n => { if (n.t > n.syncedT) save(n.key); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
  window.addEventListener('pagehide', flushAll);

  // the account's copy
  if (use) Promise.all([use('db'), use('user')]).then(async ([db, user]) => {
    let uid = null;
    try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
    if (!db || !uid) { store.mode = 'local'; recs().forEach(n => { if (n.kind === 'h' && n.st.textContent) status(n.key, 'local'); }); return; }
    store.db = db; store.uid = uid;
    const slow = setTimeout(() => { if (!store.ready) recs().forEach(n => { if (n.kind === 'h' && n.st.textContent) status(n.key, 'waiting'); }); }, 10000);
    try {
      db.collection('data/users/' + uid).onSnapshot(snap => {
        for (const d of snap.docs) {
          if (!d.exists) continue;
          if (d.id.startsWith('note-')) merge(d.id.slice(5), d.data() || {});
          else if (d.id === 'sent-latest') lastSent = String((d.data() || {}).sentAt || lastSent);
        }
        if (!snap.metadata.fromCache && !store.ready) {
          clearTimeout(slow); store.ready = true; store.mode = 'cloud';
          recs().forEach(n => { if (n.t > n.syncedT) save(n.key); else if (has(n)) status(n.key, 'saved'); });
        }
        updCount();
      }, () => { clearTimeout(slow); store.ready = false; store.mode = 'local'; });
    } catch (e) { clearTimeout(slow); store.mode = 'local'; }
  });

  // ---------- the note box for an element ----------
  const enFab = $('en-fab'), toast = $('en-toast');
  let noting = false, toastT = 0;
  const openDialog = d => { if (typeof d.showModal === 'function') { if (!d.open) d.showModal(); } else d.setAttribute('open', ''); };
  const closeDialog = d => { if (typeof d.close === 'function') { if (d.open) d.close(); } else d.removeAttribute('open'); };
  const preview = m => {
    edPrev.textContent = ''; edPrev.className = 'en-prev';
    if (!m || !m.el) return;
    const el = m.el, img = el.querySelector('img');
    if (img && (m.kind === 'fig' || m.kind === 'sticker')) {
      const c = img.cloneNode(true); ['loading', 'width', 'height', 'id'].forEach(a => c.removeAttribute(a)); c.alt = '';
      edPrev.appendChild(c); edPrev.classList.add('pic');
    } else if (m.kind === 'icon' || m.kind === 'sym' || m.kind === 'sg') {
      const s = el.querySelector('svg'); if (s) { const c = s.cloneNode(true); c.removeAttribute('id'); edPrev.appendChild(c); edPrev.classList.add('pic'); }
    } else if (m.kind === 'colour') {
      const b = el.querySelector('b'); if (b) { const sw = document.createElement('span'); sw.className = 'en-sw'; sw.style.background = b.style.background; edPrev.appendChild(sw); }
    }
    const words = ctxNow(m.el.dataset.nk);
    if (words || !edPrev.classList.contains('pic')) { const q = document.createElement('p'); q.className = 'en-q'; q.textContent = words || m.name; edPrev.appendChild(q); }
  };
  const openEd = k => {
    const m = meta.get(k); if (!m) return;
    const n = elRec(k);
    edKey = k;
    edWhere.textContent = elTitle(k);
    preview(m);
    edTa.value = n.text;
    edSt.textContent = has(n) ? (store.ready && n.t <= n.syncedT ? 'Saved ' + hhmm(n.t) : store.mode === 'local' ? 'Saved on this device' : '') : '';
    edDel.hidden = !has(n);
    clearTimeout(toastT); toast.hidden = true;
    openDialog(ed);
    setTimeout(() => { try { edTa.focus({preventScroll: true}); } catch (e) { edTa.focus(); } }, 40);
  };
  const closeEd = () => closeDialog(ed);
  ed.addEventListener('close', () => { const n = edKey && N[edKey]; if (n && n.t > n.syncedT) save(n.key); edKey = null; });
  edTa.addEventListener('input', () => { const n = N[edKey]; if (!n) return; typed(n, edTa.value); edDel.hidden = !has(n); });
  edTa.addEventListener('blur', () => { const n = edKey && N[edKey]; if (n && n.t > n.syncedT) save(n.key); else if (n && n.pending) applyPending(n.key); });
  edDel.addEventListener('click', () => { const n = N[edKey]; if (!n) return; edTa.value = ''; typed(n, ''); closeEd(); });
  $('en-done').addEventListener('click', closeEd);
  $('en-x').addEventListener('click', closeEd);
  ed.addEventListener('click', e => { if (e.target === ed) closeEd(); });

  // ---------- note mode ----------
  const setMode = v => {
    noting = v; document.body.classList.toggle('en-on', v);
    enFab.setAttribute('aria-pressed', String(v));
    enFab.innerHTML = v ? '✓ Done<span class="lg">\u00a0noting</span>' : '✎ Note<span class="lg">\u00a0anything</span>';
    clearTimeout(toastT);
    if (v) { markAll(); toast.textContent = 'Tap any part of the kit to leave a note on it.'; toast.hidden = false; toastT = setTimeout(() => { toast.hidden = true; }, 3800); }
    else toast.hidden = true;
  };
  enFab.addEventListener('click', () => setMode(!noting));
  document.addEventListener('click', e => {
    if (!noting) return;
    const t = e.target; if (!(t instanceof Element)) return;
    if (t.closest('.en-ui, .enfab, .sendfab, dialog, .hn-btn, .hnote, .toc')) return;
    const el = t.closest('[data-nk]'); if (!el) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    openEd(el.dataset.nk);
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && noting && !ed.open && !$('send-sheet').open) setMode(false); });
  window.addEventListener('load', () => { if (markAll()) updCount(); });

  // ---------- send to Claude ----------
  const fab = $('send-fab'), sheet = $('send-sheet'), pre = $('sh-pre'), sendBtn = $('sh-send'), copyBtn = $('sh-copy');
  const msgEl = $('sh-msg'), sumEl = $('sh-sum'), fine = $('sh-fine'), listEl = $('sh-list'), detEl = $('sh-det');
  const anchorEl = document.querySelector('#summary h1') || document.body;
  let comments = null;
  if (use) use('comments').then(c => { comments = c; });
  const clean = s => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  const bytes = s => new TextEncoder().encode(s).length;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const anchorOf = n => (n.kind === 'h' ? n.hEl : n.el);
  const SEC_ORDER = SECTIONS.map(s => s.id);
  const sorted = () => {   // notes with text, by section, then in page order
    const live = recs().filter(has), bySec = {};
    for (const n of live) (bySec[n.sec] || (bySec[n.sec] = [])).push(n);
    const out = [];
    for (const s of SEC_ORDER.concat(Object.keys(bySec).filter(s => !SEC_ORDER.includes(s)))) {
      const list = bySec[s]; if (!list) continue;
      list.sort((a, b) => {
        const x = anchorOf(a), y = anchorOf(b);
        if (x && y) { if (x === y) return a.kind === 'h' ? -1 : 1; return (x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING) ? -1 : 1; }
        return x ? -1 : y ? 1 : 0;
      });
      out.push([s, list]);
    }
    return out;
  };
  // blocks in page order: a section line, then its notes
  const blocks = () => {
    const out = sorted().map(([s, list]) => '## ' + (SEC_NAMES[s] || list[0].secName || s) + '\n' + list.map(n => {
      if (n.kind === 'h') return (n.heading ? '### ' + n.heading + '\n' : '') + n.text.trim();
      const {name, sub} = elName(n);
      return '### On “' + name + '”' + (sub ? ' (' + sub + ')' : '') + '\n' + n.text.trim();
    }).join('\n\n'));
    const extra = Object.values(orphans).filter(o => (o.text || '').trim());
    if (extra.length) out.push('## Other notes\n' + extra.map(o => '### ' + o.title + '\n' + o.text.trim()).join('\n\n'));
    return out;
  };
  const intro = c => 'My notes on the AGS brand kit (' + plural(c, 'note') + '):\n\n';
  const fullText = () => { const b = blocks(); return b.length ? clean(intro(count()) + b.join('\n\n')) : ''; };
  const LIMIT = 3900; // a comment holds 4 KiB
  const fit = () => {
    const full = fullText();
    if (bytes(full) <= LIMIT) return full;
    const b = blocks();
    let out = clean('My notes on the AGS brand kit (' + plural(count(), 'note') + '). The full text is saved in the kit.\n\n');
    for (let i = 0; i < b.length; i++) {
      const block = clean(b[i] + '\n\n');
      const rest = '(More notes are saved in the kit: read them there.)';
      if (bytes(out + block) + bytes(rest) > LIMIT) {
        if (i === 0) {
          let x = block;
          while (x.length && bytes(out + x) + 60 > LIMIT) x = x.slice(0, Math.floor(x.length * 0.92));
          return out + x.trimEnd() + '…\n\n(The rest is saved in the kit: read it there.)';
        }
        return out + rest;
      }
      out += block;
    }
    return out.trimEnd();
  };
  const goTo = n => {
    const a = anchorOf(n); if (!a) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (n.kind === 'h') { n.box.hidden = false; n.btn.setAttribute('aria-expanded', 'true'); }
    a.scrollIntoView({block: 'center', behavior: calm ? 'auto' : 'smooth'});
    a.classList.add('en-flash'); setTimeout(() => a.classList.remove('en-flash'), 2200);
  };
  const renderList = () => {
    listEl.textContent = '';
    const all = [].concat(...sorted().map(([, l]) => l));
    for (const n of all) {
      const row = document.createElement('div'); row.className = 'sh-it';
      const p = document.createElement('p'), s = document.createElement('strong');
      s.textContent = n.kind === 'h' ? n.title : secTitle(n.sec) + ' › ' + elName(n).name;
      p.append(s, document.createTextNode(' ' + cut(n.text.trim().replace(/\s+/g, ' '), 90)));
      row.appendChild(p);
      if (anchorOf(n)) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'sh-show'; b.textContent = 'Show';
        b.setAttribute('aria-label', 'Show this note in the kit');
        b.addEventListener('click', () => { closeDialog(sheet); goTo(n); });
        row.appendChild(b);
      }
      listEl.appendChild(row);
    }
    detEl.hidden = !all.length;
    detEl.querySelector('summary').textContent = 'See them one by one (' + all.length + ')';
  };
  const refresh = async () => {
    const c = count(), full = fullText();
    pre.value = full || 'No notes yet. Press “✎ Note anything” and tap any part of the kit, or use “+ Note” next to a heading. Notes save as you type.';
    sumEl.textContent = (c ? plural(c, 'note') : 'Nothing to send yet') + (lastSent ? ' · last sent ' + when(lastSent) : '');
    renderList();
    let can = 'off';
    if (comments) { try { can = await comments.canSendToClaude(); } catch (e) { can = 'off'; } }
    const ok = can === 'available';
    sendBtn.hidden = !ok; sendBtn.disabled = !c; copyBtn.disabled = !c;
    copyBtn.classList.toggle('pri', !ok);
    const saved = store.ready ? ' Or just tell Claude “read my notes”: they’re saved in the kit.' : '';
    fine.textContent = ok
      ? 'Your notes are private to you. Send posts them to Claude as one comment.'
      : (can === 'no_session'
        ? 'Claude can’t receive notes from here right now. Copy them and paste them into your chat with Claude.'
        : 'Sending isn’t available in this view. Copy your notes and paste them into your chat with Claude.') + saved;
  };
  fab.addEventListener('click', () => {
    msgEl.textContent = '';
    openDialog(sheet);
    refresh();
  });
  $('sh-close').addEventListener('click', () => closeDialog(sheet));
  sendBtn.addEventListener('click', async () => {
    if (!count() || !comments) return;
    sendBtn.disabled = true; msgEl.textContent = 'Sending…';
    try {
      const anchor = await comments.anchorFor(anchorEl);
      await comments.sendToClaude({anchor, text: fit()});
      lastSent = new Date().toISOString();
      msgEl.textContent = 'Sent. Claude will reply in the comment thread and in your chat.';
      sumEl.textContent = plural(count(), 'note') + ' · last sent ' + when(lastSent);
      if (store.ready) store.db.doc('data/users/' + store.uid + '/sent-latest').set({sentAt: lastSent, count: count(), text: fullText()}).catch(() => {});
    } catch (e) {
      const c = e && e.code;
      const full = 'Not sent: the kit holds as many comment threads as it can. Copy your notes and paste them into your chat.';
      msgEl.textContent = ({
        consent_required: 'Not sent: the kit needs your OK to post a comment as you. Press Send again and allow it, or copy your notes instead.',
        rate_limited: 'Not sent: too many tries at once. Wait a minute, then press Send again.',
        claude_unavailable: 'Not sent: Claude can’t receive it right now. Copy your notes and paste them into your chat.',
        thread_limit: full, reply_limit: full,
        forbidden: 'Not sent: this view can’t send to Claude. Copy your notes instead.',
        unavailable: 'It may not have gone through. If no new comment appears in the kit’s comments, press Send again.',
        upstream_error: 'It may not have gone through. If no new comment appears in the kit’s comments, press Send again.'
      })[c] || 'Not sent just now. Your notes are safe: try again, or copy them.';
      if (['forbidden', 'not_granted', 'capability_disabled', 'capability_removed'].includes(c)) { sendBtn.hidden = true; copyBtn.classList.add('pri'); }
    } finally { sendBtn.disabled = !count(); }
  });
  copyBtn.addEventListener('click', async () => {
    const full = fullText(); if (!full) return;
    try { await navigator.clipboard.writeText(full); msgEl.textContent = 'Copied. Paste it into your chat with Claude.'; }
    catch (e) {
      pre.value = full; pre.focus(); pre.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      msgEl.textContent = ok ? 'Copied. Paste it into your chat with Claude.' : 'Select the text above and copy it.';
    }
  });
}
