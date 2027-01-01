'use strict';
// AGS glyph definitions. Every glyph lives on a 24-unit grid, art inside 2..22.
// Stroke 2 (set once on the root/symbol), round caps and joins. Shared metrics:
//   top line y=3, base line y=21, centre x=12
//   body circles r 4.25-5.5, small circles (orbs, feet) r 2.75-3.25
//   cross bars 7 wide. Dots are drawn by the stroke itself: a 0.01-long segment
//   with round caps is a solid dot of r = stroke/2, so no element ever needs a fill.
const { pt, Path, chain, tangentFromPoint } = require('./geom');

const G = [];
const path = (d) => ({ t: 'path', d: String(d) });
const circle = (cx, cy, r) => ({ t: 'circle', cx, cy, r });
const dot = (cx, cy) => ({ t: 'dot', cx, cy });
function add(id, name, category, grammarRole, unicode, elements) {
  G.push({ id, name, category, grammarRole, unicode, elements });
}

/* ------------------------------------------------------------------ planets */
const V = 'Verb';

add('planet-sun', 'Sun', 'planet', V, 'U+2609', [circle(12, 12, 8.5), dot(12, 12)]);

// Moon: crescent cut from two equal circles, horns pointing left (U+263D).
function crescent(cx, cy, r, d, facing) {
  // facing +1: back to the right (horns left); -1: back to the left (horns right)
  const h = Math.sqrt(r * r - (d * d) / 4);
  const tx = cx - (facing * d) / 2;
  const top = [tx, cy - h];
  const bot = [tx, cy + h];
  const p = new Path().M(...top);
  if (facing > 0) p.A(r, 1, 1, ...bot).A(r, 0, 0, ...top);
  else p.A(r, 1, 0, ...bot).A(r, 0, 1, ...top);
  return p.Z();
}
{
  const r = 9;
  const d = 5.5;
  const c1 = 12 - 3.125; // centres the crescent's bounding box
  add('planet-moon', 'Moon', 'planet', V, 'U+263D', [path(crescent(c1, 12, r, d, 1))]);
}

// Mercury: horns, body, cross.
add('planet-mercury', 'Mercury', 'planet', V, 'U+263F', [
  path(new Path().M(8.5, 3).A(3.5, 0, 0, 15.5, 3)),
  circle(12, 10.75, 4.25),
  path('M12 15V21M8.5 18.5H15.5'),
]);

add('planet-venus', 'Venus', 'planet', V, 'U+2640', [circle(12, 8.5, 5.5), path('M12 14V21M8.5 17.5H15.5')]);

{
  const s = pt(9, 15, 5.5, -45);
  add('planet-mars', 'Mars', 'planet', V, 'U+2642', [
    circle(9, 15, 5.5),
    path(new Path().M(...s).L(20.5, 3.5).M(15, 3.5).H(20.5).V(9)),
  ]);
}

// Jupiter: a "2"-like crescent stroke on a cross.
{
  const c = [8.25, 7.75];
  const r = 4.75;
  const a0 = 195;
  const a1 = 415; // = 55 deg, heading down-left
  const p = new Path().M(...pt(c[0], c[1], r, a0)).arc(c[0], c[1], r, a0, a1);
  const e = pt(c[0], c[1], r, a1);
  const dir = [-Math.sin((a1 * Math.PI) / 180), Math.cos((a1 * Math.PI) / 180)];
  const barY = 15.5;
  const t = (barY - e[1]) / dir[1];
  p.L(e[0] + dir[0] * t, barY).H(20.5);
  add('planet-jupiter', 'Jupiter', 'planet', V, 'U+2643', [path(p), path('M16.5 3V21')]);
}

// Saturn: cross on a stem, shoulder and sickle tail.
{
  const s = 9.5;
  const shR = 4;
  const cy = 14.5;
  const tailR = 7;
  const p = new Path()
    .M(s, 3)
    .V(20.5)
    .M(s - 3.25, 6.25)
    .H(s + 3.25)
    .M(s, cy)
    .arc(s + shR, cy, shR, 180, 360)
    .arc(s + 2 * shR - tailR, cy, tailR, 0, 60);
  add('planet-saturn', 'Saturn', 'planet', V, 'U+2644', [path(p)]);
}

