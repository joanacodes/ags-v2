// AGS people in silhouette: two scenes drawn with Maison Tarot's silhouette kit (imported read-only), on its
// 1000 x 1000 canvas, everything inside y 150..850 so a 4:3 crop holds it. One colour, solid shapes; where one part
// passes in front of another, a margin is cut round it first (the kit's own 20-unit halo), so the design machine
// outlines each part on its own.
import { blob, circle, cut, line, poly } from '/home/user/joanacodes/maison-tarot/tools/cards/kit/silhouettes/lib.mjs';
import { member } from '/home/user/joanacodes/maison-tarot/tools/cards/shapes.mjs';

const rad = (d) => (d * Math.PI) / 180;
const GAP = 20;
const flat = (xs) => [xs].flat(Infinity).filter(Boolean);
// the margin that detaches a shape from what is behind it
const halo = (shapes, g = GAP) => flat(shapes).filter((s) => !s.cut)
  .map((s) => cut(s.stroke ? { ...s, width: s.width + g } : { ...s, grow: (s.grow || 0) + g }));
// a shape and its margin, in the order the kit needs: the margin first
const front = (shapes, g = GAP) => [...halo(shapes, g), ...flat(shapes)];

// a pen that draws in a mirrored frame: figures are drawn facing right on the left of the canvas, and the same code
// with f = -1 draws them facing left on the right
function pen(ox = 0, f = 1) {
  const P = ([x, y]) => [ox + f * x, y];
  const Ps = (pts) => pts.map(P);
  return {
    P,
    blob: (pts, t) => blob(Ps(pts), t),
    poly: (pts) => poly(Ps(pts)),
    line: (pts, w) => line(Ps(pts), w),
    circle: (x, y, r) => circle(...P([x, y]), r),
    member: (joints, profiles, out) => member(Ps(joints), profiles, f * out),
  };
}

const ringPts = (cx, cy, r, n = 48, a0 = 0, a1 = 360) => Array.from({ length: n + 1 }, (_, i) => {
  const a = rad(a0 + ((a1 - a0) * i) / n);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});

// ---------------------------------------------------------------------------------------------------------------
// heads in profile, facing right, in head units: (0, 0) the middle between crown and chin, 1 = the head's height

// a woman's profile: forehead, brow, the dip at the bridge, the nose, the two lips, the chin, the jaw, the skull
const FACE_W = [
  [-0.04, -0.5], [0.14, -0.475], [0.28, -0.405], [0.36, -0.28], [0.385, -0.15],
  [0.372, -0.075],
  [0.425, 0.025], [0.487, 0.106], [0.457, 0.141], [0.405, 0.153],
  [0.418, 0.205], [0.394, 0.238], [0.41, 0.272],
  [0.37, 0.322], [0.392, 0.395], [0.355, 0.46], [0.27, 0.495],
  [0.13, 0.465], [0.02, 0.37],
  [-0.18, 0.27], [-0.37, 0.13], [-0.455, -0.07], [-0.41, -0.29], [-0.25, -0.44],
];
// a man's, with a short beard that fills the chin and follows the jaw
const FACE_M = [
  [-0.04, -0.5], [0.15, -0.47], [0.29, -0.395], [0.365, -0.27], [0.392, -0.145],
  [0.38, -0.075],
  [0.435, 0.025], [0.497, 0.11], [0.462, 0.146], [0.41, 0.156],
  [0.43, 0.2], [0.405, 0.238], [0.418, 0.27],
  [0.392, 0.33], [0.412, 0.42], [0.375, 0.5], [0.265, 0.548],
  [0.1, 0.522], [-0.03, 0.4],
  [-0.18, 0.28], [-0.37, 0.14], [-0.455, -0.06], [-0.41, -0.29], [-0.25, -0.44],
];
// a jaw-length bob with a fringe, falling behind the jaw
const BOB = [[0.335, -0.345], [0.27, -0.47], [0.08, -0.55], [-0.18, -0.53], [-0.4, -0.4], [-0.5, -0.18],
  [-0.52, 0.06], [-0.49, 0.27], [-0.43, 0.4], [-0.3, 0.43], [-0.16, 0.38], [-0.08, 0.22], [0.06, -0.02],
  [0.2, -0.24], [0.33, -0.29]];
