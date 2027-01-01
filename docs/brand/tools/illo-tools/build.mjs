const HERE = decodeURIComponent(new URL('.', import.meta.url).pathname).replace(/\/$/, ''); // docs/brand/tools/illo-tools
// AGS illustration set v2: oat / oxblood / chartreuse doodle cast.
// Writes every spot, the mascot, both patterns and all stickers to ../illos (overwrites).
import fs from 'node:fs';
import nodePath from 'node:path';
import {
  K, FONT, OUT, FEAT, f, P, rng, add, sub, mul, norm, perp, rad, rot, polar,
  roundPolyPts, ellipsePts, capsulePts, outline, wPoly, wEllipse, wStroke, wLine,
  path, g, svgDoc, text, face, limb, hand, foot, shadow, asterisk, burst, dashes, brackets, glyph,
} from './lib2.mjs';

const OUTDIR = HERE + '/../../illos';
fs.mkdirSync(OUTDIR, { recursive: true });

// ------------------------------------------------------------------ cast builders

// Parsley: the bar from "AGS | Astrology Grammar System" as a character (capsule ~1:4).
function parsley(o) {
  const { x, base, h = 164, w = 42, tilt = 0, arms = [], legs = [], mouth = 'smile', seed = 1, s = 1, sw = OUT } = o;
  const bp = (u, v) => add([x, base], rot([(u * w) / 2, -v * h], tilt));
  const L = { legs: '', back: '', body: '', front: '', hands: '' };
  for (const lg of legs) {
    const a = bp(lg.u, 0.07);
    L.legs += limb(lg.via ? [a, lg.via, lg.to] : [a, lg.to], { sw, seed: seed + 3 });
    L.legs += foot(lg.to[0], lg.to[1], K.char, lg.dir, { s, seed: seed + 4, rotDeg: lg.rot });
  }
  for (const ar of arms) {
    const a = bp(ar.side * 0.62, ar.v);
    const d = limb([a, ar.via, ar.to], { sw, seed: seed + 5 });
    if (ar.front) L.front += d; else L.back += d;
    L.hands += hand(ar.to[0], ar.to[1], K.char, { r: 8.6 * s, sw: 5.6 * s, seed: seed + 6 });
  }
  L.body += path(outline(capsulePts(x, base, w, h, tilt), { amp: 1.4 * s, seed, spacing: 7 * s }), K.char, { sw });
  const fc = bp(0, (h - w * 0.66) / h);
  L.body += face(fc[0], fc[1], { s: w / 42, gap: 8.4, mouth, tilt });
  return L;
}

// Red pen, writing point at (0,0), barrel along +x
function redPen({ L = 166, h = 16, sw = OUT, seed = 31, clip = true, s = 1 } = {}) {
  const cone = h * 1.85;
  let out = '';
  out += path(wPoly([[cone - 3, -h], [L, -h], [L, h], [cone - 3, h]], [3, h, h, 3], { amp: 0.8 * s, seed }), K.red, { sw });
  out += path(wLine([L - h * 4.3, -h + 2], [L - h * 4.3, h - 2], { amp: 0.25 }), 'none', { sw: sw * 0.75 });
  if (clip) out += path(wPoly([[L - h * 3.7, -h - 7 * s], [L - h * 1.3, -h - 7 * s], [L - h * 1.3, -h + 3 * s], [L - h * 3.7, -h + 3 * s]], 5 * s, { amp: 0.4, seed: seed + 1 }), K.cream, { sw: sw * 0.8 });
  out += path(wPoly([[1, 0], [cone, -h + 3 * s], [cone, h - 3 * s]], [2, 3, 3], { amp: 0.5 * s, seed: seed + 2 }), K.cream, { sw });
  out += path(`M0,0L${f(h * 0.5)},${f(-h * 0.24)}L${f(h * 0.5)},${f(h * 0.24)}Z`, K.red, { sw: sw * 0.55 });
  return out;
}
// silhouette of the pen for sticker die-cuts
function penSilhouette({ L = 70, h = 9 } = {}) {
  const cone = h * 1.85;
  return `M0,0L${f(cone)},${f(-h)}L${f(L - h)},${f(-h)}Q${f(L)},${f(-h)} ${f(L)},0Q${f(L)},${f(h)} ${f(L - h)},${f(h)}L${f(cone)},${f(h)}Z`;
}

