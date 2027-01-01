// AGS icon generator: writes src-icons/basic/*.svg and src-icons/houses/*.svg.
// Usage: node src-icons/_tools/icons.cjs
// Format: 24-unit grid, stroke 2, round caps and joins, currentColor, no colour attributes on children.
const fs = require('fs'), path = require('path');
const G = require('./geom.cjs');
const { n, P, pol, crescent, heart, gear, ticks, rot, poly } = G;
const ROOT = path.resolve(__dirname, '..');
const HEAD = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">';

const p = d => `<path d="${d}"/>`;
const c = (cx, cy, r) => `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`;
const e = (cx, cy, rx, ry) => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"/>`;
const r = (x, y, w, h, rx) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(rx)}"/>`;

// ---------- computed pieces ----------
// one block-style closing quote mark, left edge at x0
const qmark = x0 => `M${x0 + 1.5} 5h3.5a1.5 1.5 0 0 1 1.5 1.5V11c0 3.6-1.8 6-5 7v-2.2c1.6-.8 2.6-2 2.75-3.8H${x0 + 1.5}a1.5 1.5 0 0 1-1.5-1.5v-4A1.5 1.5 0 0 1 ${x0 + 1.5} 5z`;
function telescope() {
  const C = [12.5, 9.5], a = -25;
  const tube = rot([[-7, -1.9], [7, -2.5], [7, 2.5], [-7, 1.9]].map(([x, y]) => [C[0] + x, C[1] + y]), C[0], C[1], a);
  const eye = rot([[-7, -1.1], [-9.3, -1.1], [-9.3, 1.1], [-7, 1.1]].map(([x, y]) => [C[0] + x, C[1] + y]), C[0], C[1], a);
  const band = rot([[4.2, -2.4], [4.2, 2.4]].map(([x, y]) => [C[0] + x, C[1] + y]), C[0], C[1], a);
  const mount = rot([[0.6, 2.2]].map(([x, y]) => [C[0] + x, C[1] + y]), C[0], C[1], a)[0];
  return p(poly(tube)) + p(poly(eye, false)) + p(poly(band, false)) +
    p(`M${P(...mount)}L8.5 21M${P(...mount)}L17 21`);
}

function key(bow, end, side, rb = 3) {
  // bow centre, shaft end, teeth on `side` (+1 / -1) of the shaft direction
  const dx = end[0] - bow[0], dy = end[1] - bow[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L];
  const nrm = [-u[1] * side, u[0] * side];
  const s = [bow[0] + u[0] * rb, bow[1] + u[1] * rb];
  const t1 = [bow[0] + u[0] * (L - 3.3), bow[1] + u[1] * (L - 3.3)];
  const tooth = (q, len) => `M${P(...q)}L${P(q[0] + nrm[0] * len, q[1] + nrm[1] * len)}`;
  return c(bow[0], bow[1], rb) + p(`M${P(...s)}L${P(...end)}` + tooth(t1, 2.5) + tooth(end, 2.5));
}

// 12 house cusps; the four angles (ASC, IC, DSC, MC) drawn longer so the wheel reads at 20 px
function wheelTicks() {
  let d = '';
  for (let i = 0; i < 12; i++) {
    const a = -90 + i * 30, r1 = i % 3 === 0 ? 6 : 8;
    d += `M${P(...pol(12, 12, r1, a))}L${P(...pol(12, 12, 10, a))}`;
  }
  return d;
}