// Uranus: the H form with an orb below (U+2645).
add('planet-uranus', 'Uranus', 'planet', V, 'U+2645', [
  path('M5.5 3V13.5M18.5 3V13.5M5.5 8.25H18.5M12 3V15'),
  circle(12, 18, 3),
]);

add('planet-neptune', 'Neptune', 'planet', V, 'U+2646', [
  path(new Path().M(5, 3).A(7, 0, 0, 19, 3)),
  path('M12 3V21M8.5 15.5H15.5'),
]);

// Pluto: orb above crescent above cross (U+2BD3).
add('planet-pluto', 'Pluto', 'planet', V, 'U+2BD3', [
  circle(12, 6, 3),
  path(new Path().M(...pt(12, 6, 6.5, 195)).arc(12, 6, 6.5, 195, -15)),
  path('M12 12.5V21M8.5 17H15.5'),
]);

/* -------------------------------------------------------------------- signs */
const MOD = 'Modifier';

{
  const r = 4.5;
  const cy = 7.5;
  const p = new Path()
    .M(...pt(7.5, cy, r, 135))
    .arc(7.5, cy, r, 135, 360)
    .arc(16.5, cy, r, 180, 405)
    .M(12, cy)
    .V(21);
  add('sign-aries', 'Aries', 'sign', MOD, 'U+2648', [path(p)]);
}

add('sign-taurus', 'Taurus', 'sign', MOD, 'U+2649', [
  circle(12, 15.25, 5.25),
  path(new Path().M(5.5, 3.5).A(6.5, 0, 0, 18.5, 3.5)),
]);

{
  const sag = 1.5;
  const half = 8;
  const R = (half * half + sag * sag) / (2 * sag);
  const yTop = (x) => 3.5 + sag - R + Math.sqrt(R * R - (x - 12) ** 2);
  const p = new Path()
    .M(4, 3.5)
    .A(R, 0, 0, 20, 3.5)
    .M(4, 20.5)
    .A(R, 0, 1, 20, 20.5)
    .M(8.5, yTop(8.5))
    .V(24 - yTop(8.5))
    .M(15.5, yTop(15.5))
    .V(24 - yTop(15.5));
  add('sign-gemini', 'Gemini', 'sign', MOD, 'U+264A', [path(p)]);
}

// Cancer: two loops with tails cut from two large concentric-feeling arcs.
{
  const R = 11;
  const r = 2.75;
  const cTop = [12, 14.5];
  const a0 = 180 + (Math.acos(8 / R) * 180) / Math.PI; // left end, x = 4
  const a1 = 540 - a0; // right end, x = 20
  const loopA = pt(cTop[0], cTop[1], R - r, a0);
  const top = new Path().M(...pt(cTop[0], cTop[1], R, a0)).arc(cTop[0], cTop[1], R, a0, a1);
  const cBot = [24 - cTop[0], 24 - cTop[1]];
  const bot = new Path().M(...pt(cBot[0], cBot[1], R, a0 - 180)).arc(cBot[0], cBot[1], R, a0 - 180, a1 - 180);
  add('sign-cancer', 'Cancer', 'sign', MOD, 'U+264B', [
    path(top),
    circle(loopA[0], loopA[1], r),
    path(bot),
    circle(24 - loopA[0], 24 - loopA[1], r),
  ]);
}

// Leo: small head circle, rising stroke, arch, falling leg with a flick.
{
  const head = [6.5, 17.25];
  const hr = 3.25;
  const x1 = head[0] + hr; // rising stroke x
  const ar = 3.75;
  const ay = 3.5 + ar; // arch centre y (top at 3.5)
  const x2 = x1 + 2 * ar; // falling leg x
  const cr = 1.75;
  const legEnd = 17;
  const p = new Path()
    .M(x1, head[1])
    .V(ay)
    .arc(x1 + ar, ay, ar, 180, 360)
    .V(legEnd)
    .arc(x2 + cr, legEnd, cr, 180, 0);
  add('sign-leo', 'Leo', 'sign', MOD, 'U+264C', [circle(head[0], head[1], hr), path(p)]);
}

