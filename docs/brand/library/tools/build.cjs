// AGS illustration library build: validate templates, write colourways, render contact sheets.
// Usage: node tools/build.cjs [--set <name>] [--contact]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src'), OUT = path.join(ROOT, 'out');
const CW = {
  chartreuse: { A: '#D7DC38', B: '#C4BBFE', C: '#9FBBDA', D: '#8F69AF', W: '#FFF3E7', R: '#F14141', K: '#340404' },
  purple:     { A: '#C4BBFE', B: '#D7DC38', C: '#9FBBDA', D: '#8F69AF', W: '#FFF3E7', R: '#F14141', K: '#340404' },
  sky:        { A: '#9FBBDA', B: '#D7DC38', C: '#C4BBFE', D: '#8F69AF', W: '#FFF3E7', R: '#F14141', K: '#340404' },
  mono:       { A: '#FFF3E7', B: '#F1EAE0', C: '#FFF3E7', D: '#F1EAE0', W: '#FFF3E7', R: '#340404', K: '#340404' },
};
const args = process.argv.slice(2);
const only = args.includes('--set') ? args[args.indexOf('--set') + 1] : null;
const contact = args.includes('--contact');
const problems = [];
function validate(set, name, s) {
  const p = m => problems.push(`${set}/${name}: ${m}`);
  if (!/^<svg[^>]*viewBox="0 0 240 240"/.test(s.trim())) p('root must be <svg ... viewBox="0 0 240 240">');
  for (const bad of ['<text', '<image', '<filter', 'Gradient', '<style', 'opacity', '<script', 'href="http', 'transform="matrix']) if (s.includes(bad)) p(`contains ${bad}`);
  const hex = (s.match(/#[0-9A-Fa-f]{3,8}\b/g) || []);
  if (hex.length) p(`literal colours not allowed (${[...new Set(hex)].join(' ')}); use #A# #B# #C# #D# #W# #R# #K#`);
  const toks = new Set((s.match(/#[A-Z]#/g) || []));
  for (const t of toks) if (!'ABCDWRK'.includes(t[1])) p(`unknown token ${t}`);
  for (const w of (s.match(/stroke-width="([\d.]+)"/g) || [])) { const v = parseFloat(w.split('"')[1]); if (v > 8) p(`stroke-width ${v} > 8`); }
  const thick = (s.match(/stroke-width="([\d.]+)"/g) || []).map(w => parseFloat(w.split('"')[1])).filter(v => v > 3 && v <= 8);
  return thick.length;
}
const sets = fs.readdirSync(SRC).filter(d => fs.statSync(path.join(SRC, d)).isDirectory() && (!only || d === only));
const index = {};
for (const set of sets) {
  const files = fs.readdirSync(path.join(SRC, set)).filter(f => f.endsWith('.svg')).sort();
  let meta = {};
  const mp = path.join(SRC, set, '_meta.json');
  if (fs.existsSync(mp)) { try { meta = JSON.parse(fs.readFileSync(mp, 'utf8')); } catch (e) { problems.push(`${set}/_meta.json: invalid JSON (${e.message})`); } }
  fs.mkdirSync(path.join(OUT, set), { recursive: true });
  index[set] = [];
  for (const f of files) {
    const name = f.replace(/\.svg$/, '');
    const s = fs.readFileSync(path.join(SRC, set, f), 'utf8');
    validate(set, name, s);
    if (!meta[name]) problems.push(`${set}/${name}: missing entry in _meta.json`);
    for (const [cw, map] of Object.entries(CW)) {
      let o = s; for (const [k, v] of Object.entries(map)) o = o.split(`#${k}#`).join(v);
      if (!o.includes('xmlns=')) o = o.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
      fs.writeFileSync(path.join(OUT, set, `${name}--${cw}.svg`), o);
    }
    index[set].push({ name, ...(meta[name] || {}) });
  }
}
fs.writeFileSync(path.join(OUT, only ? `index-${only}.json` : 'index.json'), JSON.stringify(index, null, 1));
console.log('sets:', Object.entries(index).map(([k, v]) => `${k} ${v.length}`).join(', '));
console.log(problems.length ? 'PROBLEMS:\n- ' + problems.join('\n- ') : 'no problems');
if (contact) (async () => {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  for (const set of Object.keys(index)) {
    const items = index[set];
    const tiles = { chartreuse: '#FFF3E7', purple: '#FFF3E7', sky: '#FFF3E7', mono: '#F1EAE0' };
    const rows = items.map(it => `<div class="row"><div class="lab"><b>${it.name}</b><br><span>${(it.title || '').replace(/</g, '&lt;')}</span></div>${Object.keys(CW).map(cw => `<div class="cell" style="background:${tiles[cw]}"><img src="${set}/${it.name}--${cw}.svg"><i>${cw}</i></div>`).join('')}<div class="cell small"><img src="${set}/${it.name}--chartreuse.svg" style="width:64px;height:64px"><img src="${set}/${it.name}--purple.svg" style="width:64px;height:64px;background:#D7DC38;border-radius:8px"><img src="${set}/${it.name}--chartreuse.svg" style="width:64px;height:64px;background:#C4BBFE;border-radius:8px"><i>64 px, on tiles</i></div></div>`).join('');
    const html = `<!DOCTYPE html><html><head><style>body{margin:0;padding:20px;background:#F1EAE0;font:13px system-ui;color:#340404}.row{display:flex;gap:10px;align-items:center;margin-bottom:10px}.lab{width:150px}.lab span{color:#7a5a55}.cell{width:200px;height:200px;border-radius:14px;display:grid;place-items:center;position:relative}.cell img{width:180px;height:180px}.cell i{position:absolute;bottom:4px;right:8px;font-size:10px;color:#7a5a55}.small{width:240px;display:flex;gap:8px;align-items:center;justify-content:center}h1{margin:0 0 14px;font-size:18px}</style></head><body><h1>${set}: ${items.length} illustrations × 4 colourways</h1>${rows}</body></html>`;
    const hp = path.join(OUT, `contact-${set}.html`); fs.writeFileSync(hp, html);
    const pg = await b.newPage({ viewport: { width: 1180, height: 800 }, deviceScaleFactor: 1 });
    await pg.goto('file://' + hp); await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(OUT, `contact-${set}.png`), fullPage: true });
    await pg.close();
    console.log('contact sheet:', path.join(OUT, `contact-${set}.png`));
  }
  await b.close();
})();