// ---------- the 48 basic icons ----------
const basic = {
  'home': p('M3 10 12 3l9 7') + p('M5 8.45V19a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.45') + p('M10 21v-5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5'),
  'search': c(11, 11, 7) + p('m21 21-5.05-5.05'),
  'menu': p('M4 6h16M4 12h16M4 18h16'),
  'close': p('M18 6 6 18M6 6l12 12'),
  'arrow-right': p('M5 12h14M13 6l6 6-6 6'),
  'arrow-left': p('M19 12H5M11 6l-6 6 6 6'),
  'chevron-down': p('m6 9 6 6 6-6'),
  'plus': p('M12 5v14M5 12h14'),
  'check': p('M20 6 9 17l-5-5'),
  'info': c(12, 12, 10) + p('M12 16.5V11M12 7.5h.01'),
  'bookmark': p('M19 21l-7-4.5L5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z'),
  'share': c(18, 5, 3) + c(6, 12, 3) + c(18, 19, 3) + p('M8.59 10.49 15.41 6.51M8.59 13.51l6.82 3.98'),
  'comment': p('M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8l-5 4z'),
  'heart': p(heart(12, 8.75, 4.25, 4.75, 20.5)),
  'mail': r(3, 5, 18, 14, 2) + p('m3 7 9 6 9-6'),
  'calendar': r(3, 4, 18, 17, 2) + p('M3 10h18M8 2v4M16 2v4'),
  'clock': c(12, 12, 10) + p('M12 6.5V12l3.5 2'),
  'user': c(12, 7.5, 4) + p('M5 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1'),
  'users': c(9, 7.5, 4) + p('M2 21v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1') + p('M16 3.6a4 4 0 0 1 0 7.8') + p('M18.5 15.25A5 5 0 0 1 22 20v1'),
  'settings': p(gear(12, 12, 8, 9.6, 7.2, 9, 15)) + c(12, 12, 3),
  'download': p('M12 3v12M7 10l5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4'),
  'link': p('M9 17H7A5 5 0 0 1 7 7h2') + p('M15 7h2a5 5 0 0 1 0 10h-2') + p('M8 12h8'),
  'external-link': p('M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6') + p('M15 3h6v6M10 14 21 3'),
  'play': p('M6.5 4v16l13-8z'),
  'mic': r(9, 2.5, 6, 11.5, 3) + p('M5 10.5a7 7 0 0 0 14 0M12 17.5V21M8.5 21h7'),
  'video': r(2, 6, 13.5, 12, 2) + p('m15.5 10.5 5.5-3.5v10l-5.5-3.5'),
  'camera': p('M3 8.5a2 2 0 0 1 2-2h2.5L9 4h6l1.5 2.5H19a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z') + c(12, 13, 3.5),
  'image': r(3, 3, 18, 18, 2) + c(9, 9, 2) + p('m21 15-5-5L5 21'),
  'book': p('M2 4.5h6a4 4 0 0 1 4 4V21a3 3 0 0 0-3-3H2z') + p('M22 4.5h-6a4 4 0 0 0-4 4V21a3 3 0 0 1 3-3h7z'),
  'pencil': p('M17 3.5a2.47 2.47 0 0 1 3.5 3.5L7.5 20 3 21l1-4.5z') + p('m15 5.5 3.5 3.5'),
  'clipboard': r(8, 2, 8, 4, 1) + p('M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'),
  'flask': p('M9 3h6') + p('M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6.1 21h11.8a1.7 1.7 0 0 0 1.5-2.6L14 9.5V3') + p('M6.66 15h10.68'),
  'lightbulb': p('M9 18h6M10 21h4') + p('M9 15c-.2-1.2-.8-2.2-1.7-3.1A6 6 0 1 1 16.7 11.9c-.9.9-1.5 1.9-1.7 3.1'),
  'tag': p('M3 4.5v6.17a2 2 0 0 0 .59 1.42l8.82 8.82a2 2 0 0 0 2.83 0l5.67-5.67a2 2 0 0 0 0-2.83L12.09 3.59A2 2 0 0 0 10.67 3H4.5A1.5 1.5 0 0 0 3 4.5z') + c(7.5, 7.5, 1.5),
  'bell': p('M6 9a6 6 0 0 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15.5 6 9z') + p('M10.2 20.5a2 2 0 0 0 3.6 0'),
  'eye': p('M2.5 12C4.5 7.8 8 5.5 12 5.5s7.5 2.3 9.5 6.5c-2 4.2-5.5 6.5-9.5 6.5S4.5 16.2 2.5 12z') + c(12, 12, 3),
  'lock': r(4, 10.5, 16, 10.5, 2) + p('M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5V17'),
  'globe': c(12, 12, 10) + e(12, 12, 4, 10) + p('M2 12h20'),
  'filter': p('M3 4h18l-7 8.5V19l-4 2v-8.5z'),
  'grid': r(3, 3, 7, 7, 1.5) + r(14, 3, 7, 7, 1.5) + r(3, 14, 7, 7, 1.5) + r(14, 14, 7, 7, 1.5),
  'list': p('M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01'),
  'quote': p(qmark(4)) + p(qmark(13.5)),
  'brackets': p('M8 3H5v18h3M16 3h3v18h-3'),
  'chart-wheel': c(12, 12, 10) + p(wheelTicks()),
  'telescope': telescope(),
  'moon': p(crescent([11.5, 12.5], 9, [17, 7], 7)),
  'sun': c(12, 12, 4) + p(ticks(12, 12, 6.75, 9.5, 8)),
  'level': p('M4.5 20v-3.5M9.5 20v-7.5M14.5 20V8.5M19.5 20V4.5'),
};

