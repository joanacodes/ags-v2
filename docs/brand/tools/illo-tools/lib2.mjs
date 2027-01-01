// AGS illustration toolkit, v2 (oat / oxblood / chartreuse / purple look).
// One hand for everything: wobbly-but-clean outlines, round caps and joins,
// closed "u u" eyes, noodle limbs with mitten hands, flat fills only.
import { f, P, rng, add, sub, mul, len, norm, perp, rad, rot, polar } from './lib.mjs';
export { f, P, rng, add, sub, mul, len, norm, perp, rad, rot, polar };

export const K = {
  oat: '#F1EAE0', // ground
  cream: '#FFF3E7', // cards, character fill
  ink: '#340404', // oxblood: every outline and all text
  char: '#D7DC38', // chartreuse: verbs / planets / Parsley
  purple: '#C4BBFE', // modifiers / signs
  deep: '#8F69AF', // deep purple: small accents, a hat or scarf, shadows on purple things
  sky: '#9FBBDA', // contexts / houses
  red: '#F14141', // the pen, corrections, small accents
  white: '#FFFFFF', // die-cut sticker borders only
};
export const FONT = "Bricolage Grotesque, 'Arial Black', sans-serif";

// ---------------------------------------------------------------- curve engine
function crSegs(pts, closed) {
  const n = pts.length, segs = [];
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const p0 = closed ? pts[(i - 1 + n) % n] : pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = closed ? pts[(i + 1) % n] : pts[i + 1];
    const p3 = closed ? pts[(i + 2) % n] : pts[Math.min(i + 2, n - 1)];
    segs.push([p1, add(p1, mul(sub(p2, p0), 1 / 6)), sub(p2, mul(sub(p3, p1), 1 / 6)), p2]);
  }
  return segs;
}
const bez = ([a, b, c, d], t) => {
  const u = 1 - t;
  return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0],
    u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]];
};
export function densify(pts, closed, per = 10) {
  const out = [];
  for (const s of crSegs(pts, closed)) for (let k = 0; k < per; k++) out.push(bez(s, k / per));
  if (!closed) out.push(pts[pts.length - 1]);
  return out;
}
export function resample(poly, closed, spacing) {
  const pts = closed ? [...poly, poly[0]] : poly;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + len(sub(pts[i], pts[i - 1])));
  const total = cum[cum.length - 1];
  const n = Math.max(closed ? 10 : 2, Math.round(total / spacing));
  const out = [];
  let j = 0;
  const count = closed ? n : n + 1;
  for (let k = 0; k < count; k++) {
    const d = (k / n) * total;
    while (j < cum.length - 2 && cum[j + 1] < d) j++;
    const t = (d - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
    out.push(add(pts[j], mul(sub(pts[j + 1], pts[j]), t)));
  }
  return out;
}
function noise(seed, periodic) {
  const r = rng(seed);
  const spec = periodic ? [[1, 0.5], [2, 0.32], [3, 0.24], [5, 0.12]] : [[0.6, 0.5], [1.3, 0.3], [2.3, 0.2]];
  const comps = spec.map(([fr, a]) => [fr, a, r() * Math.PI * 2]);
  return (t) => comps.reduce((s, [fr, a, ph]) => s + a * Math.sin(fr * t * Math.PI * 2 + ph), 0);
}
export function wobble(pts, closed, amp, seed) {
  const nz = noise(seed, closed);
  const n = pts.length;
  return pts.map((p, i) => {
    const a = closed ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)];
    const b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)];
    const t = i / (closed ? n : n - 1);
    return add(p, mul(perp(norm(sub(b, a))), amp * nz(t)));
  });
}
export function smooth(pts, closed) {
  const segs = crSegs(pts, closed);
  let d = `M${P(pts[0])}`;
  for (const [, c1, c2, p2] of segs) d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  return closed ? d + 'Z' : d;
}