// Shared "m" for Virgo and Scorpio: legs 5 apart, arches r 2.5, baseline 17.5.
const M_R = 2.5;
const M_CY = 3.5 + M_R;
const M_BASE = 17.5;
function mBase(p, x0) {
  const X = [x0, x0 + 2 * M_R, x0 + 4 * M_R];
  p.M(X[0], M_BASE)
    .V(M_CY)
    .arc(X[0] + M_R, M_CY, M_R, 180, 360)
    .V(M_BASE)
    .M(X[1], M_CY)
    .arc(X[1] + M_R, M_CY, M_R, 180, 360);
  return X; // current point: top of the third leg
}
const sinD = (a) => Math.sin((a * Math.PI) / 180);
const cosD = (a) => Math.cos((a * Math.PI) / 180);

// Virgo: m whose last leg bends right under the baseline; a loop leaves the leg,
// swings round and crosses it, so the foot ends in a small X.
{
  const p = new Path();
  const X = mBase(p, 3.75);
  const bendY = 15.75;
  const R3 = 6;
  p.V(bendY).arc(X[2] + R3, bendY, R3, 180, 124);
  const lr = 3.25;
  const lc = [X[2] + lr, 9.75];
  const exitA = 40;
  const e = pt(lc[0], lc[1], lr, exitA);
  const t = 11.2;
  p.M(X[2], lc[1])
    .arc(lc[0], lc[1], lr, 180, 360 + exitA)
    .L(e[0] - sinD(exitA) * t, e[1] + cosD(exitA) * t);
  add('sign-virgo', 'Virgo', 'sign', MOD, 'U+264D', [path(p)]);
}

// Libra: sun-on-the-horizon arch over a line.
{
  const lineY = 14;
  const c = [12, 10.75];
  const r = 5.25;
  const dx = Math.sqrt(r * r - (lineY - c[1]) ** 2);
  const p = new Path()
    .M(3, lineY)
    .H(c[0] - dx)
    .A(r, 1, 1, c[0] + dx, lineY)
    .H(21)
    .M(3, 18.5)
    .H(21);
  add('sign-libra', 'Libra', 'sign', MOD, 'U+264E', [path(p)]);
}

// Scorpio: m whose last leg turns into a raised arrow.
{
  const p = new Path();
  const X = mBase(p, 3.15);
  const tr = 2.75;
  const ty = 16.75;
  p.V(ty).arc(X[2] + tr, ty, tr, 180, 45);
  const e = pt(X[2] + tr, ty, tr, 45);
  const L = 4.25;
  const tip = [e[0] + L * Math.SQRT1_2, e[1] - L * Math.SQRT1_2];
  p.L(...tip).M(tip[0] - 4.25, tip[1]).H(tip[0]).V(tip[1] + 4.25);
  add('sign-scorpio', 'Scorpio', 'sign', MOD, 'U+264F', [path(p)]);
}

add('sign-sagittarius', 'Sagittarius', 'sign', MOD, 'U+2650', [
  path('M4 20L20 4M13.75 4H20V10.25M5.67 12.67L11.33 18.33'),
]);

// Capricorn: hook, valley, apex, then a loop that crosses the descender.
{
  const ox = 0.4;
  const C = (x, y) => [x + ox, y];
  const circles = [
    { c: C(4.75, 5.5), r: 1.75, s: 1 }, // hook
    { c: C(8.75, 13.5), r: 1.25, s: -1 }, // valley
    { c: C(12.5, 5.25), r: 1.5, s: 1 }, // apex
    { c: C(16.75, 15.25), r: 3.25, s: -1 }, // loop
  ];
  const exitA = -140;
  const p = new Path();
  const res = chain(p, circles, 170, exitA);
  const dir = [Math.sin((exitA * Math.PI) / 180), -Math.cos((exitA * Math.PI) / 180)];
  const e = res.endPoint;
  const t = (20.25 - e[1]) / dir[1];
  p.L(e[0] + dir[0] * t, e[1] + dir[1] * t);
  add('sign-capricorn', 'Capricorn', 'sign', MOD, 'U+2651', [path(p)]);
}