// short hair, a little fuller than the skull, lifted at the front
const CROP = [[0.31, -0.39], [0.3, -0.47], [0.2, -0.545], [0.0, -0.57], [-0.23, -0.53], [-0.42, -0.37],
  [-0.49, -0.15], [-0.465, 0.03], [-0.3, 0.0], [0.0, -0.3], [0.2, -0.33]];
// hair drawn back into a bun at the top of the head
const SLEEK = [[0.3, -0.4], [0.16, -0.51], [-0.05, -0.535], [-0.27, -0.49], [-0.44, -0.33], [-0.5, -0.1],
  [-0.46, 0.08], [-0.3, 0.02], [0.0, -0.3]];

function head(p, [cx, cy], H, tilt, face, hair, buns = []) {
  const t = rad(tilt);
  const at = ([u, v]) => [cx + H * (u * Math.cos(t) - v * Math.sin(t)), cy + H * (u * Math.sin(t) + v * Math.cos(t))];
  return {
    at,
    shapes: [p.blob(face.map(at)), p.blob(hair.map(at)), ...buns.map(([u, v, r]) => p.circle(...at([u, v]), r * H))],
  };
}

// ---------------------------------------------------------------------------------------------------------------
// friend: two friends at a café table, a printed birth chart between them; the friend whose chart it is (right)
// gives a thumbs-up. Floor at y 835, seats at 655, table top at 540.

// a bentwood café chair in profile, for a sitter facing right
function chair(p) {
  return [
    p.line([[148, 661], [300, 661]], 12),
    p.line([[128, 835], [149, 666]], 11),
    p.line([[149, 666], [146, 590], [139, 520], [129, 468]], 11),
    p.line([[129, 468], [128, 452], [138, 444]], 9),
    p.line([[294, 666], [310, 835]], 11),
    p.line([[136, 778], [303, 778]], 7),
  ];
}

// a cup on its saucer, the handle on the side `side` (-1 left, 1 right)
function cup(x, side) {
  const body = blob([[x - 18, 505], [x + 18, 505], [x + 16, 520], [x + 10, 531], [x - 10, 531], [x - 16, 520]]);
  const handle = line(ringPts(x + side * 21, 516, 7, 24), 5);
  const saucer = line([[x - 27, 536], [x + 27, 536]], 6);
  return [handle, body, saucer];
}

// the printed chart: a sheet with the wheel cut out of it (the zodiac band in twelve, the inner circle, three
// planets and the aspect lines between them)
function chartSheet(x0, x1, y0, y1) {
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2 - 2;
  const R = 0.37 * (x1 - x0);
  const rIn = R * 0.7;
  const ticks = Array.from({ length: 12 }, (_, i) => {
    const a = rad(-90 + i * 30 + 15);
    return line([[cx + rIn * Math.cos(a), cy + rIn * Math.sin(a)], [cx + R * Math.cos(a), cy + R * Math.sin(a)]], 4);
  });
  const planets = [-50, 75, 195].map((d) => [cx + rIn * 0.66 * Math.cos(rad(d)), cy + rIn * 0.66 * Math.sin(rad(d))]);
  return [
    poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]),
    cut(line(ringPts(cx, cy, R, 60), 4.5)),
    cut(line(ringPts(cx, cy, rIn, 60), 4)),
    ...ticks.map(cut),
    ...planets.map(([x, y]) => cut(circle(x, y, 5.5))),
  ];
}