// ---------------------------------------------------------------- hand-drawn shapes
export function roundPolyPts(corners, r) {
  const n = corners.length, rr = Array.isArray(r) ? r : corners.map(() => r);
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = corners[i], prev = corners[(i - 1 + n) % n], next = corners[(i + 1) % n];
    const v1 = norm(sub(prev, p)), v2 = norm(sub(next, p));
    const ri = Math.min(rr[i], Math.min(len(sub(prev, p)), len(sub(next, p))) / 2);
    const a = add(p, mul(v1, ri)), b = add(p, mul(v2, ri));
    const steps = Math.max(2, Math.round(ri / 2.5));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, u = 1 - t;
      out.push([u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]]);
    }
  }
  return out;
}
export function ellipsePts(cx, cy, rx, ry, rotDeg = 0, n = 56) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(rot([cx + rx * Math.cos(a), cy + ry * Math.sin(a)], rotDeg, [cx, cy]));
  }
  return out;
}
// capsule standing on its bottom-centre (x, base), tilted about that point
export function capsulePts(x, base, w, h, tilt = 0) {
  const r = w / 2, out = [];
  const N = 16;
  for (let i = 0; i <= N; i++) { const a = Math.PI + (i / N) * Math.PI; out.push([r * Math.cos(a), -h + r + r * Math.sin(a)]); }
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI; out.push([r * Math.cos(a), -r + r * Math.sin(a)]); }
  return out.map((p) => add([x, base], rot(p, tilt)));
}
export function outline(poly, { amp = 1.6, seed = 1, spacing = 7 } = {}) {
  return smooth(wobble(resample(poly, true, spacing), true, amp, seed), true);
}
export const wPoly = (corners, r, o = {}) => outline(roundPolyPts(corners, r), o);
export const wEllipse = (cx, cy, rx, ry, o = {}) => outline(ellipsePts(cx, cy, rx, ry, o.rot || 0), { amp: o.amp ?? Math.min(2, (rx + ry) * 0.03), seed: o.seed || 1, spacing: o.spacing || 6 });
export function wStroke(points, { amp = 0.9, seed = 1, spacing = 5 } = {}) {
  const dense = points.length > 2 ? densify(points, false, 12) : points;
  return smooth(wobble(resample(dense, false, spacing), false, amp, seed), false);
}
export const wLine = (a, b, o = {}) => wStroke([a, b], o);