add('sign-aquarius', 'Aquarius', 'sign', MOD, 'U+2652', [
  path('M3.5 10.5L7.75 7.5L12 10.5L16.25 7.5L20.5 10.5M3.5 16.5L7.75 13.5L12 16.5L16.25 13.5L20.5 16.5'),
]);

{
  const sag = 4;
  const half = 8.5;
  const R = (half * half + sag * sag) / (2 * sag);
  const p = new Path()
    .M(4.5, 3.5)
    .A(R, 0, 1, 4.5, 20.5)
    .M(19.5, 3.5)
    .A(R, 0, 0, 19.5, 20.5)
    .M(6.25, 12)
    .H(17.75);
  add('sign-pisces', 'Pisces', 'sign', MOD, 'U+2653', [path(p)]);
}

/* ------------------------------------------------------------------ aspects */
const CON = 'Connector';
{
  const s = pt(9.25, 14.75, 5.25, -45);
  add('aspect-conjunction', 'Conjunction', 'aspect', CON, 'U+260C', [
    circle(9.25, 14.75, 5.25),
    path(new Path().M(...s).L(19.5, 4.5)),
  ]);
}
{
  const r = 3.25;
  const a = pt(6.5, 17.5, r, -45);
  const b = pt(17.5, 6.5, r, 135);
  add('aspect-opposition', 'Opposition', 'aspect', CON, 'U+260D', [
    circle(6.5, 17.5, r),
    circle(17.5, 6.5, r),
    path(new Path().M(...a).L(...b)),
  ]);
}
{
  const s = 16;
  const h = (s * Math.sqrt(3)) / 2;
  const top = 12 - h / 2;
  add('aspect-trine', 'Trine', 'aspect', CON, 'U+25B3', [
    path(new Path().M(12, top).L(12 + s / 2, top + h).H(12 - s / 2).Z()),
  ]);
}
add('aspect-square', 'Square', 'aspect', CON, 'U+25A1', [path('M5.25 5.25H18.75V18.75H5.25Z')]);
{
  const r = 8;
  const a = pt(12, 12, r, 60);
  const b = pt(12, 12, r, 120);
  add('aspect-sextile', 'Sextile', 'aspect', CON, 'U+26B9', [
    path(new Path().M(4, 12).H(20).M(...a).L(24 - a[0], 24 - a[1]).M(...b).L(24 - b[0], 24 - b[1])),
  ]);
}
add('aspect-quincunx', 'Quincunx', 'aspect', CON, 'U+26BB', [path('M5 4.5H19M5.75 19.5L12 4.5L18.25 19.5')]);
add('aspect-semisextile', 'Semisextile', 'aspect', CON, 'U+26BA', [path('M5.75 4.5L12 19.5L18.25 4.5M5 19.5H19')]);
add('aspect-semisquare', 'Semisquare', 'aspect', CON, 'U+2220', [path('M19.5 18H4.5L16.5 6')]);
add('aspect-sesquiquadrate', 'Sesquiquadrate', 'aspect', CON, 'U+26BC', [
  path('M6.5 3.25H17.5V14.25H6.5Z'),
  path('M12 9.5V20.75H17.5'),
]);
add('aspect-quintile', 'Quintile', 'aspect', CON, null, [circle(11.5, 11.25, 7.25), path('M14.25 14L20 19.75')]);
{
  // lower-case b and capital Q on a shared baseline
  const yb = 16.4;
  const br = 2.75;
  const q = [16.25, yb - 4.25];
  const qr = 4.25;
  const a = pt(q[0], q[1], 1.9, 45);
  const z = pt(q[0], q[1], qr + 2.15, 45);
  add('aspect-biquintile', 'Biquintile', 'aspect', CON, null, [
    path(new Path().M(3.25, yb - 9).V(yb)),
    circle(3.25 + br, yb - br, br),
    circle(q[0], q[1], qr),
    path(new Path().M(...a).L(...z)),
  ]);
}