// the reader, on the left, leaning in over the chart and pointing at it; a jaw-length bob
function reader(p) {
  const torso = p.blob([
    [274, 411], [246, 426], [232, 448], [222, 476], [216, 506], [201, 532], [181, 557], [168, 584], [166, 615],
    [176, 644], [204, 656], [262, 658], [282, 622], [266, 592], [274, 563], [282, 534], [296, 507], [319, 484],
    [317, 456], [310, 426],
  ]);
  const neck = p.member([[290, 422], [314, 372]], [[[0, 24, 22], [1, 20, 19]]], 1);
  const h = head(p, [323.6, 357.3], 93, 18, FACE_W, BOB);
  const thigh = p.member([[214, 622], [390, 636]], [[[0, 36, 36], [0.5, 31, 30], [1, 24, 22]]], 1);
  const knee = p.circle(392, 636, 23);
  const shinNear = p.member([[392, 640], [378, 803]], [[[0, 21, 21], [0.28, 18, 25], [0.65, 14, 16], [1, 10, 10]]], 1);
  const footNear = p.blob([[366, 796], [390, 800], [414, 811], [436, 820], [446, 829], [442, 836], [398, 836],
    [366, 836], [360, 826], [362, 808]]);
  const shinFar = p.member([[382, 642], [322, 790]], [[[0, 21, 21], [0.28, 18, 25], [0.65, 14, 16], [1, 10, 10]]], 1);
  const footFar = p.blob([[312, 784], [333, 788], [346, 806], [356, 826], [354, 836], [336, 836], [324, 816], [308, 798]]);
  const upper = p.member([[286, 436], [374, 532]], [[[0, 21, 20], [0.5, 18.5, 17.5], [1, 15.5, 15]]], 1);
  const elbow = p.circle(374, 532, 15);
  const fore = p.member([[374, 532], [424, 452]], [[[0, 15, 15], [0.4, 15.5, 14.5], [1, 11, 11]]], 1);
  // the pointing hand: the curled fingers under the knuckles, the thumb resting on them, the index finger out
  const hand = [
    p.blob([[418, 458], [420, 444], [430, 432], [444, 426], [456, 428], [462, 438], [460, 452], [450, 462],
      [436, 466], [424, 466]]),
    p.member([[452, 437], [484, 427]], [[[0, 6.5, 6.5], [1, 5, 5]]], 1),
    p.circle(484, 427, 5),
    p.member([[438, 432], [452, 420]], [[[0, 6, 6], [1, 5, 5]]], 1),
  ];
  return {
    back: [shinFar, footFar],
    body: [torso, neck, ...h.shapes, thigh, knee, shinNear, footNear],
    arm: [upper, elbow, fore, ...hand],
    shoulder: p.circle(280, 440, 29),
    cuff: cut(p.line([[401, 460], [427, 476]], 4)),
    shoes: [cut(p.line([[366, 791], [392, 795]], 4)), cut(p.line([[315, 779], [335, 787]], 4))],
  };
}

// the friend whose chart it is, on the right (drawn facing right, then mirrored): a man with short hair and a
// beard, legs crossed, giving a thumbs-up
function owner(p) {
  const torso = p.blob([
    [216, 412], [198, 430], [190, 455], [187, 487], [186, 517], [179, 546], [168, 575], [164, 605], [170, 638],
    [196, 656], [262, 658], [280, 620], [262, 590], [261, 559], [265, 529], [277, 500], [284, 471], [280, 446],
    [262, 419],
  ]);
  const neck = p.member([[236, 420], [246, 371]], [[[0, 23, 22], [1, 20, 19]]], 1);
  const h = head(p, [253.3, 348.1], 93, 4, FACE_M, CROP);
  const thighFar = p.member([[214, 624], [388, 640]], [[[0, 36, 36], [0.5, 30, 30], [1, 23, 22]]], 1);
  const kneeFar = p.circle(388, 640, 22);
  const shinFar = p.member([[388, 644], [372, 803]], [[[0, 21, 21], [0.28, 18, 25], [0.65, 14, 16], [1, 10, 10]]], 1);
  const footFar = p.blob([[358, 796], [382, 800], [406, 811], [428, 820], [439, 829], [435, 836], [390, 836],
    [358, 836], [352, 826], [354, 808]]);
  const thighNear = p.member([[220, 612], [392, 598]], [[[0, 34, 34], [0.5, 29, 28], [1, 23, 22]]], 1);
  const kneeNear = p.circle(394, 600, 22);
  const shinNear = p.member([[394, 602], [428, 752]], [[[0, 21, 21], [0.28, 17, 24], [0.65, 14, 15], [1, 10, 10]]], 1);
  const footNear = p.blob([[418, 746], [440, 749], [452, 764], [465, 781], [472, 795], [466, 802], [452, 796],
    [432, 784], [420, 772]]);
  const upper = p.member([[246, 440], [276, 560]], [[[0, 23, 22], [0.5, 20.5, 19.5], [1, 17, 16]]], 1);
  const elbow = p.circle(276, 560, 17);
  const fore = p.member([[276, 560], [340, 476]], [[[0, 17, 17], [0.4, 17, 16], [1, 12.5, 12.5]]], 1);
  // the fist, its four curled fingers to the front, and the thumb straight up
  const fist = [
    p.blob([[334, 486], [334, 462], [340, 444], [356, 435], [372, 437], [381, 446], [383, 462], [381, 477],
      [372, 488], [352, 492]]),
    ...[[381, 447], [384, 459], [383, 471], [378, 482]].map(([x, y]) => p.circle(x, y, 7.5)),
    p.member([[354, 444], [359, 402]], [[[0, 11, 11], [0.7, 9.5, 9.5], [1, 8.5, 8.5]]], 1),
    p.circle(359, 402, 8.5),
  ];
  return {
    back: [shinFar, footFar],
    body: [torso, neck, ...h.shapes, thighFar, kneeFar, thighNear, kneeNear],
    shin: [shinNear, footNear],
    thigh: [thighNear, kneeNear],
    crease: cut(p.line([[398, 624], [352, 628], [300, 632]], 4.5)),
    arm: [upper, elbow, fore, ...fist],
    shoulder: p.circle(244, 444, 28),
    cuff: cut(p.line([[292, 512], [318, 532]], 4)),
    shoes: [cut(p.line([[360, 791], [386, 795]], 4)), cut(p.line([[415, 744], [437, 740]], 4))],
  };
}