function eggPts(cx, cy, rx, ry, k = 0.1, n = 60) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + rx * Math.cos(a) * (1 + k * Math.sin(a)), cy + ry * Math.sin(a)]);
  }
  return out;
}
function cloudPts(cx, cy, rx, ry, n, b) {
  const out = [], per = 10;
  for (let i = 0; i < n * per; i++) {
    const t = (i % per) / per, a = (i / (n * per)) * Math.PI * 2;
    const r = 1 + (b / Math.max(rx, ry)) * Math.sin(Math.PI * t);
    out.push([cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)]);
  }
  return out;
}
function wave(x1, x2, y, amp, cycles, { seed = 1 } = {}) {
  const pts = [];
  const n = Math.max(8, Math.round(cycles * 10));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push([x1 + (x2 - x1) * t, y + amp * Math.sin(t * cycles * Math.PI * 2)]);
  }
  return wStroke(pts, { amp: 0.3, seed, spacing: 3 });
}
function loops(x1, x2, y, d, n, { seed = 1 } = {}) {
  const rand = rng(seed);
  const per = (x2 - x1) / n, R = per / (2 * Math.PI);
  const pts = [];
  const amps = Array.from({ length: n + 1 }, () => 0.8 + rand() * 0.4);
  for (let i = 0; i <= n * 12; i++) {
    const t = (i / (n * 12)) * n * 2 * Math.PI;
    const dd = d * amps[Math.min(n, Math.floor(t / (2 * Math.PI)))];
    pts.push([x1 + R * t - dd * 0.9 * Math.sin(t), y + dd * Math.cos(t) - dd]);
  }
  return wStroke(pts, { amp: 0.2, seed, spacing: 2.5 });
}
function textBars(rows, sw = 5.5, seed = 70) {
  let out = '';
  let s = seed;
  for (const [y, segs] of rows) for (const [a, b] of segs) out += path(wLine([a, y], [b, y], { amp: 0.5, seed: s++ }), 'none', { sw });
  return out;
}
// flat colour swipe (no outline), used for highlights
function swipe(x1, x2, y, w, color, seed = 1) {
  const rand = rng(seed);
  const sl = w * 0.3;
  const pts = [[x1 + sl, y - w / 2], [x2 + sl, y - w / 2 + (rand() - 0.5)], [x2 - sl, y + w / 2], [x1 - sl, y + w / 2 + (rand() - 0.5)]];
  return path(outline(roundPolyPts(pts, 2), { amp: 0.5, seed, spacing: 4 }), color, { stroke: 'none' });
}

// ------------------------------------------------------------------ spots (240 x 240)