/* ------------------------------------------------------------------- angles */
// Monoline capitals, cap height 7.6 (y 8.2..15.8). Round letters share r=1.9,
// so S is two stacked circles and C/D are half-stadiums. A has a flat apex
// (1 unit) so its counter stays open under the 2-unit stroke.
const CAP_T = 8.2;
const CAP_B = 15.8;
const LR = (CAP_B - CAP_T) / 4;
const L_W = { A: 5, S: 2 * LR, C: 2 * LR, D: 2 * LR, M: 7.5, I: 0 };
const letters = {
  A(x) {
    const w = L_W.A;
    const flat = 1;
    const yb = 13.5;
    const leg = (w - flat) / 2;
    const o = ((CAP_B - yb) / (CAP_B - CAP_T)) * leg;
    return new Path()
      .M(x, CAP_B)
      .L(x + leg, CAP_T)
      .H(x + leg + flat)
      .L(x + w, CAP_B)
      .M(x + o, yb)
      .H(x + w - o);
  },
  S(x) {
    const r = LR;
    const cx = x + r;
    const p = new Path().M(...pt(cx, CAP_T + r, r, -35));
    p.arc(cx, CAP_T + r, r, -35, -270).arc(cx, CAP_B - r, r, -90, 145);
    return p;
  },
  C(x) {
    const r = LR;
    const cx = x + r;
    return new Path()
      .M(...pt(cx, CAP_T + r, r, -35))
      .arc(cx, CAP_T + r, r, -35, -180)
      .V(CAP_B - r)
      .arc(cx, CAP_B - r, r, 180, 35);
  },
  D(x) {
    const r = LR;
    return new Path()
      .M(x, CAP_T)
      .H(x + L_W.D - r)
      .A(r, 0, 1, x + L_W.D, CAP_T + r)
      .V(CAP_B - r)
      .A(r, 0, 1, x + L_W.D - r, CAP_B)
      .H(x)
      .Z();
  },
  M(x) {
    const w = L_W.M;
    return new Path().M(x, CAP_B).V(CAP_T).L(x + w / 2, 13.5).L(x + w, CAP_T).V(CAP_B);
  },
  I(x) {
    return new Path().M(x, CAP_T).V(CAP_B);
  },
};
const INK_R = { C: LR + LR * Math.cos((35 * Math.PI) / 180) }; // rightmost ink of C
function word(chars, gaps) {
  const last = chars[chars.length - 1];
  const total = chars.reduce((s, ch) => s + L_W[ch], 0) + gaps.reduce((s, g) => s + g, 0);
  const ink = total - (L_W[last] - (INK_R[last] ?? L_W[last]));
  let x = 12 - ink / 2;
  const els = [];
  chars.forEach((ch, i) => {
    els.push(path(letters[ch](x)));
    x += L_W[ch] + (gaps[i] || 0);
  });
  return els;
}
const FR = 'Frame';
add('angle-asc', 'Ascendant', 'angle', FR, null, word(['A', 'S', 'C'], [2.5, 3]));
add('angle-dsc', 'Descendant', 'angle', FR, null, word(['D', 'S', 'C'], [3, 3]));
add('angle-mc', 'Midheaven', 'angle', FR, null, word(['M', 'C'], [3]));
add('angle-ic', 'Imum Coeli', 'angle', FR, null, word(['I', 'C'], [3]));

