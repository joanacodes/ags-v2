  // ---------- the signs, in Maison Tarot's designs ----------
  // Each picture is stored once: the 8-bit grey white-on-black PNG exactly as rendered. Every other version is the
  // same compressed pixel data under a new palette (and a transparency table), so the files are exact, never redrawn.
  const initPanel = P => {
    const sgRoot = document.getElementById(P + '-root');
    if (!sgRoot) return;
    const $id = x => document.getElementById(P + x);
    const cfg = JSON.parse(sgRoot.dataset.cfg);
    const on = a => sgRoot.querySelector(`[${a}][aria-pressed="true"]`);
    const cur = { d: on('data-sgd').dataset.sgd, ink: on('data-sgink').dataset.sgink, inkName: on('data-sgink').dataset.name, bg: on('data-sgbg').dataset.sgbg, bgName: on('data-sgbg').dataset.name };
    const tiles = [...sgRoot.querySelectorAll('.sg')];
    const idx = Object.fromEntries(tiles.map(t => [t.dataset.s, +t.dataset.i]));
    const smsg = $id('-msg'), warn = $id('-warn');
    const dlg = $id('-dlg'), dmsg = $id('d-msg');
    const label = d => (cfg.designs.find(x => x[0] === d) || [d, d])[1];
    const own = d => !!(cfg.designs.find(x => x[0] === d) || [])[2];
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const lum = h => { const c = hex(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const sheet = d => `${cfg.base}/s/${d}.png`;
    const flood = $id('-flood');
    const dress = (box, s) => {
      const img = box.querySelector('image'), i = idx[s]; // each design's previews share one sheet: show this picture's square
      img.setAttribute('href', sheet(cur.d)); img.setAttribute('x', -(i % cfg.cols) * 360); img.setAttribute('y', -Math.floor(i / cfg.cols) * 360);
      box.style.background = cur.bg === 'none' ? '' : cur.bg;
      box.classList.toggle('chk', cur.bg === 'none'); box.classList.toggle('dk', cur.bg === 'none' && lum(cur.ink) > 0.5);
    };
    let openSign = null;
    const paint = () => {
      flood.setAttribute('flood-color', cur.ink); // one filter tints every tile and the preview
      tiles.forEach(t => dress(t.querySelector('.sgbox'), t.dataset.s));
      warn.hidden = !(cur.bg !== 'none' && ratio(cur.ink, cur.bg) < 3);
      if (openSign) fillDialog();
    };
    const group = (attr, fn) => {
      const btns = [...sgRoot.querySelectorAll(`[${attr}]`)];
      btns.forEach(b => b.addEventListener('click', () => { btns.forEach(x => x.setAttribute('aria-pressed', String(x === b))); fn(b); paint(); }));
    };
    group('data-sgd', b => { cur.d = b.dataset.sgd; });
    group('data-sgink', b => { cur.ink = b.dataset.sgink; cur.inkName = b.dataset.name; });
    group('data-sgbg', b => { cur.bg = b.dataset.sgbg; cur.bgName = b.dataset.name; });

    // PNG pieces
    const SIG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const CRCT = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRCT[n] = c >>> 0; }
    const crc32 = (u, a = 0, b = u.length) => { let c = 0xFFFFFFFF; for (let i = a; i < b; i++) c = CRCT[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
    const concat = parts => { const o = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; };
    const chunk = (ty, data) => {
      const o = new Uint8Array(12 + data.length), v = new DataView(o.buffer);
      v.setUint32(0, data.length); for (let i = 0; i < 4; i++) o[4 + i] = ty.charCodeAt(i);
      o.set(data, 8); v.setUint32(8 + data.length, crc32(o, 4, 8 + data.length)); return o;
    };
    const parse = buf => {
      const u = new Uint8Array(buf), v = new DataView(buf); let p = 8, ihdr = null; const idat = [];
      while (p + 8 <= u.length) {
        const n = v.getUint32(p), ty = String.fromCharCode(u[p + 4], u[p + 5], u[p + 6], u[p + 7]);
        if (ty === 'IHDR') ihdr = u.slice(p + 8, p + 8 + n); else if (ty === 'IDAT') idat.push(u.subarray(p + 8, p + 8 + n)); else if (ty === 'IEND') break;
        p += 12 + n;
      }
      if (!ihdr || ihdr[8] !== 8 || ihdr[9] !== 0 || ihdr[12] !== 0) throw new Error('format');
      return { ihdr, idat, raw: u };
    };
    const masters = new Map();
    const master = (d, s) => {
      const k = d + '/' + s;
      if (!masters.has(k)) {
        const got = fetch(`${cfg.base}/m/${d}/${s}.png`).then(r => { if (!r.ok) throw new Error('fetch'); return r.arrayBuffer(); });
        masters.set(k, got.then(parse).catch(e => { masters.delete(k); throw e; }));
      }
      return masters.get(k);
    };
    const GOLD = [0xA8, 0x8C, 0x52], NEAR = [0x0A, 0x0A, 0x0A], WHITE = [255, 255, 255], BLACK = [0, 0, 0];
    const ramp = (c0, c1, v) => Math.floor(c0 + (c1 - c0) * v / 255 + 0.5);
    // the mosaic's black ground and grey mortar are stones too: only its light stones become ink (as in Maison Tarot's versions)
    const alphaOf = d => d === 'mosaic' ? v => Math.max(0, Math.min(255, Math.round((v - 90) * 255 / 110))) : v => v;
    const version = (m, d, v) => {
      if (v === 'white-on-black') return m.raw;
      const a = alphaOf(d), plte = new Uint8Array(768);
      let trns = null, c0 = null, c1, useA = true;
      if (v === 'black-on-white') { c0 = WHITE; c1 = BLACK; useA = false; }
      else if (v === 'gold-on-black') { c0 = NEAR; c1 = GOLD; useA = false; }
      else if (v === 'black-transparent') c1 = BLACK;
      else if (v === 'white-transparent') c1 = WHITE;
      else if (v === 'gold-transparent') c1 = GOLD;
      else { c1 = hex(cur.ink); c0 = cur.bg === 'none' ? null : hex(cur.bg); }
      if (!c0) { trns = new Uint8Array(256); for (let i = 0; i < 256; i++) { plte.set(c1, i * 3); trns[i] = a(i); } }
      else for (let i = 0; i < 256; i++) { const k = useA ? a(i) : i; for (let j = 0; j < 3; j++) plte[i * 3 + j] = ramp(c0[j], c1[j], k); }
      const ih = m.ihdr.slice(); ih[9] = 3; // colour type 3: the same one byte a pixel, read through the palette
      const parts = [SIG, chunk('IHDR', ih), chunk('PLTE', plte)];
      if (trns) parts.push(chunk('tRNS', trns));
      m.idat.forEach(x => parts.push(chunk('IDAT', x)));
      parts.push(chunk('IEND', new Uint8Array(0)));
      return concat(parts);
    };
    const vname = v => v === 'custom' ? (cur.bg === 'none' ? slug(cur.inkName) + '-transparent' : slug(cur.inkName) + '-on-' + slug(cur.bgName)) : v;
    const fname = (t, d, v) => `ags-${cfg.word}-${t.dataset.file || slug(t.dataset.name)}-${d}-${vname(v)}.png`;
    // a ZIP without compression (PNG is compressed already): local headers, then the central directory
    const zip = files => {
      const enc = new TextEncoder(), parts = [], central = []; let off = 0;
      const DATE = ((2027 - 1980) << 9) | (1 << 5) | 1;
      for (const f of files) {
        const nm = enc.encode(f.name), c = crc32(f.data), L = new Uint8Array(30 + nm.length), lv = new DataView(L.buffer);
        lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
        lv.setUint16(10, 0, true); lv.setUint16(12, DATE, true); lv.setUint32(14, c, true); lv.setUint32(18, f.data.length, true);
        lv.setUint32(22, f.data.length, true); lv.setUint16(26, nm.length, true); lv.setUint16(28, 0, true); L.set(nm, 30);
        const Cd = new Uint8Array(46 + nm.length), cv = new DataView(Cd.buffer);
        cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
        cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, DATE, true); cv.setUint32(16, c, true);
        cv.setUint32(20, f.data.length, true); cv.setUint32(24, f.data.length, true); cv.setUint16(28, nm.length, true);
        cv.setUint32(42, off, true); Cd.set(nm, 46);
        parts.push(L, f.data); central.push(Cd); off += L.length + f.data.length;
      }
      const size = central.reduce((n, x) => n + x.length, 0), E = new Uint8Array(22), ev = new DataView(E.buffer);
      ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
      ev.setUint32(12, size, true); ev.setUint32(16, off, true);
      return concat([...parts, ...central, E]);
    };
    const give = async (filename, bytes, type, where) => {
      const blob = new Blob([bytes], { type });
      if (saver) return save(filename, blob, where);
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
      if (where) where.textContent = 'Saved ' + filename + '.';
    };

    // the download sheet for one sign
    const fillDialog = () => {
      $id('d-title').textContent = openSign.dataset.name;
      $id('d-sub').textContent = (openSign.dataset.sub ? openSign.dataset.sub + ' · ' : '') + label(cur.d) + ' · 2000 × 2000 px PNG';
      dress(dlg.querySelector('.sgd-prev'), openSign.dataset.s);
      const pri = dlg.querySelector('[data-v="custom"]');
      pri.textContent = cur.bg === 'none' ? cur.inkName + ' ink, transparent' : cur.inkName + ' on ' + cur.bgName.toLowerCase();
      dlg.querySelectorAll('.mt').forEach(b => { b.hidden = !own(cur.d); });
    };
    tiles.forEach(t => t.addEventListener('click', () => {
      openSign = t; dmsg.textContent = ''; fillDialog();
      if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      master(cur.d, t.dataset.s).catch(() => {}); // start fetching while they choose
    }));
    const closeDlg = () => { openSign = null; if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); };
    $id('d-x').addEventListener('click', closeDlg);
    dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });
    dlg.addEventListener('close', () => { openSign = null; });
    dlg.querySelectorAll('[data-v]').forEach(b => b.addEventListener('click', async () => {
      if (!openSign) return;
      const v = b.dataset.v, tile = openSign, s = tile.dataset.s, d = cur.d;
      b.disabled = true; dmsg.textContent = 'Preparing…';
      try { const m = await master(d, s); await give(fname(tile, d, v), version(m, d, v), 'image/png', dmsg); }
      catch (e) { dmsg.textContent = 'That file didn’t load. Try again in a moment.'; }
      finally { b.disabled = false; }
    }));
    const DESIGNS = [...sgRoot.querySelectorAll('[data-sgd]')].map(b => b.dataset.sgd);
    const zbtns = [...sgRoot.querySelectorAll('[data-zv]')];
    zbtns.forEach(btn => btn.addEventListener('click', async () => {
      const v = btn.dataset.zv, every = btn.dataset.zall === '1', list = every ? DESIGNS : [cur.d];
      zbtns.forEach(x => { x.disabled = true; });
      try {
        const files = []; let n = 0; const total = list.length * tiles.length;
        for (const d of list) for (const t of tiles) {
          smsg.textContent = `Preparing ${++n} of ${total}…`;
          files.push({ name: (every ? d + '/' : '') + fname(t, d, v), data: version(await master(d, t.dataset.s), d, v) });
        }
        smsg.textContent = 'Packing the ZIP…';
        await give(every ? `ags-${cfg.words}-every-design-${vname(v)}.zip` : `ags-${cfg.words}-${cur.d}-${vname(v)}.zip`, zip(files), 'application/zip', smsg);
      } catch (e) { smsg.textContent = 'The signs didn’t all load. Try again in a moment.'; }
      finally { zbtns.forEach(x => { x.disabled = false; }); }
    }));
    paint();
  };
  initPanel('sg'); initPanel('my'); initPanel('sy');
  // the extras: files downloaded as they are
  document.querySelectorAll('button.xt, button.lgx').forEach(b => b.addEventListener('click', async () => {
    const m = b.closest('.xwrap').querySelector('.xmsg'); b.disabled = true; m.textContent = 'Preparing…';
    try {
      const r = await fetch(b.dataset.href); if (!r.ok) throw new Error('fetch');
      const blob = await r.blob();
      if (saver) await save(b.dataset.file, blob, m);
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = b.dataset.file; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); m.textContent = 'Saved ' + b.dataset.file + '.'; }
    } catch (e) { m.textContent = 'That file didn’t load. Try again in a moment.'; }
    finally { b.disabled = false; }
  }));
