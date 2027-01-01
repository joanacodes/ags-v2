'use strict';
// Small geometry kit for drawing monoline glyphs from circles, arcs and lines.
// Angles are in degrees, measured in SVG space (y down): 0 = right, 90 = down.
// Increasing angle = clockwise on screen = SVG sweep-flag 1.

function fmt(n) {
  // nudge away from zero so float noise (5.8749999) rounds like the exact value (5.875)
  let v = Math.round((n + Math.sign(n) * 1e-9) * 100) / 100;
  if (Math.abs(v) < 1e-9) v = 0;
  return String(v);
}
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const pt = (cx, cy, r, a) => [cx + r * Math.cos(rad(a)), cy + r * Math.sin(rad(a))];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

class Path {
  constructor() {
    this.parts = [];
    this.cur = null;
  }
  _xy(x, y) {
    return `${fmt(x)} ${fmt(y)}`;
  }
  M(x, y) {
    this.parts.push('M' + this._xy(x, y));
    this.cur = [x, y];
    return this;
  }
  L(x, y) {
    const c = this.cur;
    if (c && fmt(c[1]) === fmt(y)) this.parts.push('H' + fmt(x));
    else if (c && fmt(c[0]) === fmt(x)) this.parts.push('V' + fmt(y));
    else this.parts.push('L' + this._xy(x, y));
    this.cur = [x, y];
    return this;
  }
  H(x) {
    return this.L(x, this.cur[1]);
  }
  V(y) {
    return this.L(this.cur[0], y);
  }
  A(r, large, sweep, x, y) {
    this.parts.push(`A${fmt(r)} ${fmt(r)} 0 ${large} ${sweep} ${this._xy(x, y)}`);
    this.cur = [x, y];
    return this;
  }
  // Arc on circle (cx,cy,r) from angle a1 (the current point) to a2.
  // a2 > a1 runs clockwise, a2 < a1 counter-clockwise.
  arc(cx, cy, r, a1, a2) {
    const [x, y] = pt(cx, cy, r, a2);
    return this.A(r, Math.abs(a2 - a1) > 180 ? 1 : 0, a2 > a1 ? 1 : 0, x, y);
  }
  Z() {
    this.parts.push('Z');
    return this;
  }
  toString() {
    return this.parts.join('');
  }
}

// Tangent line between two circles travelled in given directions
// (s = +1 clockwise, -1 counter-clockwise). Returns the leaving angle on
// circle i and the arriving angle on circle j, plus the two points.
function tangent(ci, ri, si, cj, rj, sj) {
  const dx = cj[0] - ci[0];
  const dy = cj[1] - ci[1];
  const d = Math.hypot(dx, dy);
  const a = deg(Math.atan2(dy, dx));
  const g = deg(Math.acos((ri - si * sj * rj) / d));
  const phi = a - si * g;
  const psi = si === sj ? phi : phi + 180;
  return { phi, psi, p1: pt(ci[0], ci[1], ri, phi), p2: pt(cj[0], cj[1], rj, psi) };
}

// Tangent from an outside point P onto circle (c, r) arriving with direction s.
function tangentFromPoint(P, c, r, s) {
  const dx = P[0] - c[0];
  const dy = P[1] - c[1];
  const d = Math.hypot(dx, dy);
  const a = deg(Math.atan2(dy, dx));
  const b = deg(Math.acos(r / d));
  // Arriving travelling clockwise means the point lies "behind" in clockwise order.
  const th = s > 0 ? a + b : a - b;
  return { th, p: pt(c[0], c[1], r, th) };
}

// Next angle reached travelling from a1 in direction s until angle a2 (mod 360).
function unwrap(a1, a2, s) {
  const m = (x) => ((x % 360) + 360) % 360;
  return s > 0 ? a1 + m(a2 - a1) : a1 - m(a1 - a2);
}

// Chain of tangent circles: a G1-continuous monoline stroke.
// circles: [{c:[x,y], r, s}], start: angle on first circle, end: angle on last circle
// (or null to stop at the tangent point of the last circle when `exitLine` is given).
function chain(path, circles, start, end, move = true) {
  let ang = start;
  const c0 = circles[0];
  if (move) path.M(...pt(c0.c[0], c0.c[1], c0.r, start));
  for (let i = 0; i < circles.length - 1; i++) {
    const A = circles[i];
    const B = circles[i + 1];
    const t = tangent(A.c, A.r, A.s, B.c, B.r, B.s);
    const out = unwrap(ang, t.phi, A.s);
    if (Math.abs(out - ang) > 1e-6) path.arc(A.c[0], A.c[1], A.r, ang, out);
    path.L(...t.p2);
    ang = t.psi;
  }
  const Z = circles[circles.length - 1];
  const fin = unwrap(ang, end, Z.s);
  path.arc(Z.c[0], Z.c[1], Z.r, ang, fin);
  return { path, endAngle: fin, endPoint: pt(Z.c[0], Z.c[1], Z.r, fin) };
}

// Polyline with circular fillets of radius radii[i] at interior vertex i.
function roundedPolyline(path, pts, radii, move = true) {
  const n = pts.length;
  if (move) path.M(...pts[0]);
  for (let i = 1; i < n - 1; i++) {
    const r = radii[i] || 0;
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const [cx, cy] = pts[i + 1];
    if (!r) {
      path.L(bx, by);
      continue;
    }
    let u1 = [ax - bx, ay - by];
    let u2 = [cx - bx, cy - by];
    const l1 = Math.hypot(...u1);
    const l2 = Math.hypot(...u2);
    u1 = [u1[0] / l1, u1[1] / l1];
    u2 = [u2[0] / l2, u2[1] / l2];
    const phi = Math.acos(Math.max(-1, Math.min(1, u1[0] * u2[0] + u1[1] * u2[1])));
    const t = r / Math.tan(phi / 2);
    if (t > l1 || t > l2) throw new Error(`fillet too large at vertex ${i}`);
    const p1 = [bx + u1[0] * t, by + u1[1] * t];
    const p2 = [bx + u2[0] * t, by + u2[1] * t];
    const cross = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    path.L(...p1).A(r, 0, cross > 0 ? 1 : 0, ...p2);
  }
  path.L(...pts[n - 1]);
  return path;
}

module.exports = { fmt, rad, deg, pt, dist, Path, tangent, tangentFromPoint, unwrap, chain, roundedPolyline };