/* ------------------------------------------------------------------- points */
{
  const ar = 5.75;
  const legX = [12 - ar, 12 + ar];
  const fr = 2.75;
  const north = new Path().M(legX[0], 14).V(10).A(ar, 0, 1, legX[1], 10).V(14);
  add('point-north-node', 'North Node', 'point', 'Direction', 'U+260A', [
    path(north),
    circle(legX[0], 14 + fr, fr),
    circle(legX[1], 14 + fr, fr),
  ]);
  const south = new Path().M(legX[0], 10).V(14).A(ar, 0, 0, legX[1], 14).V(10);
  add('point-south-node', 'South Node', 'point', 'Direction', 'U+260B', [
    path(south),
    circle(legX[0], 10 - fr, fr),
    circle(legX[1], 10 - fr, fr),
  ]);
}
{
  const sx = 11;
  const cr = 3.25;
  const cy = 21 - cr;
  add('point-chiron', 'Chiron', 'point', 'Point', 'U+26B7', [
    circle(sx, cy, cr),
    path(new Path().M(sx, cy - cr).V(3).M(16, 3).L(sx, 8).L(16, 13)),
  ]);
}
{
  const r = 5.25;
  const d = 3.5;
  const c1 = 13.125;
  const cy = 8.25;
  add('point-lilith', 'Black Moon Lilith', 'point', 'Point', 'U+26B8', [
    path(crescent(c1, cy, r, d, -1)),
    path(new Path().M(c1, cy + r).V(21).M(c1 - 3, 17.75).H(c1 + 3)),
  ]);
}

/* ===================================================================== v2 ===
 * Extension: vertex, AGS harmonic aspects, elements, modes, retrograde.
 * Nothing above this line changes; new glyphs are appended and then grouped
 * by category with a stable sort, so the 41 original glyphs are untouched.
 * ------------------------------------------------------------------------- */

// --- more letters and figures in the ASC/DSC hand (cap 7.6, round parts r 1.9, x-height 5.7)
const XT = CAP_B - 5.7; // x-height line, 10.1
Object.assign(L_W, {
  N: 4.4, T: 4.4, U: 2 * LR, V: 4.6, Q: 4.6, b: 2 * LR, t: 3, n: 2 * LR, x: 2 * LR,
  0: 2 * LR, 1: 1.7, 2: 2 * LR, 3: 2 * LR, 4: 4.2, 5: 3.8, 7: 2 * LR, 9: 2 * LR,
});
function stadium(p, x) {
  const r = LR;
  return p
    .M(x + r, CAP_T)
    .A(r, 0, 1, x + 2 * r, CAP_T + r)
    .V(CAP_B - r)
    .A(r, 0, 1, x, CAP_B - r)
    .V(CAP_T + r)
    .A(r, 0, 1, x + r, CAP_T)
    .Z();
}
Object.assign(letters, {
  N: (x) => new Path().M(x, CAP_B).V(CAP_T).L(x + L_W.N, CAP_B).V(CAP_T),
  T: (x) => new Path().M(x, CAP_T).H(x + L_W.T).M(x + L_W.T / 2, CAP_T).V(CAP_B),
  U: (x) => new Path().M(x, CAP_T).V(CAP_B - LR).A(LR, 0, 0, x + 2 * LR, CAP_B - LR).V(CAP_T),
  V(x) {
    const w = L_W.V;
    const leg = (w - 1) / 2; // flat 1-unit foot, the A's apex turned over
    return new Path().M(x, CAP_T).L(x + leg, CAP_B).H(x + leg + 1).L(x + w, CAP_T);
  },
  Q: (x) => stadium(new Path(), x).M(x + 2, CAP_B - 2.9).L(x + L_W.Q, CAP_B + 0.7), // long tail: never a 0
  b: (x) =>
    new Path()
      .M(x, CAP_T)
      .V(CAP_B)
      .H(x + LR)
      .A(LR, 0, 0, x + 2 * LR, CAP_B - LR)
      .V(XT + LR)
      .A(LR, 0, 0, x + LR, XT)
      .H(x),
  t: (x) => new Path().M(x + 1.1, CAP_T + 0.7).V(CAP_B - LR).A(LR, 0, 0, x + 3, CAP_B).M(x, XT).H(x + 3),
  n: (x) => new Path().M(x, XT).V(CAP_B).M(x, XT + LR).A(LR, 0, 1, x + 2 * LR, XT + LR).V(CAP_B),
  x: (x) => new Path().M(x, XT).L(x + 2 * LR, CAP_B).M(x + 2 * LR, XT).L(x, CAP_B),
  0: (x) => stadium(new Path(), x),
  1: (x) => new Path().M(x, CAP_T + 1.7).L(x + 1.7, CAP_T).V(CAP_B),
  2(x) {
    const c = [x + LR, CAP_T + LR];
    const th = tangentFromPoint([x, CAP_B], c, LR, -1).th; // leave the bowl heading for the foot
    return new Path().M(x, c[1]).arc(c[0], c[1], LR, 180, 360 + th).L(x, CAP_B).H(x + 2 * LR);
  },
  3(x) {
    const cx = x + LR;
    return new Path()
      .M(...pt(cx, CAP_T + LR, LR, 200))
      .arc(cx, CAP_T + LR, LR, 200, 450)
      .arc(cx, CAP_B - LR, LR, 270, 520);
  },
  4: (x) => new Path().M(x + 3.1, CAP_B).V(CAP_T).L(x, CAP_T + 5.3).H(x + L_W[4]),
  5(x) {
    const r = 2.3;
    const cx = x + 1.5;
    const top = CAP_B - 2 * r;
    return new Path().M(x + 3.6, CAP_T).H(x + 0.2).V(top).H(cx).arc(cx, top + r, r, 270, 490);
  },
  7: (x) => new Path().M(x, CAP_T).H(x + 2 * LR).L(x + 1.3, CAP_B),
  9(x) {
    const cy = CAP_T + LR;
    return new Path()
      .M(x, cy)
      .A(LR, 1, 1, x + 2 * LR, cy)
      .A(LR, 1, 1, x, cy)
      .M(x + 2 * LR, cy)
      .V(CAP_B - LR)
      .arc(x + LR, CAP_B - LR, LR, 0, 140);
  },
});

