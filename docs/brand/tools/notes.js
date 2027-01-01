{
  // Notes under every heading: "+ Note" next to a heading opens a box right under it.
  // Saved as you type in the viewer's private space (data/users/<id>/note-<key>), with a copy
  // on this device. "Send to Claude" posts every note as one comment, with a copy fallback.
  const SEC_NAMES = {summary: 'The kit in 30 seconds', board: 'The brand board', notes: 'Reading notes', goal: 'Goal', enemy: 'Enemy',
    voice: 'Voice', copy: 'Copy bank', marks: 'Logo', colours: 'Colours', type: 'Fonts', images: 'Images', library: 'Illustrations',
    icons: 'Icons', layout: 'Layout', templates: 'Templates', profiles: 'Profiles', prompt: 'Brand prompt', files: 'Files',
    appendix: 'Appendix', questions: 'Open questions'};
  const LS = 'ags-kit-notes-v1';
  const $ = id => document.getElementById(id);
  const notes = {}, order = [], orphans = {};
  const store = {db: null, uid: null, ready: false, mode: 'pending'}; // pending | cloud | local | readonly
  const use = (window.claude && typeof window.claude.use === 'function')
    ? n => Promise.resolve().then(() => window.claude.use(n)).catch(() => null) : null;
  if (!use) store.mode = 'local';
  let lsOK = true, lastSent = '';
  const lsRead = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { lsOK = false; return {}; } };
  const lsWrite = () => {
    if (!lsOK) return;
    try {
      const o = {};
      for (const k of order) if (notes[k].t) o[k] = {text: notes[k].text, t: notes[k].t, title: notes[k].title};
      for (const [k, v] of Object.entries(orphans)) if (v.t) o[k] = v;
      localStorage.setItem(LS, JSON.stringify(o));
    } catch (e) { lsOK = false; }
  };
  const two = x => String(x).padStart(2, '0');
  const hhmm = t => { const d = new Date(t); return two(d.getHours()) + ':' + two(d.getMinutes()); };
  const when = iso => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}) + ', ' + hhmm(d); };
  const grow = ta => { ta.style.height = 'auto'; ta.style.height = Math.max(62, ta.scrollHeight + 2) + 'px'; };
  const slug = s => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'part';

  // ---------- one note per heading ----------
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
    notes[key] = {key, sec, secName, heading, title, btn, box, ta, st, text: '', t: 0, syncedT: 0, inflight: false, again: false, timer: 0, retried: false, pending: null};
    order.push(key);
    btn.addEventListener('click', () => {
      const open = box.hidden;
      box.hidden = !open; btn.setAttribute('aria-expanded', String(open));
      if (open) { grow(ta); ta.focus(); }
    });
  };
  document.querySelectorAll('body > section[id]').forEach(sec => {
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

  const has = n => !!n.text.trim();
  const show = n => {
    n.btn.classList.toggle('has', has(n)); n.btn.textContent = has(n) ? 'Note ✓' : '+ Note';
    n.box.classList.toggle('has', has(n));
    if (has(n) && n.box.hidden) { n.box.hidden = false; n.btn.setAttribute('aria-expanded', 'true'); grow(n.ta); }
  };
  const count = () => order.filter(k => has(notes[k])).length + Object.values(orphans).filter(o => (o.text || '').trim()).length;
  const updCount = () => { const c = count(); $('send-count').textContent = String(c); $('send-fab').setAttribute('aria-label', 'Send to Claude, ' + c + ' note' + (c === 1 ? '' : 's')); };
  const status = (k, kind) => {
    const n = notes[k];
    const msg = {
      saving: 'Saving…',
      saved: 'Saved ' + hhmm(n.t),
      local: lsOK ? 'Saved on this device' : 'Not saved: this view can’t keep notes. Copy them before you leave.',
      waiting: 'Saved on this device. Syncing…',
      error: 'Not synced yet, but kept on this device. Type again to retry.',
      readonly: 'This view can’t save to your account. Kept on this device.',
      typing: ''
    }[kind];
    if (msg !== undefined) n.st.textContent = msg;
  };

  // this device's copy first; the account's copy wins when it is newer
  const cached = lsRead();
  for (const [k, c] of Object.entries(cached)) {
    if (!c || typeof c.text !== 'string') continue;
    const n = notes[k];
    if (n) { n.text = c.text; n.t = +c.t || 0; n.ta.value = c.text; show(n); }
    else orphans[k] = {text: c.text, t: +c.t || 0, title: c.title || k};
  }
  updCount();

  const save = async k => {
    const n = notes[k]; clearTimeout(n.timer);
    if (!store.ready) { status(k, store.mode === 'pending' ? 'waiting' : store.mode === 'readonly' ? 'readonly' : 'local'); return; }
    if (n.t <= n.syncedT) { status(k, has(n) ? 'saved' : 'typing'); return; }
    if (n.inflight) { n.again = true; return; }
    n.inflight = true; status(k, 'saving');
    const t = n.t, text = n.text;
    try {
      await store.db.doc('data/users/' + store.uid + '/note-' + k).set({key: k, sec: n.sec, title: n.title, text, t, updatedAt: new Date(t).toISOString()});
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
    const n = notes[k];
    if (!n) { if (!orphans[k] || rt > orphans[k].t) orphans[k] = {text: rtext, t: rt, title: String(data.title || k)}; return; }
    if (rt > n.t) {
      if (document.activeElement === n.ta || n.inflight) { n.pending = {t: rt, text: rtext}; return; }
      n.text = rtext; n.t = rt; n.syncedT = Math.max(n.syncedT, rt); n.ta.value = rtext; show(n); grow(n.ta); lsWrite();
      status(k, rtext.trim() ? 'saved' : 'typing');
    } else n.syncedT = Math.max(n.syncedT, rt);
  };
  const applyPending = k => { const n = notes[k], p = n.pending; n.pending = null; if (p && p.t > n.t) merge(k, p); updCount(); };

  for (const k of order) {
    const n = notes[k];
    n.ta.addEventListener('input', () => {
      n.text = n.ta.value; n.t = Date.now(); n.pending = null; lsWrite(); grow(n.ta); show(n); updCount(); status(k, 'typing');
      clearTimeout(n.timer); n.timer = setTimeout(() => save(k), 700);
    });
    n.ta.addEventListener('blur', () => { if (n.t > n.syncedT) save(k); else if (n.pending) applyPending(k); });
  }
  const flushAll = () => order.forEach(k => { if (notes[k].t > notes[k].syncedT) save(k); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushAll(); });
  window.addEventListener('pagehide', flushAll);

  // the account's copy
  if (use) Promise.all([use('db'), use('user')]).then(async ([db, user]) => {
    let uid = null;
    try { uid = user ? await user.id() : null; } catch (e) { uid = null; }
    if (!db || !uid) { store.mode = 'local'; order.forEach(k => { if (notes[k].st.textContent) status(k, 'local'); }); return; }
    store.db = db; store.uid = uid;
    const slow = setTimeout(() => { if (!store.ready) order.forEach(k => { if (notes[k].st.textContent) status(k, 'waiting'); }); }, 10000);
    try {
      db.collection('data/users/' + uid).onSnapshot(snap => {
        for (const d of snap.docs) {
          if (!d.exists) continue;
          if (d.id.startsWith('note-')) merge(d.id.slice(5), d.data() || {});
          else if (d.id === 'sent-latest') lastSent = String((d.data() || {}).sentAt || lastSent);
        }
        if (!snap.metadata.fromCache && !store.ready) {
          clearTimeout(slow); store.ready = true; store.mode = 'cloud';
          order.forEach(k => { const n = notes[k]; if (n.t > n.syncedT) save(k); else if (has(n)) status(k, 'saved'); });
        }
        updCount();
      }, () => { clearTimeout(slow); store.ready = false; store.mode = 'local'; });
    } catch (e) { clearTimeout(slow); store.mode = 'local'; }
  });

  // ---------- send to Claude ----------
  const fab = $('send-fab'), sheet = $('send-sheet'), pre = $('sh-pre'), sendBtn = $('sh-send'), copyBtn = $('sh-copy');
  const msgEl = $('sh-msg'), sumEl = $('sh-sum'), fine = $('sh-fine');
  const anchorEl = document.querySelector('#summary h1') || document.body;
  let comments = null;
  if (use) use('comments').then(c => { comments = c; });
  const clean = s => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  const bytes = s => new TextEncoder().encode(s).length;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  // blocks in page order: a section line, then its notes
  const blocks = () => {
    const out = []; let cur = '';
    for (const k of order) {
      const n = notes[k]; if (!has(n)) continue;
      const head = n.sec !== cur ? '## ' + n.secName + '\n' : '';
      cur = n.sec;
      out.push(head + (n.heading ? '### ' + n.heading + '\n' : '') + n.text.trim());
    }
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
  const refresh = async () => {
    const c = count(), full = fullText();
    pre.value = full || 'No notes yet. Tap “+ Note” next to any heading: it saves as you type.';
    sumEl.textContent = (c ? plural(c, 'note') : 'Nothing to send yet') + (lastSent ? ' · last sent ' + when(lastSent) : '');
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
    if (typeof sheet.showModal === 'function') { if (!sheet.open) sheet.showModal(); } else sheet.setAttribute('open', '');
    refresh();
  });
  $('sh-close').addEventListener('click', () => { if (typeof sheet.close === 'function') sheet.close(); else sheet.removeAttribute('open'); });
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