function friend() {
  const L = pen(0, 1);
  const R = pen(1000, -1);
  const a = reader(L);
  const b = owner(R);
  const table = [
    line([[362, 546], [638, 546]], 12),
    line([[500, 552], [500, 812]], 13),
    blob([[490, 806], [510, 806], [524, 820], [540, 829], [540, 836], [460, 836], [460, 829], [476, 820]]),
  ];
  const bubble = [
    blob([[624, 228], [632, 206], [656, 196], [684, 198], [702, 214], [704, 236], [694, 252], [672, 260],
      [646, 260], [628, 250]]),
    poly([[674, 252], [694, 246], [710, 284]]),
  ];
  const tick = cut(line([[648, 230], [660, 242], [682, 216]], 7));
  return [
    chair(L), chair(R),
    table,
    // each sitter: the far leg, then the body in front of the chair and of the far leg
    a.back, front(a.body),
    b.back, front(b.body),
    // his crossed shin passes in front of the far knee: its margin cuts that knee, then his own thigh is restored
    halo(b.shin), b.thigh, b.crease, b.shin,
    front(chartSheet(452, 600, 379, 539)),
    front(cup(452, -1), 12), front(cup(614, 1), 12),
    // the near arms pass in front of the bodies: a margin along them, but the shoulder stays whole
    front(a.arm), a.shoulder, a.cuff,
    front(b.arm), b.shoulder, b.cuff,
    a.shoes, b.shoes,
    bubble, tick,
  ];
}

// ---------------------------------------------------------------------------------------------------------------
// quiet: one woman resting cross-legged on a floor cushion, hands on her knees, her face lifted a little, eyes
// closed; a crescent moon and a few stars; a mug of tea on the floor beside her. She is seen three-quarters,
// turned to the right, her head in profile.

const sparkle = (cx, cy, r) => poly(Array.from({ length: 16 }, (_, i) => {
  const a = rad(-90 + i * 22.5);
  const q = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.2 : r * 0.33;
  return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
}));

