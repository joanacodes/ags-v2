// Shared drawing helpers for the AGS illustration set.
// Every piece is built from these primitives so the whole set shares one "hand":
// same outline weight, same round caps/joins, same slight wobble.

export const C = {
  ink: '#141638',
  cream: '#F5EFE4',
  lime: '#D7F25B',
  lilac: '#CBBDF4',
  blue: '#BBD4F0',
  pink: '#F9B9D4',
  red: '#E8432F',
};

export const SW = 6; // outline weight on a 240 board
export const DW = 4.5; // interior detail weight on a 240 board

export const f = (n) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? '0' : String(v);
};
export const P = (pt) => `${f(pt[0])},${f(pt[1])}`;

export function rng(seed = 1) {
  let s = Math.imul(seed | 0, 2654435761) >>> 0 || 0x9e3779b9;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
export const mul = (a, k) => [a[0] * k, a[1] * k];
export const len = (a) => Math.hypot(a[0], a[1]);
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
export const perp = (a) => [-a[1], a[0]];
export const rad = (deg) => (deg * Math.PI) / 180;
export function rot(pt, deg, c = [0, 0]) {
  const r = rad(deg), x = pt[0] - c[0], y = pt[1] - c[1];
  return [c[0] + x * Math.cos(r) - y * Math.sin(r), c[1] + x * Math.sin(r) + y * Math.cos(r)];
}
// local -> screen for a group "translate(o) rotate(deg)"
export const toScreen = (pt, o, deg) => add(o, rot(pt, deg));
export const polar = (c, r, deg) => [c[0] + r * Math.cos(rad(deg)), c[1] + r * Math.sin(rad(deg))];

// Catmull-Rom splines -> cubic Bezier path data
export function smoothClosed(pts, k = 1 / 6) {
  const n = pts.length;
  let d = `M${P(pts[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d + 'Z';
}
export function smoothOpen(pts, k = 1 / 6, move = true) {
  const n = pts.length;
  let d = move ? `M${P(pts[0])}` : '';
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, n - 1)];
    const c1 = [p1[0] + (p2[0] - p0[0]) * k, p1[1] + (p2[1] - p0[1]) * k];
    const c2 = [p2[0] - (p3[0] - p1[0]) * k, p2[1] - (p3[1] - p1[1]) * k];
    d += `C${P(c1)} ${P(c2)} ${P(p2)}`;
  }
  return d;
}

// Slightly wobbly ellipse (hand-drawn circle)
export function blob(cx, cy, rx, ry = rx, { n = 10, jit = 0.018, seed = 1, rotDeg = 0 } = {}) {
  const r = rng(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const j = 1 + (r() * 2 - 1) * jit;
    pts.push(rot([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j], rotDeg, [cx, cy]));
  }
  return smoothClosed(pts);
}

// Polygon with rounded corners and optionally bowed (hand-drawn) edges
export function roundPoly(pts, r, { bow = 0, seed = 1 } = {}) {
  const n = pts.length;
  const rr = Array.isArray(r) ? r : pts.map(() => r);
  const rand = rng(seed);
  const corners = pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n], next = pts[(i + 1) % n];
    const v1 = norm(sub(prev, p)), v2 = norm(sub(next, p));
    const lim = Math.min(len(sub(prev, p)), len(sub(next, p))) / 2;
    const ri = Math.min(rr[i], lim);
    return { p, a: add(p, mul(v1, ri)), b: add(p, mul(v2, ri)) };
  });
  let d = `M${P(corners[0].b)}`;
  for (let i = 1; i <= n; i++) {
    const cur = corners[i % n], prv = corners[i - 1];
    if (bow) {
      const m = mul(add(prv.b, cur.a), 0.5);
      const nn = perp(norm(sub(cur.a, prv.b)));
      const o = (rand() * 2 - 1) * bow;
      d += `Q${P(add(m, mul(nn, o)))} ${P(cur.a)}`;
    } else d += `L${P(cur.a)}`;
    d += `Q${P(cur.p)} ${P(cur.b)}`;
  }
  return d + 'Z';
}
export const rect = (x, y, w, h, r = 0, o = {}) => roundPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], r, o);

// A hand-drawn straight-ish line
export function wline(a, b, { bow = 0.7, seed = 1 } = {}) {
  if (!bow) return `M${P(a)}L${P(b)}`;
  const rand = rng(seed);
  const m = mul(add(a, b), 0.5);
  const nn = perp(norm(sub(b, a)));
  return `M${P(a)}Q${P(add(m, mul(nn, (rand() * 2 - 1) * bow)))} ${P(b)}`;
}

// Highlighter swipe: constant-width band with chisel-cut ends, no outline.
export function swipe({ cx, cy, L, w, ang = 0, bend = 0, slant = 0.32, seed = 1, jit = 0.45 }) {
  const rand = rng(seed);
  const N = Math.max(5, Math.round(L / 14));
  const s = w * slant;
  const top = [], bot = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const yc = -bend * 4 * t * (1 - t);
    top.push([-L / 2 + s + L * t, yc - w / 2 + (i % N ? (rand() * 2 - 1) * jit : 0)]);
    bot.push([-L / 2 - s + L * t, yc + w / 2 + (i % N ? (rand() * 2 - 1) * jit : 0)]);
  }
  const T = (pt) => add([cx, cy], rot(pt, ang));
  const tp = top.map(T), bp = bot.map(T).reverse();
  return smoothOpen(tp) + `L${P(bp[0])}` + smoothOpen(bp, 1 / 6, false) + 'Z';
}

// Swipe along an arbitrary centreline (used for the wand trail)
export function ribbon(center, w, { slant = 0.3 } = {}) {
  const n = center.length;
  const top = [], bot = [];
  for (let i = 0; i < n; i++) {
    const a = center[Math.max(0, i - 1)], b = center[Math.min(n - 1, i + 1)];
    const t = norm(sub(b, a));
    const nn = perp(t);
    let shift = [0, 0];
    if (i === 0) shift = mul(t, w * slant);
    if (i === n - 1) shift = mul(t, w * slant);
    top.push(add(add(center[i], mul(nn, -w / 2)), shift));
    bot.push(add(add(center[i], mul(nn, w / 2)), mul(shift, -1)));
  }
  const bp = bot.slice().reverse();
  return smoothOpen(top) + `L${P(bp[0])}` + smoothOpen(bp, 1 / 6, false) + 'Z';
}

// ---------- element emitters (inherit stroke defaults from the root group) ----------
export function path(d, fill = 'none', o = {}) {
  let s = `<path d="${d}"`;
  if (fill && fill !== 'none') s += ` fill="${fill}"`;
  if (o.sw != null) s += ` stroke-width="${f(o.sw)}"`;
  if (o.stroke) s += ` stroke="${o.stroke}"`;
  if (o.tf) s += ` transform="${o.tf}"`;
  if (o.attrs) s += ' ' + o.attrs;
  return s + '/>';
}
export function circle(cx, cy, r, fill = 'none', o = {}) {
  let s = `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"`;
  if (fill && fill !== 'none') s += ` fill="${fill}"`;
  if (o.sw != null) s += ` stroke-width="${f(o.sw)}"`;
  if (o.stroke) s += ` stroke="${o.stroke}"`;
  if (o.attrs) s += ' ' + o.attrs;
  return s + '/>';
}
export const dot = (cx, cy, r = 3.8, fill = C.ink) => circle(cx, cy, r, fill, { stroke: 'none' });
export const g = (tf, inner, attrs = '') => `<g${tf ? ` transform="${tf}"` : ''}${attrs ? ' ' + attrs : ''}>${inner}</g>`;

export function doc(w, h, body, title, { sw = SW, desc = '' } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
<title>${title}</title>${desc ? `\n<desc>${desc}</desc>` : ''}
<g fill="none" stroke="${C.ink}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">
${body}
</g>
</svg>
`;
}

export const FONT = 'Inter Tight, Arial, sans-serif';
export function text(x, y, str, size, o = {}) {
  const anchor = o.anchor || 'middle';
  const ls = o.ls != null ? ` letter-spacing="${o.ls}"` : '';
  const tf = o.tf ? ` transform="${o.tf}"` : '';
  return `<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="${FONT}" font-weight="800" font-size="${size}" fill="${o.fill || C.ink}" stroke="none"${ls}${tf}>${str}</text>`;
}