// --- angle: Vertex
add('angle-vertex', 'Vertex', 'angle', FR, null, word(['V', 'x'], [2.6]));

// --- AGS harmonic aspects: capital initial + harmonic number; b/t/n prefix = bi/tri/novem (as in bQ)
const HARMONIC = [
  ['septile', 'Septile', ['S', '7'], [2.9], 51.428],
  ['biseptile', 'Biseptile', ['b', 'S', '7'], [2.9, 2.9], 102.857],
  ['triseptile', 'Triseptile', ['t', 'S', '7'], [2.8, 2.9], 154.286],
  ['novemseptile', 'Novemseptile', ['n', 'S', '7'], [2.9, 2.9], null],
  ['novile', 'Novile', ['N', '9'], [2.9], 40],
  ['binovile', 'Binovile', ['b', 'N', '9'], [2.9, 2.9], 80],
  ['decile', 'Decile', ['D', '1', '0'], [2.9, 2.9], null],
  ['undecile', 'Undecile', ['U', '1', '1'], [2.9, 2.9], 32.727],
  ['tredecile', 'Tredecile', ['T', '1', '3'], [2.6, 2.9], 27.692],
  ['quattuordecile', 'Quattuordecile', ['Q', '1', '4'], [2.6, 2.9], 25.714],
  ['quindecile', 'Quindecile', ['Q', '1', '5'], [2.6, 2.9], null],
  ['vigintile', 'Vigintile', ['V', '2', '0'], [2.6, 2.9], null],
];
const EXTRA = {}; // id -> extra metadata (conventional, angle, aliases)
for (const [key, name, chars, gaps, angle] of HARMONIC) {
  add(`aspect-${key}`, name, 'aspect', CON, null, word(chars, gaps));
  EXTRA[`aspect-${key}`] = { conventional: false, angle, label: chars.join('') };
}

// --- elements: the classic alchemical triangles (same triangle as the trine, s = 16)
{
  const s = 16;
  const h = (s * Math.sqrt(3)) / 2;
  const top = 12 - h / 2;
  const bot = 12 + h / 2;
  const up = () => new Path().M(12, top).L(12 + s / 2, bot).H(12 - s / 2).Z();
  const down = () => new Path().M(12 - s / 2, top).H(12 + s / 2).L(12, bot).Z();
  // the bar sits 0.55 of the height from the apex and overshoots each side by 1.75
  const half = 0.55 * (s / 2) + 1.75;
  const bar = (y) => new Path().M(12 - half, y).H(12 + half);
  const EL = 'Modifier';
  add('element-fire', 'Fire', 'element', EL, 'U+1F702', [path(up())]);
  add('element-earth', 'Earth', 'element', EL, 'U+1F703', [path(down()), path(bar(bot - 0.55 * h))]);
  add('element-air', 'Air', 'element', EL, 'U+1F701', [path(up()), path(bar(top + 0.55 * h))]);
  add('element-water', 'Water', 'element', EL, 'U+1F704', [path(down())]);
}

