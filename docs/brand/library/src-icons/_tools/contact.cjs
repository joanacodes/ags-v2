// Contact sheets for the AGS icon sets, rendered with Playwright. Oxblood on Oat.
// Usage: node src-icons/_tools/contact.cjs            -> _contact/contact-icons.png (48 px, 24 px, 20 px)
//        node src-icons/_tools/contact.cjs --zoom     -> _contact/zoom-<set>.png (120 px on the 24 grid)
//        node src-icons/_tools/contact.cjs --proto    -> _contact/zoom-proto.png (candidate variants)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, '_contact');
const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';
const OAT = '#F1EAE0', OX = '#340404';
const ALLOWED = ['path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon', 'g'];

function check(s) {
  const errs = [];
  if (!s.startsWith(HEAD)) errs.push('root tag differs from the required one');
  if (!/<\/svg>\s*$/.test(s)) errs.push('missing </svg>');
  const body = s.slice(HEAD.length).replace(/<\/svg>\s*$/, '');
  for (const t of body.matchAll(/<(\/?)([a-zA-Z]+)([^>]*)>/g)) {
    if (t[1]) continue;
    if (!ALLOWED.includes(t[2])) errs.push(`element <${t[2]}>`);
    if (/\s(fill|stroke[\w-]*|color|style|opacity|class)=/.test(t[3])) errs.push(`colour/style attribute on <${t[2]}>`);
  }
  if (/#[0-9a-fA-F]{3,8}\b/.test(body)) errs.push('hex colour');
  return errs;
}

function load(set) {
  const dir = path.join(ROOT, set);
  return fs.readdirSync(dir).filter(f => f.endsWith('.svg')).sort().map(f => {
    const s = fs.readFileSync(path.join(dir, f), 'utf8');
    return { set, name: f.replace(/\.svg$/, ''), svg: s, errs: check(s) };
  });
}
const sized = (svg, px) => svg.replace('<svg ', `<svg width="${px}" height="${px}" `);

function sheet(groups) {
  const cells = items => items.map(it => `<div class="cell${it.errs.length ? ' bad' : ''}"><div class="ics">${sized(it.svg, 48)}${sized(it.svg, 24)}${sized(it.svg, 20)}</div><div class="nm">${it.name}</div></div>`).join('');
  return `<!DOCTYPE html><html><head><style>
  body{margin:0;padding:26px 28px;background:${OAT};color:${OX};font:12px system-ui,sans-serif}
  h1{font-size:19px;margin:0 0 4px} p.sub{margin:0 0 18px;color:#6d4c47} h2{font-size:14px;margin:20px 0 10px}
  .grid{display:grid;grid-template-columns:repeat(8,1fr);gap:8px}
  .cell{border:1px solid #e0d5c6;border-radius:10px;padding:12px 6px 8px;display:flex;flex-direction:column;align-items:center;gap:8px}
  .cell.bad{outline:3px solid #F14141}
  .ics{display:flex;align-items:flex-end;gap:12px;height:48px} .nm{font-size:11px;color:#6d4c47}
  </style></head><body><h1>AGS icons</h1><p class="sub">Oxblood on Oat. Each icon at 48 px, 24 px and 20 px. 24-unit grid, 2 px stroke, round caps and joins.</p>
  ${groups.map(g => `<h2>${g.title}</h2><div class="grid">${cells(g.items)}</div>`).join('')}</body></html>`;
}

function zoom(title, items) {
  // 24-grid keylines: 1-unit grid, 2-unit padding square, 10-unit circle
  const grid = `<svg class="kg" viewBox="0 0 24 24" width="120" height="120">${Array.from({ length: 25 }, (_, i) => `<path d="M${i} 0V24M0 ${i}H24" stroke="${i % 12 === 0 ? '#d9b9b0' : '#e6dccf'}" stroke-width="0.06"/>`).join('')}<rect x="2" y="2" width="20" height="20" fill="none" stroke="#c9a59b" stroke-width="0.08"/><circle cx="12" cy="12" r="10" fill="none" stroke="#c9a59b" stroke-width="0.08"/></svg>`;
  return `<!DOCTYPE html><html><head><style>
  body{margin:0;padding:20px;background:${OAT};color:${OX};font:12px system-ui,sans-serif} h1{font-size:16px;margin:0 0 12px}
  .grid{display:grid;grid-template-columns:repeat(8,1fr);gap:10px}
  .cell{display:flex;flex-direction:column;align-items:center;gap:4px} .box{position:relative;width:120px;height:120px;background:#f7f1e8}
  .box svg{position:absolute;left:0;top:0} .sm{display:flex;gap:8px;align-items:center}
  </style></head><body><h1>${title}</h1><div class="grid">${items.map(it => `<div class="cell"><div class="box">${grid}${sized(it.svg, 120)}</div><div class="sm">${sized(it.svg, 24)}${sized(it.svg, 20)}<span>${it.name}</span></div></div>`).join('')}</div></body></html>`;
}

async function shoot(html, file, width = 1240) {
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width, height: 800 }, deviceScaleFactor: 1 });
  await pg.setContent(html); await pg.waitForTimeout(200);
  await pg.screenshot({ path: file, fullPage: true });
  await b.close();
  console.log('wrote', file);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const args = process.argv.slice(2);
  if (args.includes('--proto')) {
    const items = load('_contact/proto');
    await shoot(zoom('Prototype variants', items), path.join(OUT, 'zoom-proto.png'));
    return;
  }
  const basic = load('basic'), houses = load('houses');
  const bad = [...basic, ...houses].filter(it => it.errs.length);
  console.log(`basic ${basic.length}, houses ${houses.length}`);
  console.log(bad.length ? 'FORMAT PROBLEMS:\n' + bad.map(b => `- ${b.set}/${b.name}: ${b.errs.join('; ')}`).join('\n') : 'format: no problems');
  if (args.includes('--zoom')) {
    await shoot(zoom('basic (zoom, 24-unit grid)', basic), path.join(OUT, 'zoom-basic.png'));
    await shoot(zoom('houses (zoom, 24-unit grid)', houses), path.join(OUT, 'zoom-houses.png'));
  } else {
    await shoot(sheet([{ title: `Basic icons (${basic.length})`, items: basic }, { title: `House icons (${houses.length})`, items: houses }]), path.join(OUT, 'contact-icons.png'));
  }
})();