// ---------------------------------------------------------------- emitters
export function path(d, fill = 'none', o = {}) {
  let s = `<path d="${d}"`;
  if (fill && fill !== 'none') s += ` fill="${fill}"`;
  if (o.sw != null) s += ` stroke-width="${f(o.sw)}"`;
  if (o.stroke) s += ` stroke="${o.stroke}"`;
  if (o.tf) s += ` transform="${o.tf}"`;
  if (o.attrs) s += ' ' + o.attrs;
  return s + '/>';
}
export const g = (tf, inner, attrs = '') => `<g${tf ? ` transform="${tf}"` : ''}${attrs ? ' ' + attrs : ''}>${inner}</g>`;
export function svgDoc(w, h, body, title, { sw, defs = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<title>${title}</title>${defs ? `\n<defs>${defs}</defs>` : ''}
<g fill="none" stroke="${K.ink}" stroke-width="${f(sw)}" stroke-linecap="round" stroke-linejoin="round">
${body}
</g>
</svg>
`;
}
export function text(x, y, str, size, o = {}) {
  const tf = o.tf ? ` transform="${o.tf}"` : '';
  const ls = o.ls != null ? ` letter-spacing="${o.ls}"` : '';
  return `<text x="${f(x)}" y="${f(y)}" text-anchor="${o.anchor || 'middle'}" font-family="${FONT}" font-weight="800" font-size="${size}" fill="${o.fill || K.ink}" stroke="none"${ls}${tf}>${str}</text>`;
}

// ---------------------------------------------------------------- character parts
// Scale `s` = 1 on a 240 board. OUT is the outline weight.
export const OUT = 7.5;
export const FEAT = 5.4;

// closed happy eyes ("u u") and a tiny smile or a small open grin, centred at (x, y)
export function face(x, y, { s = 1, gap = 10, mouth = 'smile', color = K.ink, tilt = 0, eyes = true, ms = 1 } = {}) {
  const ew = 4.7 * s, dep = 4.4 * s, sw = FEAT * s * 0.95;
  let out = '';
  for (const sx of eyes ? [-1, 1] : []) {
    const ex = sx * gap * s;
    out += path(`M${P([ex - ew, -dep * 0.3])}C${P([ex - ew * 0.95, dep * 1.05])} ${P([ex + ew * 0.95, dep * 1.05])} ${P([ex + ew, -dep * 0.3])}`, 'none', { sw, stroke: color === K.ink ? null : color });
  }
  const my = 10 * s;
  s = s * ms;
  if (mouth === 'smile') out += path(`M${P([-4.6 * s, my])}Q${P([0, my + 5 * s])} ${P([4.6 * s, my])}`, 'none', { sw: sw * 0.92, stroke: color === K.ink ? null : color });
  else if (mouth === 'grin') out += path(`M${P([-6.6 * s, my - 1.2 * s])}Q${P([0, my + 9.5 * s])} ${P([6.6 * s, my - 1.2 * s])}Z`, color, { sw: 3.4 * s, stroke: color === K.ink ? null : color });
  else if (mouth === 'smirk') out += path(`M${P([-3 * s, my + 1 * s])}Q${P([3 * s, my + 5 * s])} ${P([7.5 * s, my - 1.5 * s])}`, 'none', { sw: sw * 0.92 });
  return g(`translate(${f(x)},${f(y)})${tilt ? ` rotate(${f(tilt)})` : ''}`, out);
}

// noodle limb through 2-3 points, single thick stroke
export const limb = (pts, { sw = OUT, seed = 3, color } = {}) => path(wStroke(pts, { amp: 0.7, seed, spacing: 5 }), 'none', { sw, stroke: color });
export const hand = (x, y, fill, { r = 8.6, sw = 5.6, seed = 5 } = {}) => path(wEllipse(x, y, r, r * 0.94, { seed, amp: 0.35 }), fill, { sw });
export function foot(x, y, fill, dir = 1, { s = 1, sw = 6, seed = 7, rotDeg } = {}) {
  return path(wEllipse(x + dir * 3.5 * s, y, 11 * s, 7.2 * s, { seed, amp: 0.35, rot: rotDeg ?? dir * 6 }), fill, { sw: sw * 0.93 * s });
}
export const shadow = (cx, cy, rx, ry = 6, seed = 9) => path(wEllipse(cx, cy, rx, ry, { seed, amp: 0.6 }), K.ink, { stroke: 'none' });

// accents
export function asterisk(cx, cy, r, color = K.ink, { sw = 5, rotDeg = 8, seed = 11 } = {}) {
  const rand = rng(seed);
  let d = '';
  for (let i = 0; i < 4; i++) {
    const a = rotDeg + i * 45;
    const r1 = r * (0.88 + rand() * 0.24), r2 = r * (0.88 + rand() * 0.24);
    d += `M${P(polar([cx, cy], r1, a))}L${P(polar([cx, cy], r2, a + 180))}`;
  }
  return path(d, 'none', { sw, stroke: color === K.ink ? null : color });
}
export function burst(cx, cy, ro, ri, fill, { n = 8, sw = 4.5, rotDeg = 0, seed = 13 } = {}) {
  const rand = rng(seed);
  const pts = [];
  for (let i = 0; i < 2 * n; i++) {
    const rr = (i % 2 ? ri : ro) * (0.94 + rand() * 0.12);
    pts.push(polar([cx, cy], rr, rotDeg - 90 + (i * 180) / n));
  }
  return path(outline(roundPolyPts(pts, 1.6), { amp: 0.3, seed, spacing: 3 }), fill, { sw });
}
export const dashes = (segs, { sw = 5, seed = 17 } = {}) => segs.map(([a, b], i) => path(wLine(a, b, { amp: 0.3, seed: seed + i }), 'none', { sw })).join('');
export function brackets(cx, cy, h, gap, { sw = 5, arm = 0.32 } = {}) {
  const a = h * arm, t = cy - h / 2, b = cy + h / 2;
  return path(`M${f(cx - gap + a)},${f(t)}L${f(cx - gap)},${f(t)}L${f(cx - gap)},${f(b)}L${f(cx - gap + a)},${f(b)}M${f(cx + gap - a)},${f(t)}L${f(cx + gap)},${f(t)}L${f(cx + gap)},${f(b)}L${f(cx + gap - a)},${f(b)}`, 'none', { sw });
}

// small astro glyphs, drawn in stroke, centred at origin, unit ~ 1 => ~22px tall
export const glyphs = {
  venus: (s) => `M0,${f(3 * s)}L0,${f(13 * s)}M${f(-5 * s)},${f(8.5 * s)}L${f(5 * s)},${f(8.5 * s)}` + circleD(0, -4 * s, 7 * s),
  mars: (s) => circleD(-2.5 * s, 2.5 * s, 7 * s) + `M${f(2.6 * s)},${f(-2.6 * s)}L${f(10 * s)},${f(-10 * s)}M${f(3.6 * s)},${f(-10 * s)}L${f(10 * s)},${f(-10 * s)}L${f(10 * s)},${f(-3.6 * s)}`,
  aries: (s) => `M${f(-9 * s)},${f(4 * s)}C${f(-12.5 * s)},${f(-8 * s)} ${f(-3 * s)},${f(-12 * s)} 0,${f(-2 * s)}C${f(3 * s)},${f(-12 * s)} ${f(12.5 * s)},${f(-8 * s)} ${f(9 * s)},${f(4 * s)}M0,${f(-2 * s)}L0,${f(11 * s)}`,
  trine: (s) => `M0,${f(-8 * s)}L${f(8.5 * s)},${f(6.5 * s)}L${f(-8.5 * s)},${f(6.5 * s)}Z`,
  square: (s) => `M${f(-7 * s)},${f(-7 * s)}L${f(7 * s)},${f(-7 * s)}L${f(7 * s)},${f(7 * s)}L${f(-7 * s)},${f(7 * s)}Z`,
  sun: (s) => circleD(0, 0, 8 * s),
  saturn: (s) => `M${f(-4 * s)},${f(-11 * s)}L${f(-4 * s)},${f(6 * s)}M${f(-8 * s)},${f(-7 * s)}L${f(0)},${f(-7 * s)}M${f(-4 * s)},${f(-1 * s)}C${f(2 * s)},${f(-6 * s)} ${f(9 * s)},${f(-2 * s)} ${f(4 * s)},${f(5 * s)}C${f(1 * s)},${f(9 * s)} ${f(5 * s)},${f(12 * s)} ${f(8 * s)},${f(10 * s)}`,
};
function circleD(cx, cy, r) {
  return `M${f(cx - r)},${f(cy)}A${f(r)},${f(r)} 0 1 0 ${f(cx + r)},${f(cy)}A${f(r)},${f(r)} 0 1 0 ${f(cx - r)},${f(cy)}Z`;
}
export const glyph = (name, x, y, { s = 1, sw = 5, color, rotDeg = 0 } = {}) =>
  g(`translate(${f(x)},${f(y)})${rotDeg ? ` rotate(${rotDeg})` : ''}`, path(glyphs[name](s), 'none', { sw, stroke: color }) + (name === 'sun' ? `<circle cx="0" cy="0" r="${f(2.4 * s)}" fill="${color || K.ink}" stroke="none"/>` : ''));
