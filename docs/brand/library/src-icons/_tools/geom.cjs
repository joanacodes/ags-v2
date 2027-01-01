// Small geometry helpers for the AGS icon generator (24-unit grid, stroke icons).
const R = Math.PI / 180;
const n = v => { const r = Math.round(v * 100) / 100; return String(Object.is(r, -0) ? 0 : r); };
const P = (x, y) => `${n(x)} ${n(y)}`;
const pol = (cx, cy, r, deg) => [cx + r * Math.cos(deg * R), cy + r * Math.sin(deg * R)];
const ang = (cx, cy, x, y) => ((Math.atan2(y - cy, x - cx) / R) % 360 + 360) % 360;

// SVG arc flags for the arc of circle (cx,cy,r) that runs from `a` through `via` to `b`.
function arcFlags(cx, cy, a, via, b) {
  const A = ang(cx, cy, ...a), V = ang(cx, cy, ...via), B = ang(cx, cy, ...b);
  const cw = (from, to) => ((to - from) % 360 + 360) % 360; // increasing angle = clockwise on screen
  const sweep = cw(A, V) < cw(A, B) ? 1 : 0;
  const span = sweep ? cw(A, B) : 360 - cw(A, B);
  return { large: span > 180 ? 1 : 0, sweep };
}

function circleIntersections(c1, r1, c2, r2) {
  const [x1, y1] = c1, [x2, y2] = c2;
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
  const mx = x1 + a * dx / d, my = y1 + a * dy / d;
  return [[mx + h * dy / d, my - h * dx / d], [mx - h * dy / d, my + h * dx / d]];
}

// Crescent = circle 1 minus circle 2, as one closed path.
function crescent(c1, r1, c2, r2) {
  const [i1, i2] = circleIntersections(c1, r1, c2, r2);
  const d = Math.hypot(c1[0] - c2[0], c1[1] - c2[1]);
  const u = [(c1[0] - c2[0]) / d, (c1[1] - c2[1]) / d];
  const m1 = [c1[0] + r1 * u[0], c1[1] + r1 * u[1]]; // far side of circle 1
  const m2 = [c2[0] + r2 * u[0], c2[1] + r2 * u[1]]; // inner edge (circle 2 inside circle 1)
  const f1 = arcFlags(c1[0], c1[1], i1, m1, i2), f2 = arcFlags(c2[0], c2[1], i2, m2, i1);
  return `M${P(...i1)}A${n(r1)} ${n(r1)} 0 ${f1.large} ${f1.sweep} ${P(...i2)}A${n(r2)} ${n(r2)} 0 ${f2.large} ${f2.sweep} ${P(...i1)}Z`;
}

// Heart from two lobe circles and a bottom point, with straight tangent sides.
function heart(cx, lobeY, lobeDx, r, bottomY) {
  const L = [cx - lobeDx, lobeY], Rc = [cx + lobeDx, lobeY], B = [cx, bottomY];
  const tangent = (C, side) => {
    const vx = B[0] - C[0], vy = B[1] - C[1], dd = Math.hypot(vx, vy);
    const base = Math.atan2(vy, vx) / R, off = Math.acos(r / dd) / R;
    return pol(C[0], C[1], r, base + side * off);
  };
  const tL = tangent(L, 1), tR = tangent(Rc, -1);
  const cuspY = lobeY - Math.sqrt(r * r - lobeDx * lobeDx);
  const cusp = [cx, cuspY];
  const fL = arcFlags(L[0], L[1], tL, [L[0], L[1] - r], cusp), fR = arcFlags(Rc[0], Rc[1], cusp, [Rc[0], Rc[1] - r], tR);
  return `M${P(...B)}L${P(...tL)}A${n(r)} ${n(r)} 0 ${fL.large} ${fL.sweep} ${P(...cusp)}A${n(r)} ${n(r)} 0 ${fR.large} ${fR.sweep} ${P(...tR)}Z`;
}

// Gear outline: N teeth with arc tips and arc roots.
function gear(cx, cy, N, rTip, rRoot, tipHalf, rootHalf, phase = -90) {
  let d = '';
  const step = 360 / N;
  for (let i = 0; i < N; i++) {
    const a = phase + i * step;
    const p1 = pol(cx, cy, rRoot, a - rootHalf), p2 = pol(cx, cy, rTip, a - tipHalf);
    const p3 = pol(cx, cy, rTip, a + tipHalf), p4 = pol(cx, cy, rRoot, a + rootHalf);
    const nx = pol(cx, cy, rRoot, a + step - rootHalf);
    d += (i === 0 ? `M${P(...p1)}` : '') + `L${P(...p2)}A${n(rTip)} ${n(rTip)} 0 0 1 ${P(...p3)}L${P(...p4)}A${n(rRoot)} ${n(rRoot)} 0 0 1 ${P(...nx)}`;
  }
  return d + 'Z';
}

// Radial ticks: n segments from r1 to r2.
function ticks(cx, cy, r1, r2, count, phase = -90) {
  let d = '';
  for (let i = 0; i < count; i++) {
    const a = phase + i * 360 / count;
    d += `M${P(...pol(cx, cy, r1, a))}L${P(...pol(cx, cy, r2, a))}`;
  }
  return d;
}

// Rotate a point list about a centre.
function rot(points, cx, cy, deg) {
  const c = Math.cos(deg * R), s = Math.sin(deg * R);
  return points.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]);
}
const poly = (pts, close = true) => 'M' + pts.map(p => P(...p)).join('L') + (close ? 'Z' : '');

module.exports = { n, P, pol, ang, arcFlags, circleIntersections, crescent, heart, gear, ticks, rot, poly };