function quiet() {
  const p = pen(0, 1);
  const Y = -12; // the whole figure lifted a little off the cushion's front edge
  const up = (pts) => pts.map(([x, y]) => [x, y + Y]);
  const cushion = blob([[262, 814], [296, 797], [390, 787], [500, 785], [610, 787], [704, 797], [738, 814],
    [728, 834], [680, 845], [500, 848], [320, 845], [272, 834]]);
  const torso = blob(up([[462, 452], [434, 463], [414, 476], [403, 492], [401, 510], [405, 529], [414, 548], [416, 596],
    [424, 642], [404, 700], [394, 750], [482, 768], [572, 752], [562, 702], [544, 644], [552, 610], [566, 580],
    [554, 546], [560, 512], [556, 484], [534, 464], [503, 452]]));
  const neck = member(up([[482, 458], [487, 420]]), [[[0, 18, 18], [1, 15.5, 15.5]]], 1);
  const h = head(p, [490, 392 + Y], 108, -6, FACE_W, SLEEK, [[-0.2, -0.56, 0.17]]);
  const eye = cut(line([h.at([0.19, -0.045]), h.at([0.235, -0.025]), h.at([0.285, -0.035])], 3.2));
  const kneeN = circle(374, 800 + Y, 38);
  const kneeF = circle(696, 770 + Y, 31);
  const thighN = member(up([[430, 760], [374, 800]]), [[[0, 44, 42], [1, 38, 36]]], 1);
  const thighF = member(up([[540, 752], [696, 770]]), [[[0, 40, 38], [0.5, 35, 33], [1, 30, 29]]], 1);
  const lap = blob(up([[404, 736], [480, 748], [570, 738], [640, 752], [660, 790], [560, 806], [440, 808], [392, 790]]));
  const shinF = member(up([[696, 778], [440, 812]]), [[[0, 27, 27], [0.5, 22, 21], [1, 15, 15]]], 1);
  const shinN = member(up([[378, 808], [598, 820]]), [[[0, 30, 30], [0.5, 24, 23], [1, 15, 15]]], 1);
  // the crossing foot, sole up, toes out under the far knee
  const footN = blob(up([[592, 806], [612, 802], [636, 798], [660, 794], [676, 798], [682, 810], [672, 822],
    [644, 830], [614, 836], [594, 834]]));
  const upperN = member(up([[412, 497], [362, 624]]), [[[0, 17, 16], [0.5, 15, 14], [1, 12.5, 12.5]]], 1);
  const upperF = member(up([[548, 486], [616, 612]]), [[[0, 17, 16], [0.5, 15, 14], [1, 12.5, 12.5]]], 1);
  const elbowN = circle(362, 624 + Y, 12.5);
  const elbowF = circle(616, 612 + Y, 12.5);
  const foreN = member(up([[362, 624], [362, 744]]), [[[0, 13, 13], [0.35, 13.5, 12.5], [0.85, 9.5, 9.5], [1, 9, 9]]], 1);
  const foreF = member(up([[616, 612], [674, 714]]), [[[0, 13, 13], [0.35, 13.5, 12.5], [0.85, 9.5, 9.5], [1, 9, 9]]], 1);
  // the hands lie on the knees, fingers falling over the kneecaps
  const handN = [
    blob(up([[355, 738], [369, 740], [373, 754], [368, 772], [360, 790], [352, 806], [344, 820], [334, 826],
      [325, 820], [326, 804], [334, 782], [342, 762], [348, 748]])),
    member(up([[366, 760], [374, 784]]), [[[0, 7.5, 7.5], [1, 5.8, 5.8]]], 1),
    circle(374, 784 + Y, 5.8),
  ];
  const handF = [
    blob(up([[666, 706], [680, 704], [694, 714], [708, 730], [722, 746], [734, 762], [740, 776], [734, 784],
      [722, 782], [708, 770], [694, 754], [680, 738], [670, 724]])),
    member(up([[686, 734], [692, 758]]), [[[0, 7.5, 7.5], [1, 5.8, 5.8]]], 1),
    circle(692, 758 + Y, 5.8),
  ];
  const mug = [
    line(ringPts(196, 814, 11, 24), 6),
    blob([[204, 790], [244, 790], [245, 830], [240, 840], [209, 840], [203, 830]]),
  ];
  // the crescent: a disc with a larger part of it taken away
  const moon = [circle(762, 252, 54), cut(circle(785, 236, 47))];
  const stars = [sparkle(622, 212, 20), sparkle(880, 380, 13), sparkle(212, 272, 17), sparkle(332, 190, 11),
    sparkle(905, 205, 9), circle(700, 322, 5), circle(176, 392, 5), circle(850, 300, 4)];
  return [
    moon, stars,
    cushion,
    // the legs on the cushion: the far shin behind, the knees, then the near shin crossing in front, its own knee
    // restored after its margin
    front([thighF, kneeF, shinF, thighN, lap]),
    halo([shinN, footN]), kneeN, shinN, footN,
    // the body and arms in one piece; the arms stand clear of the waist, so no margin is needed there
    torso, neck, ...h.shapes, upperN, upperF, elbowN, elbowF, eye,
    // the hands over the knees
    halo([handN, handF]), foreN, foreF, handN, handF,
    cut(line(up([[446, 463], [468, 482], [494, 487], [516, 478], [530, 465]]), 4)),
    cut(line(up([[350, 726], [374, 728]]), 4)), cut(line(up([[655, 705], [676, 693]]), 4)),
    cut(line(up([[577, 802], [575, 836]]), 4)),
    front(mug),
  ];
}

export const FIGURES = [
  { slug: 'friend', draw: friend },
  { slug: 'quiet', draw: quiet },
];