function spotCursor() {
  const p = parsley({
    x: 120, base: 194, h: 164, w: 42, tilt: 0, mouth: 'grin', seed: 21,
    arms: [
      { side: 1, v: 0.53, via: [166, 98], to: [180, 56] },
      { side: -1, v: 0.5, via: [74, 126], to: [100, 146] },
    ],
    legs: [{ u: -0.42, to: [106, 206], dir: -1 }, { u: 0.42, to: [134, 206], dir: 1 }],
  });
  const out = [
    shadow(120, 214, 36),
    p.legs, p.back, p.body, p.front, p.hands,
    dashes([[[195, 47], [203, 40]], [[198, 63], [208, 63]], [[183, 37], [185, 27]]]),
    burst(54, 58, 13, 5.5, K.red, { seed: 23 }),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: Parsley, the bar from AGS | Astrology Grammar System, waving', { sw: OUT });
}

function spotRedPen() {
  const T = [206, 197], th = -118;
  const dir = [Math.cos(rad(th)), Math.sin(rad(th))];
  const at = (d) => add(T, mul(dir, d));
  const p = parsley({
    x: 78, base: 192, h: 156, w: 40, tilt: -4, mouth: 'smile', seed: 24,
    arms: [
      { side: 1, v: 0.64, via: [124, 88], to: at(114) },
      { side: 1, v: 0.43, via: [128, 128], to: at(84) },
    ],
    legs: [{ u: -0.42, to: [66, 203], dir: -1 }, { u: 0.42, to: [92, 203], dir: 1 }],
  });
  const out = [
    shadow(79, 211, 32),
    textBars([[211, [[134, 178]]]], 7, 71),
    path(wLine([124, 221], [203, 198], { amp: 0.7, seed: 72 }), 'none', { stroke: K.red, sw: 5.5 }),
    p.legs, p.back, p.body, p.front,
    g(`translate(${P(T)}) rotate(${th})`, redPen({ L: 166, h: 16 })),
    p.hands,
    dashes([[[215, 190], [223, 183]], [[217, 202], [228, 201]]]),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: Parsley holding the big red pen that corrects lazy astrology', { sw: OUT });
}

function spotVerb() {
  const cx = 112, cy = 110, tilt = -8;
  const out = [
    shadow(116, 208, 42),
    path(outline(cloudPts(36, 196, 15, 9, 5, 3.6), { amp: 0.4, seed: 42, spacing: 3 }), K.cream, { sw: 5.5 }),
    limb([[98, 150], [84, 170], [64, 178]], { seed: 44 }), foot(64, 178, K.char, -1, { seed: 45 }),
    limb([[72, 108], [52, 120], [40, 138]], { seed: 46 }),
    limb([[128, 152], [150, 164], [158, 186]], { seed: 47 }), foot(158, 188, K.char, 1, { seed: 48 }),
    limb([[152, 100], [176, 94], [192, 74]], { seed: 49 }),
    path(wEllipse(cx, cy, 52, 50, { rot: tilt, seed: 41, amp: 1.8 }), K.char),
    face(127, 92, { gap: 10, mouth: 'grin', tilt }),
    glyph('mars', 106, 130, { s: 1.2, sw: 5.2 }),
    hand(40, 138, K.char, { seed: 50 }), hand(192, 74, K.char, { seed: 51 }),
    dashes([[[12, 82], [32, 82]], [[4, 100], [26, 100]], [[12, 118], [28, 118]]]),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: the Verb, a chartreuse planet with a Mars glyph on its belly, running', { sw: OUT });
}

function spotModifier() {
  const cx = 118, cy = 118;
  const lens = (x) => path(wPoly([[x - 13, 95], [x + 13, 95], [x + 12, 112], [x - 12, 112]], 7, { amp: 0.6, seed: x }), K.ink, { sw: 5 });
  const out = [
    shadow(119, 200, 38),
    limb([[104, 166], [100, 188]], { seed: 52 }), foot(100, 190, K.purple, -1, { seed: 53 }),
    limb([[132, 166], [138, 188]], { seed: 54 }), foot(138, 190, K.purple, 1, { seed: 55 }),
    limb([[78, 128], [50, 140], [72, 158]], { seed: 56 }),
    path(outline(eggPts(cx, cy, 50, 56, 0.1), { amp: 1.8, seed: 51, spacing: 7 }), K.purple),
    g('rotate(-13 110 70)',
      limb([[112, 58], [116, 47]], { sw: 6.5, seed: 61 }) +
      path(wEllipse(110, 70, 37, 14, { seed: 62, amp: 0.7 }), K.deep) +
      path('M83,75Q110,86 137,75', 'none', { sw: 4.5 })),
    g('rotate(-4 118 104)',
      lens(102) + lens(134) +
      path('M114.5,100Q118,97.5 121.5,100', 'none', { sw: 5 }) +
      path('M89,100L73,97M147,100L163,97', 'none', { sw: 5 }) +
      path('M95,107L100,99M127,107L132,99', 'none', { sw: 3.2, stroke: K.cream })),
    face(118, 115, { mouth: 'smirk', eyes: false }),
    glyph('aries', 118, 148, { s: 1.05, sw: 5 }),
    limb([[164, 132], [192, 116], [158, 102]], { seed: 57 }),
    hand(72, 158, K.purple, { seed: 58 }), hand(158, 102, K.purple, { seed: 59 }),
    asterisk(192, 60, 10, K.ink, { sw: 5, seed: 60 }),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: the Modifier, a purple sign in a deep-purple beret and sunglasses; it changes how, not who', { sw: OUT });
}

function spotContext() {
  const out = [
    shadow(120, 208, 42),
    limb([[100, 176], [96, 196]], { seed: 61 }), foot(96, 198, K.sky, -1, { seed: 62 }),
    limb([[140, 176], [144, 196]], { seed: 63 }), foot(144, 198, K.sky, 1, { seed: 64 }),
    limb([[76, 136], [54, 128], [40, 108]], { seed: 65 }),
    limb([[164, 136], [186, 128], [200, 108]], { seed: 66 }),
    path(wPoly([[141, 60], [159, 60], [159, 100], [141, 100]], 3, { amp: 0.6, seed: 67 }), K.sky),
    path(wStroke([[150, 50], [144, 41], [152, 32], [146, 22]], { amp: 0.4, seed: 68 }), 'none', { sw: 5 }),
    path(wPoly([[70, 108], [120, 56], [170, 108], [170, 182], [70, 182]], [9, 11, 9, 10, 10], { amp: 1.6, seed: 69 }), K.sky),
    face(120, 124, { s: 1.1, gap: 11.5, mouth: 'grin' }),
    path(wPoly([[109, 182], [109, 160], [131, 160], [131, 182]], [0, 10, 10, 0], { amp: 0.5, seed: 70 }), K.cream, { sw: 6 }),
    hand(40, 108, K.sky, { seed: 71 }), hand(200, 108, K.sky, { seed: 72 }),
    dashes([[[28, 96], [21, 89]], [[212, 96], [219, 89]], [[34, 86], [32, 77]], [[206, 86], [208, 77]]]),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: the Context, a sky-blue house character; houses are contexts', { sw: OUT });
}

function spotConnector() {
  const planet = (cx, cy, r, gname, look, seed) => {
    let s = '';
    s += path(wEllipse(cx, cy, r, r * 0.97, { seed, amp: 1.2 }), K.char);
    s += face(cx + look, cy - 12, { s: 0.8, gap: 9, mouth: 'smile' });
    s += glyph(gname, cx - look * 0.3, cy + 12, { s: 0.74, sw: 4.6 });
    return s;
  };
  const noodleArm = (a, b, seed) => {
    const pts = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const base = add(a, mul(sub(b, a), t));
      const nn = perp(norm(sub(b, a)));
      pts.push(add(base, mul(nn, 4.5 * Math.sin(t * Math.PI * 3) * Math.sin(t * Math.PI))));
    }
    return path(wStroke(pts, { amp: 0.3, seed, spacing: 3 }), 'none', { sw: OUT });
  };
  const out = [
    shadow(120, 208, 100, 4.6),
    // planets' legs and outer arms
    limb([[36, 176], [32, 196]], { seed: 81 }), foot(32, 198, K.char, -1, { seed: 82 }),
    limb([[50, 176], [55, 196]], { seed: 83 }), foot(55, 198, K.char, 1, { seed: 84 }),
    limb([[190, 176], [186, 196]], { seed: 85 }), foot(186, 198, K.char, -1, { seed: 86 }),
    limb([[204, 176], [208, 196]], { seed: 87 }), foot(208, 198, K.char, 1, { seed: 88 }),
    limb([[24, 150], [12, 160], [12, 174]], { seed: 89 }),
    limb([[216, 150], [228, 160], [228, 174]], { seed: 90 }),
    limb([[58, 140], [70, 124], [80, 112]], { seed: 91 }),
    limb([[182, 140], [170, 124], [160, 112]], { seed: 92 }),
    // the noodle: legs, body, arms
    limb([[114, 178], [108, 198]], { seed: 93 }), limb([[126, 178], [132, 198]], { seed: 94 }),
    foot(108, 200, K.cream, -1, { seed: 95 }), foot(132, 200, K.cream, 1, { seed: 96 }),
    noodleArm([112, 126], [88, 112], 97), noodleArm([128, 126], [152, 112], 98),
    path(wStroke([[120, 176], [115, 156], [124, 132], [116, 110], [120, 94]], { amp: 0.6, seed: 99, spacing: 4 }), 'none', { sw: 31 }),
    face(119.5, 93, { s: 0.8, gap: 7, mouth: 'smile', color: K.cream }),
    glyph('trine', 121, 147, { s: 0.72, sw: 4, color: K.cream }),
    planet(42, 152, 28, 'venus', 4, 100),
    planet(198, 152, 28, 'mars', -4, 101),
    hand(12, 174, K.char, { seed: 102 }), hand(228, 174, K.char, { seed: 103 }),
    hand(80, 112, K.char, { seed: 104 }), hand(160, 112, K.char, { seed: 105 }),
    hand(89, 111, K.cream, { seed: 106 }), hand(151, 111, K.cream, { seed: 107 }),
    asterisk(120, 56, 9, K.red, { sw: 5, seed: 108 }),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: the Connector, a stretchy ink noodle linking Venus and Mars', { sw: OUT });
}

function spotDictionary() {
  const q = (a, c, b, n = 8) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  });
  const bookPts = (S, TL, BL, SB, ct, cb) => {
    const TR = [240 - TL[0], TL[1]], BR = [240 - BL[0], BL[1]];
    return [
      ...q(S, ct, TL), ...q(BL, cb, SB).slice(0, -1), ...q(SB, [240 - cb[0], cb[1]], BR), ...q(TR, [240 - ct[0], ct[1]], S).slice(0, -1),
    ];
  };
  const coverPts = bookPts([120, 72], [22, 60], [22, 186], [120, 198], [72, 46], [72, 178]);
  const pageL = [...[[120, 78], ...q([120, 78], [74, 54], [30, 66]).slice(1)], ...q([30, 178], [74, 170], [120, 190]).slice(0, -1)];
  const pageR = pageL.map(([x, y]) => [240 - x, y]);
  const out = [
    shadow(120, 216, 50),
    limb([[110, 190], [104, 205]], { seed: 111 }), foot(104, 207, K.purple, -1, { seed: 112 }),
    limb([[130, 190], [136, 205]], { seed: 113 }), foot(136, 207, K.purple, 1, { seed: 114 }),
    limb([[30, 122], [12, 104], [16, 80]], { seed: 115 }),
    limb([[210, 122], [228, 104], [224, 80]], { seed: 116 }),
    path(outline(coverPts, { amp: 1.4, seed: 117, spacing: 7 }), K.purple),
    path(outline([[115, 86], [126, 86], [129, 50], [123.5, 57], [118, 50]], { amp: 0.3, seed: 125, spacing: 3 }), K.deep, { sw: 5.5 }),
    path(outline(pageL, { amp: 1, seed: 118, spacing: 7 }), K.cream, { sw: 6.5 }),
    path(outline(pageR, { amp: 1, seed: 119, spacing: 7 }), K.cream, { sw: 6.5 }),
    swipe(141, 178, 148, 13, K.char, 120),
    swipe(46, 82, 148, 13, K.purple, 126),
    textBars([[132, [[44, 98]]], [148, [[44, 86]]], [164, [[44, 92]]], [132, [[142, 196]]], [148, [[144, 176], [182, 194]]], [164, [[142, 190]]]], 5.2, 121),
    path(wLine([140, 167], [194, 161], { amp: 0.6, seed: 122 }), 'none', { stroke: K.red, sw: 4.5 }),
    face(120, 95, { s: 1.12, gap: 14.5, mouth: 'grin', ms: 1.45 }),
    hand(16, 80, K.purple, { seed: 123 }), hand(224, 80, K.purple, { seed: 124 }),
    dashes([[[8, 66], [3, 58]], [[232, 66], [237, 58]]]),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: the grammar book, an open book character with a purple cover', { sw: OUT });
}

function spotStamp() {
  const ic = [204, 198];
  const out = [
    shadow(114, 212, 46),
    path(wEllipse(ic[0], ic[1], 17, 12, { seed: 131, amp: 0.4 }), 'none', { sw: 4.5, attrs: 'stroke-dasharray="30 5 18 6 40 4"' }),
    path(`M${ic[0] - 8},${ic[1] + 1}L${ic[0] - 2},${ic[1] + 6}L${ic[0] + 9},${ic[1] - 5}`, 'none', { sw: 4.5 }),
    limb([[100, 176], [96, 198]], { seed: 132 }), foot(96, 200, K.cream, -1, { seed: 133 }),
    limb([[128, 176], [132, 198]], { seed: 134 }), foot(132, 200, K.cream, 1, { seed: 135 }),
    limb([[66, 140], [44, 130], [34, 108]], { seed: 136 }),
    limb([[162, 142], [184, 150], [194, 172]], { seed: 137 }),
    path(wPoly([[104, 118], [128, 118], [124, 86], [108, 86]], 3, { amp: 0.5, seed: 138 }), K.red),
    path(wEllipse(116, 66, 24, 22, { seed: 139, amp: 1 }), K.red),
    path(wPoly([[66, 164], [166, 164], [166, 177], [66, 177]], 4, { amp: 0.5, seed: 140 }), K.ink),
    path(wPoly([[58, 114], [174, 114], [174, 168], [58, 168]], 13, { amp: 1.3, seed: 141 }), K.cream),
    face(116, 134, { s: 1.08, gap: 12, mouth: 'grin' }),
    hand(34, 108, K.cream, { seed: 142 }), hand(194, 172, K.cream, { seed: 143 }),
    dashes([[[88, 50], [81, 43]], [[144, 50], [151, 43]], [[116, 34], [116, 25]]]),
  ];
  return svgDoc(240, 240, out.join('\n'), 'AGS spot: a rubber-stamp character with a red handle, proud of its mark', { sw: OUT });
}

// ------------------------------------------------------------------ mascot (400 x 400)

function mascotParsley() {
  const S = 400 / 240, sw = OUT * S;
  const p = parsley({
    x: 186, base: 240, h: 210, w: 54, tilt: 0, mouth: 'grin', seed: 151, s: S, sw,
    arms: [
      { side: 1, v: 0.56, via: [246, 104], to: [262, 56] },
      { side: -1, v: 0.42, via: [128, 186], to: [151, 230] },
    ],
    // sitting: one leg kicked out over the free end of the bracket, one dangling
    legs: [
      { u: -0.36, via: [150, 258], to: [118, 282], dir: -1, rot: -30 },
      { u: 0.36, via: [201, 266], to: [198, 300], dir: 1, rot: 14 },
    ],
  });
  const bracket = [[140, 236], [262, 236], [262, 368], [140, 368], [140, 336], [228, 336], [228, 268], [140, 268]];
  const out = [
    shadow(206, 386, 82, 7),
    // deep-purple drop shadow, then the closing bracket "]" Parsley sits on
    path(wPoly(bracket.map(([a, b]) => [a + 15, b + 13]), 13, { amp: 2, seed: 155, spacing: 9 }), K.deep, { stroke: 'none' }),
    path(wPoly(bracket, 13, { amp: 2, seed: 152, spacing: 9 }), K.purple, { sw }),
    p.legs, p.back, p.body, p.front, p.hands,
    dashes([[[277, 45], [288, 34]], [[281, 68], [296, 68]], [[261, 35], [263, 20]]], { sw: 8 }),
    dashes([[[98, 266], [89, 259]], [[94, 287], [83, 289]]], { sw: 7 }),
    burst(84, 104, 22, 9.5, K.red, { sw: 7.5, seed: 153 }),
    asterisk(320, 182, 15, K.deep, { sw: 8, seed: 154 }),
  ];
  return svgDoc(400, 400, out.join('\n'), 'AGS mascot: Parsley, the bar from AGS | Astrology Grammar System, sitting on a closing bracket', { sw });
}

// ------------------------------------------------------------------ patterns (480 x 480)

function patternDoc(id, title, T, inner, sw) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480">
<title>${title}</title>
<defs>
<pattern id="${id}" width="${T}" height="${T}" patternUnits="userSpaceOnUse">
<rect width="${T}" height="${T}" fill="${K.oat}"/>
<g fill="none" stroke="${K.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
${inner}
</g>
</pattern>
</defs>
<rect width="480" height="480" fill="url(#${id})"/>
</svg>
`;
}
function wrapped(T, x, y, reach, draw) {
  let s = '';
  for (const dx of [-T, 0, T]) for (const dy of [-T, 0, T]) {
    const X = x + dx, Y = y + dy;
    if (X < -reach || X > T + reach || Y < -reach || Y > T + reach) continue;
    s += draw(X, Y);
  }
  return s;
}

function patternProofmarks() {
  const T = 240, sw = 5;
  const d = {
    brackets: () => brackets(0, 0, 26, 13, { sw }),
    bracketL: () => path('M5,-14L-3,-14L-3,14L5,14'),
    bracketR: () => path('M-5,-14L3,-14L3,14L-5,14'),
    asterisk: (s) => asterisk(0, 0, 10, K.ink, { sw, seed: s }),
    burst: (s) => burst(0, 0, 11, 5, K.ink, { sw: 3, seed: s }),
    wave: (s) => path(wave(-20, 20, 0, 4.5, 2, { seed: s })),
    loops: (s) => path(loops(-18, 18, 5, 5, 4, { seed: s }), 'none', { sw: 4.5 }),
    venus: () => glyph('venus', 0, -3, { s: 0.85, sw: 4.6 }),
    mars: () => glyph('mars', 0, 0, { s: 0.85, sw: 4.6 }),
    sun: () => glyph('sun', 0, 0, { s: 0.85, sw: 4.6 }),
    trine: () => glyph('trine', 0, 0, { s: 0.95, sw: 4.6 }),
    square: () => glyph('square', 0, 0, { s: 0.9, sw: 4.6 }),
    saturn: () => glyph('saturn', 0, 0, { s: 0.85, sw: 4.6 }),
    aries: () => glyph('aries', 0, 0, { s: 0.9, sw: 4.6 }),
  };
  const marks = [
    ['brackets', 28, 26, -8, 1], ['venus', 92, 20, 10, 1], ['wave', 154, 28, -14, 1], ['asterisk', 214, 22, 0, 0.8],
    ['loops', 52, 76, 6, 1], ['burst', 118, 70, 0, 1], ['trine', 176, 80, -8, 1], ['bracketR', 230, 92, 6, 1.1],
    ['mars', 18, 128, 0, 1], ['square', 84, 124, 12, 0.9], ['wave', 138, 132, 18, 0.9], ['aries', 202, 140, -6, 1],
    ['asterisk', 54, 176, 0, 1.1], ['saturn', 116, 184, -6, 1], ['brackets', 176, 196, 8, 0.9], ['sun', 232, 196, 0, 1],
    ['bracketL', 14, 222, -8, 1], ['wave', 70, 228, -6, 0.8], ['burst', 136, 232, 0, 0.8], ['loops', 204, 236, 4, 0.8],
  ];
  let inner = '';
  marks.forEach(([t, x, y, a, k], i) => {
    inner += wrapped(T, x, y, 30, (X, Y) => g(`translate(${f(X)},${f(Y)}) rotate(${a})${k !== 1 ? ` scale(${k})` : ''}`, d[t](i + 300)));
  });
  return patternDoc('ags-proofmarks', 'AGS pattern: proofmarks and glyph doodles in ink on oat', T, inner, sw);
}

function patternHighlighters() {
  const T = 240, sw = 5;
  const blobs = [
    [K.char, 46, 44, 34, 24, -12], [K.purple, 172, 40, 30, 22, 20], [K.sky, 116, 112, 36, 24, 8],
    [K.purple, 214, 140, 26, 20, -24], [K.purple, 40, 168, 28, 22, 14], [K.sky, 170, 214, 32, 22, -10],
    [K.char, 98, 224, 22, 16, 30],
  ];
  const squig = [
    ['wave', 74, 66, -10], ['loops', 196, 76, 8], ['wave', 140, 142, 14], ['loops', 26, 116, -6],
    ['wave', 210, 186, -16], ['loops', 76, 192, 10], ['wave', 132, 26, 4],
  ];
  let inner = '';
  blobs.forEach(([c, x, y, rx, ry, a], i) => {
    inner += wrapped(T, x, y, 50, (X, Y) => path(outline(ellipsePts(X, Y, rx, ry, a), { amp: 3.2, seed: 400 + i, spacing: 6 }), c, { stroke: 'none' }));
  });
  squig.forEach(([t, x, y, a], i) => {
    inner += wrapped(T, x, y, 30, (X, Y) => g(`translate(${f(X)},${f(Y)}) rotate(${a})`, t === 'wave' ? path(wave(-22, 22, 0, 4.5, 2, { seed: 420 + i })) : path(loops(-20, 20, 5, 5.5, 4, { seed: 420 + i }))));
  });
  return patternDoc('ags-highlighters', 'AGS pattern: chartreuse, lavender and sky blobs with ink squiggles on oat', T, inner, sw);
}

// ------------------------------------------------------------------ stickers (200 x 200), die-cut

const SO = 6.5; // sticker outline
const DIE = 34; // white die-cut: ~14 units beyond the ink outline
const die = (d, tf) => path(d, K.white, { stroke: K.white, sw: DIE, tf });
function starPts(cx, cy, ro, ri, n, { jit = 0, seed = 1, rotDeg = 0 } = {}) {
  const rand = rng(seed);
  return Array.from({ length: 2 * n }, (_, i) => polar([cx, cy], (i % 2 ? ri : ro) * (1 + (rand() * 2 - 1) * jit), rotDeg - 90 + (i * 180) / n));
}
function bumpsPts(cx, cy, R, n, b) {
  const out = [];
  const per = 10;
  for (let i = 0; i < n * per; i++) {
    const t = (i % per) / per;
    out.push(polar([cx, cy], R + b * Math.sin(Math.PI * t), -90 + (i * 360) / (n * per)));
  }
  return out;
}
const sdoc = (body, title) => svgDoc(200, 200, body, title, { sw: SO });

function stickerParsed() {
  const shape = outline(roundPolyPts(starPts(100, 100, 79, 69, 14, { seed: 501, rotDeg: 4 }), 3.5), { amp: 0.7, seed: 502, spacing: 4 });
  const body = [
    die(shape), path(shape, K.char),
    path(wLine([71, 76], [90, 95], { amp: 0.4, seed: 503 }) + wLine([90, 95], [128, 56], { amp: 0.5, seed: 504 }), 'none', { sw: 11 }),
    text(100, 137, 'Parsed', 28),
  ];
  return sdoc(body.join('\n'), 'AGS sticker: Parsed');
}

function stickerPractised() {
  const circ = wEllipse(100, 100, 78, 78, { seed: 511, amp: 1.2 });
  const body = [
    die(circ), path(circ, K.sky),
    path(outline([[66, 124], ...Array.from({ length: 13 }, (_, i) => polar([100, 124], 34, 180 + i * 15)).slice(1, -1), [134, 124]], { amp: 0.6, seed: 512, spacing: 5 }), K.char, { sw: 5.5 }),
    path(wEllipse(100, 72, 18, 18, { seed: 513, amp: 0.5 }), K.cream, { sw: 5.5 }),
    face(100, 69, { s: 0.7, gap: 9, mouth: 'smile' }),
    text(100, 151, 'Practised', 22),
  ];
  return sdoc(body.join('\n'), 'AGS sticker: Practised (on a real person)');
}

function stickerLevelA1() {
  const ros = outline(bumpsPts(100, 100, 68, 12, 9), { amp: 0.5, seed: 521, spacing: 3 });
  const body = [die(ros), path(ros, K.purple), path(wEllipse(100, 100, 55, 55, { seed: 522, amp: 0.6 }), 'none', { sw: 4, stroke: K.deep, attrs: 'stroke-dasharray="0.1 9.5"' }), text(100, 82, 'Level', 17), text(100, 132, 'A1', 56)];
  return sdoc(body.join('\n'), 'AGS sticker: Level A1');
}

function stickerRedPen() {
  const tagPts = roundPolyPts([[34, 54], [166, 54], [166, 151], [34, 151]], 16).map((p) => rot(p, -6, [100, 100]));
  const tag = outline(tagPts, { amp: 1, seed: 531, spacing: 6 });
  const penTf = 'translate(141,137) rotate(-64)';
  let underline = 'M47,140';
  for (let x = 47; x < 133; x += 9) underline += `Q${x + 4.5},${((x - 47) / 9) % 2 ? 144 : 136} ${x + 9},140`;
  const body = [
    die(tag), die(penSilhouette({ L: 74, h: 9.5 }), penTf),
    path(tag, K.cream),
    g('rotate(-6 100 100)', text(48, 95, 'Red', 34, { anchor: 'start' }) + text(48, 129, 'pen', 34, { anchor: 'start' }) + path(underline, 'none', { stroke: K.red, sw: 4.5 })),
    g(penTf, redPen({ L: 74, h: 9.5, sw: SO, clip: false, s: 0.6 })),
  ];
  return sdoc(body.join('\n'), 'AGS sticker: Red pen');
}

function stickerHotTake() {
  const shape = outline(roundPolyPts(starPts(100, 100, 80, 58, 11, { jit: 0.09, seed: 541, rotDeg: 6 }), 3.5), { amp: 0.6, seed: 542, spacing: 4 });
  const body = [
    die(shape), path(shape, K.purple),
    g('rotate(-7 100 100)', text(100, 99, 'Hot', 31) + text(100, 131, 'take', 31)),
    asterisk(126, 57, 7.5, K.red, { sw: 4.6, seed: 543 }),
  ];
  return sdoc(body.join('\n'), 'AGS sticker: Hot take');
}

function stickerFieldNotes() {
  const pts = roundPolyPts([[30, 50], [86, 50], [99, 67], [170, 67], [170, 152], [30, 152]], [10, 6, 6, 10, 12, 12]).map((p) => rot(p, 3, [100, 100]));
  const tab = outline(pts, { amp: 1, seed: 551, spacing: 6 });
  const clip = 'M-4,24L-4,4A5,5 0 0 1 6,4L6,32A8,8 0 0 1 -10,32L-10,-2A7,7 0 0 1 4,-2L4,10';
  const body = [
    die(tab), path(tab, K.sky),
    g('rotate(3 100 100)', text(46, 107, 'Field', 29, { anchor: 'start' }) + text(46, 139, 'notes', 29, { anchor: 'start' })),
    path(clip, 'none', { sw: 4.5, tf: 'translate(150,60) rotate(10)' }),
  ];
  return sdoc(body.join('\n'), 'AGS sticker: Field notes');
}

// ------------------------------------------------------------------ write
const all = {
  'spot-red-pen.svg': spotRedPen(),
  'spot-verb.svg': spotVerb(),
  'spot-modifier.svg': spotModifier(),
  'spot-context.svg': spotContext(),
  'spot-connector.svg': spotConnector(),
  'spot-dictionary.svg': spotDictionary(),
  'spot-stamp.svg': spotStamp(),
  'spot-cursor.svg': spotCursor(),
  'mascot-parsley.svg': mascotParsley(),
  'pattern-proofmarks.svg': patternProofmarks(),
  'pattern-highlighters.svg': patternHighlighters(),
  'sticker-parsed.svg': stickerParsed(),
  'sticker-practised.svg': stickerPractised(),
  'sticker-level-a1.svg': stickerLevelA1(),
  'sticker-red-pen.svg': stickerRedPen(),
  'sticker-hot-take.svg': stickerHotTake(),
  'sticker-field-notes.svg': stickerFieldNotes(),
};
for (const [name, svg] of Object.entries(all)) fs.writeFileSync(nodePath.join(OUTDIR, name), svg);
console.log('wrote', Object.keys(all).length, 'files');