// ---------- the 12 house icons ----------
const houses = {
  'house-01': e(12, 9, 6, 6.75) + p('M12 15.75V19M8 21h8M10 19h4') + p('M9.25 7l2-2M9.5 10.75l4.25-4.25'),
  'house-02': p('M6.5 14.5h11l-1.5 6.5H8z') + p('M12 14.5V9') + p('M12 11.25Q7.25 11.25 6.25 6.75Q11 6.75 12 11.25z') + p('M12 9Q17.25 9 18 3.75Q12.75 3.75 12 9z'),
  'house-03': p('M3 11.5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2V16a2 2 0 0 1-2 2H7.5L3 21.5z') + p('M9 7.5V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v12l-3.5-3.5H17'),
  'house-04': p('M2.5 10.5 12 3l9.5 7.5') + p('M16.5 6.55V4h2.5v4.53') + p('M5 8.55V21M19 8.55V21') + p('M2.5 21h19') + p('M10 21v-4a2 2 0 0 1 4 0v4'),
  'house-05': p('M12 2.5C6.5 2.5 2.5 6.5 2.5 11.75S6.75 21.5 12 21.5c1.25 0 2-.75 2-1.75 0-.55-.25-1-.55-1.35-.3-.4-.55-.8-.55-1.35 0-1.05.85-1.8 1.95-1.8h2.4c2.6 0 4.25-2 4.25-4.75C21.5 6.25 17.25 2.5 12 2.5z') + c(7.5, 10.5, 1.25) + c(10.5, 6.75, 1.25) + c(15.25, 7, 1.25),
  'house-06': p('m3.5 6 1.75 1.75L8.5 4.5') + p('M12 6h8.5') + p('m3.5 12 1.75 1.75L8.5 10.5') + p('M12 12h8.5') + p('m3.5 18 1.75 1.75L8.5 16.5') + p('M12 18h8.5'),
  'house-07': p('M2 8h2.5L7 6h3.5') + p('M2 14h2.5l5 4.5a1.5 1.5 0 0 0 2-2.2') + p('M22 8h-2.5L17 6h-3.5L10 9.5a1.5 1.5 0 0 0 2.1 2.1L15 9.5l4.5 4.5H22') + p('M11.5 16.3l1.3 1.2a1.5 1.5 0 0 0 2.1-2.1l-1.3-1.2M14.6 15l.9.8a1.5 1.5 0 0 0 2.1-2.1'),
  'house-08': key([6.5, 6.5], [19.5, 19.5], 1) + key([17.5, 6.5], [4.5, 19.5], -1),
  'house-09': c(11, 9.5, 5.5) + p('M5.5 9.5h11') + p(`M11 4a8 8 0 0 1 0 11`) + p('M17.36 3.14a9 9 0 0 1-12.72 12.72') + p('M11 18.5V21M7.5 21h7'),
  'house-10': p('M3 20.5 12 8l9 12.5z') + p('M12 8V2.5') + p('M12 3h5.5L16 5l1.5 2H12'),
  'house-11': c(12, 7, 3) + p('M7 20v-.5a5 5 0 0 1 10 0v.5') + c(5, 9.5, 2.25) + p('M2 19.5v-.25A3.5 3.5 0 0 1 4.75 15.8') + c(19, 9.5, 2.25) + p('M22 19.5v-.25a3.5 3.5 0 0 0-2.75-3.45'),
  'house-12': p('M5 21V10a7 7 0 0 1 14 0v11') + p('M3 21h18') + p(crescent([11.25, 12.25], 4, [13.5, 10.25], 3.25)),
};


function write(dir, set) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, body] of Object.entries(set)) {
    if (!body) continue;
    fs.writeFileSync(path.join(dir, name + '.svg'), HEAD + body + '</svg>\n');
  }
}

module.exports = { basic, houses, HEAD };
if (require.main === module) {
  write(path.join(ROOT, 'basic'), basic);
  write(path.join(ROOT, 'houses'), houses);
  console.log('basic', Object.keys(basic).length, 'houses', Object.values(houses).filter(Boolean).length);
}