// --- modes: AGS marks (arrow, square with a fixed centre, wave)
{
  const MO = 'Modifier';
  const a = 5.5 * Math.SQRT1_2; // same 5.5 arm as the Mars arrowhead
  add('mode-cardinal', 'Cardinal', 'mode', MO, null, [
    path(new Path().M(3.5, 12).H(20.5).M(20.5 - a, 12 - a).L(20.5, 12).L(20.5 - a, 12 + a)),
  ]);
  add('mode-fixed', 'Fixed', 'mode', MO, null, [path('M6 6H18V18H6Z'), dot(12, 12)]);
  const wr = 17 / 6; // three half-waves across 3.5..20.5
  const wave = new Path().M(3.5, 12);
  for (let i = 0; i < 3; i++) wave.A(wr, 0, i % 2 ? 0 : 1, 3.5 + (i + 1) * 2 * wr, 12);
  add('mode-mutable', 'Mutable', 'mode', MO, null, [path(wave)]);
  for (const id of ['mode-cardinal', 'mode-fixed', 'mode-mutable']) EXTRA[id] = { conventional: false };
}

// --- marker: retrograde, the R with a crossed leg (U+211E)
{
  const dx = -1.25;
  const X = (x) => x + dx;
  const br = 3.75;
  const p = new Path()
    .M(X(7), 17.5)
    .V(3.5)
    .H(X(11.25))
    .A(br, 0, 1, X(11.25), 3.5 + 2 * br)
    .H(X(7))
    .M(X(10.5), 3.5 + 2 * br)
    .L(X(19), 20.5)
    .M(X(13.5), 20.5)
    .L(X(19.5), 14.5);
  add('marker-retrograde', 'Retrograde', 'marker', 'Condition', 'U+211E', [path(p)]);
}

// --- metadata for the original glyphs: conventional angles and aliases (drawings untouched)
Object.assign(EXTRA, {
  'aspect-conjunction': { angle: 0 },
  'aspect-opposition': { angle: 180 },
  'aspect-trine': { angle: 120 },
  'aspect-square': { angle: 90 },
  'aspect-sextile': { angle: 60 },
  'aspect-quincunx': { angle: 150 },
  'aspect-semisextile': {
    angle: 30,
    aliases: [
      {
        id: 'aspect-duodecile',
        name: 'Duodecile',
        basis: 'No angle in the AGS library; its name means 1/12 of the circle (30°), the library\'s own harmonic naming (undecile 1/11, tredecile 1/13, quattuordecile 1/14) and common usage agree. Inferred alias.',
      },
    ],
  },
  'aspect-semisquare': { angle: 45 },
  'aspect-sesquiquadrate': { angle: 135 },
  'aspect-quintile': {
    angle: 72,
    aliases: [{ id: 'aspect-pentile', name: 'Pentile', basis: 'AGS library pentile_family: pentile = 72°, the quintile angle.' }],
  },
  'aspect-biquintile': {
    angle: 144,
    aliases: [{ id: 'aspect-bipentile', name: 'Bipentile', basis: 'AGS library pentile_family: bipentile = 144°, the biquintile angle.' }],
  },
});
for (const g of G) Object.assign(g, { conventional: true }, EXTRA[g.id] || {});

// group by category, keeping the original order inside each one
const ORDER = ['planet', 'sign', 'element', 'mode', 'aspect', 'angle', 'point', 'marker'];
G.sort((a, b) => ORDER.indexOf(a.category) - ORDER.indexOf(b.category));

module.exports = G;
