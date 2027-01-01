"""AGS seamless pattern tiles (240 x 240), written with colour tokens to src/patterns/.
Usage: python3 src-icons/_tools/patterns.py
Every shape that crosses an edge is repeated on the opposite edge, so the tiles repeat without seams."""
import json, math, random, re
from pathlib import Path

LIB = Path(__file__).resolve().parents[2]
OUT = LIB / 'src' / 'patterns'
GLYPHS = LIB.parent / 'glyphs'
T = 240


def f(v):
    r = round(v, 2)
    return ('%g' % r) if r != 0 else '0'


def glyph_inner(gid):
    s = (GLYPHS / f'{gid}.svg').read_text()
    return re.sub(r'^<svg[^>]*>|</svg>\s*$', '', s.strip())


class Tile:
    def __init__(self):
        self.items = []  # (bbox, svg)

    def add(self, svg, bbox):
        self.items.append((bbox, svg))

    def render(self):
        out = []
        for (x0, y0, x1, y1), svg in self.items:
            for dx in (-T, 0, T):
                for dy in (-T, 0, T):
                    if x1 + dx < 0 or x0 + dx > T or y1 + dy < 0 or y0 + dy > T:
                        continue
                    out.append(svg if dx == 0 and dy == 0 else f'<g transform="translate({dx} {dy})">{svg}</g>')
        return ('<svg viewBox="0 0 240 240" fill="none" stroke-linecap="round" stroke-linejoin="round">\n'
                + '\n'.join(out) + '\n</svg>\n')


def tdist(a, b):
    dx = abs(a[0] - b[0]) % T; dy = abs(a[1] - b[1]) % T
    return math.hypot(min(dx, T - dx), min(dy, T - dy))


def dot(t, x, y, r, tok='#K#'):
    t.add(f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{tok}"/>', (x - r, y - r, x + r, y + r))


def plus(t, x, y, h=4, w=1.5):
    t.add(f'<path d="M{f(x)} {f(y - h)}v{f(2 * h)}M{f(x - h)} {f(y)}h{f(2 * h)}" stroke="#K#" stroke-width="{w}"/>',
          (x - h - 1, y - h - 1, x + h + 1, y + h + 1))


def sprinkle(t, taken, rng, n_dots, n_plus, clear):
    """Small sky dots (r 1.4-1.8) and tiny plus marks in the free space."""
    pts = []
    tries = 0
    while len(pts) < n_dots + n_plus and tries < 20000:
        tries += 1
        p = (rng.uniform(0, T), rng.uniform(0, T))
        if all(tdist(p, q) > clear + rq for q, rq in taken) and all(tdist(p, q) > 22 for q in pts):
            pts.append(p)
    for i, (x, y) in enumerate(pts):
        if i < n_plus:
            plus(t, x, y)
        else:
            dot(t, x, y, rng.choice([1.4, 1.6, 1.8]))


# ---------------------------------------------------------------- glyph-scatter
def glyph_scatter():
    rng = random.Random(7)
    t = Tile()
    signs = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
    planets = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
    # a skewed lattice that closes on the 240 tile: (48, 0) and (19.2, 48); 25 slots
    slots = [((i * 48 + j * 19.2 + 24) % T, j * 48 + 24) for j in range(5) for i in range(5)]
    order = []
    s_i = p_i = 0
    for k in range(25):  # interleave signs and planets so neighbours differ
        if k in (6, 13, 22):
            order.append(None)  # three open slots for sky marks
        elif (k % 2 == 0 and s_i < 12) or p_i >= 10:
            order.append('sign-' + signs[s_i]); s_i += 1
        else:
            order.append('planet-' + planets[p_i]); p_i += 1
    badges = {2: '#A#', 9: '#B#', 15: '#C#', 19: '#A#', 24: '#B#', 11: '#C#'}
    taken = []
    for k, ((x, y), gid) in enumerate(zip(slots, order)):
        x += rng.uniform(-8, 8); y += rng.uniform(-11, 11)
        if gid is None:
            plus(t, x, y, 4.5)
            taken.append(((x, y), 6))
            continue
        inner = glyph_inner(gid)
        if k in badges:
            r, s = 15, 0.72
            body = (f'<circle cx="{f(x)}" cy="{f(y)}" r="{r}" fill="{badges[k]}" stroke="#K#" stroke-width="1.75"/>'
                    f'<g transform="translate({f(x - 12 * s)} {f(y - 12 * s)}) scale({s})" stroke="#K#" stroke-width="{f(1.6 / s)}">{inner}</g>')
            t.add(body, (x - r - 1, y - r - 1, x + r + 1, y + r + 1))
            taken.append(((x, y), r))
        else:
            s = 0.92
            body = f'<g transform="translate({f(x - 12 * s)} {f(y - 12 * s)}) scale({s})" stroke="#K#" stroke-width="{f(1.75 / s)}">{inner}</g>'
            t.add(body, (x - 13, y - 13, x + 13, y + 13))
            taken.append(((x, y), 12))
    sprinkle(t, taken, rng, n_dots=16, n_plus=0, clear=7)
    return t


# ---------------------------------------------------------------- orbits
def orbit_arcs(cx, cy, r, gaps):
    """A circle broken by gaps (centre angle, half-width), both in degrees; None when there are no gaps."""
    if not gaps:
        return None
    gaps = sorted(((a % 360), w) for a, w in gaps)
    d = ''
    for i, (a, w) in enumerate(gaps):
        b, bw = gaps[(i + 1) % len(gaps)]
        a0, a1 = a + w, b - bw + (360 if i == len(gaps) - 1 else 0)
        if a1 - a0 < 2:
            continue
        p0 = (cx + r * math.cos(math.radians(a0)), cy + r * math.sin(math.radians(a0)))
        p1 = (cx + r * math.cos(math.radians(a1)), cy + r * math.sin(math.radians(a1)))
        d += f'M{f(p0[0])} {f(p0[1])}A{f(r)} {f(r)} 0 {1 if a1 - a0 > 180 else 0} 1 {f(p1[0])} {f(p1[1])}'
    return d


def orbit_system(t, cx, cy, radii, sun_r, sun_tok, planets, rings=()):
    reach = max(radii) + 8
    parts = []
    for r in radii:
        gaps = [(deg, math.degrees(((pr * 2.1 if (orbit, deg) in rings else pr) + 3.2) / r)) for (orbit, deg, pr, tok) in planets if orbit == r]
        d = orbit_arcs(cx, cy, r, gaps)
        parts.append(f'<path d="{d}" stroke="#K#" stroke-width="1.5"/>' if d else f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" stroke="#K#" stroke-width="1.5"/>')
    parts.append(f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(sun_r)}" fill="{sun_tok}" stroke="#K#" stroke-width="2"/>')
    for (orbit, deg, pr, tok) in planets:
        px = cx + orbit * math.cos(math.radians(deg)); py = cy + orbit * math.sin(math.radians(deg))
        if (orbit, deg) in rings:
            parts.append(f'<ellipse cx="{f(px)}" cy="{f(py)}" rx="{f(pr * 2.1)}" ry="{f(pr * 0.7)}" transform="rotate(-18 {f(px)} {f(py)})" fill="#W#" stroke="#K#" stroke-width="1.5"/>')
        parts.append(f'<circle cx="{f(px)}" cy="{f(py)}" r="{f(pr)}" fill="{tok}" stroke="#K#" stroke-width="1.75"/>')
        if (orbit, deg) in rings:  # front half of the ring passes over the planet
            a = math.radians(-18)
            ex, ey = pr * 2.1, pr * 0.7
            p0 = (px - ex * math.cos(a), py - ex * math.sin(a)); p1 = (px + ex * math.cos(a), py + ex * math.sin(a))
            parts.append(f'<path d="M{f(p0[0])} {f(p0[1])}A{f(ex)} {f(ey)} -18 0 0 {f(p1[0])} {f(p1[1])}" stroke="#K#" stroke-width="1.5"/>')
    t.add(''.join(parts), (cx - reach, cy - reach, cx + reach, cy + reach))


def orbits():
    rng = random.Random(11)
    t = Tile()
    # two large systems on a diagonal lattice (centre and corner), two small ones at the edge midpoints
    orbit_system(t, 120, 120, [26, 44, 62, 78], 9, '#A#',
                 [(26, -40, 4.5, '#C#'), (44, 150, 5.5, '#B#'), (62, 35, 4, '#D#'), (78, 230, 6, '#C#'), (78, 95, 3.5, '#W#')],
                 rings={(44, 150)})
    orbit_system(t, 0, 0, [26, 44, 62, 78], 9, '#A#',
                 [(26, 120, 4.5, '#B#'), (44, 20, 5, '#C#'), (62, 75, 4, '#W#'), (78, 160, 5.5, '#D#'), (78, 300, 4, '#B#')],
                 rings=set())
    orbit_system(t, 120, 0, [14, 26], 5.5, '#B#', [(26, 200, 3.5, '#W#'), (14, 40, 2.8, '#C#')])
    orbit_system(t, 0, 120, [14, 26], 5.5, '#C#', [(26, 330, 3.5, '#A#'), (14, 160, 2.8, '#W#')])
    taken = [((120, 120), 86), ((0, 0), 86), ((240, 0), 86), ((0, 240), 86), ((240, 240), 86),
             ((120, 0), 34), ((120, 240), 34), ((0, 120), 34), ((240, 120), 34)]
    sprinkle(t, taken, rng, n_dots=6, n_plus=2, clear=5)
    return t


# ---------------------------------------------------------------- constellations
# Stylised zodiac figures from real star positions (x = -RA*cos(dec), y = -dec), in degrees.
CONST = {
    'leo': {'stars': {'Regulus': (7.6, 6.0), 'eta': (7.84, 1.2), 'gamma': (4.75, -1.8), 'zeta': (5.46, -5.4), 'mu': (11.16, -8.0),
                      'eps': (12.8, -5.8), 'delta': (-8.08, -2.5), 'theta': (-8.08, 2.6), 'beta': (-16.4, 3.4)},
            'lines': [['Regulus', 'eta', 'gamma', 'zeta', 'mu', 'eps'], ['gamma', 'delta', 'beta', 'theta', 'Regulus'], ['delta', 'theta']],
            'alpha': 'Regulus'},
    'scorpius': {'stars': {'beta': (9.21, -11.2), 'delta': (10.28, -8.38), 'pi': (10.5, -4.88), 'Antares': (4.07, -4.57),
                           'tau': (2.57, -2.78), 'eps': (-0.43, 3.3), 'mu': (-0.86, 7.05), 'zeta': (-1.5, 11.37), 'eta': (-5.14, 12.23),
                           'theta': (-10.5, 12.0), 'iota': (-12.86, 9.13), 'lambda': (-9.86, 6.1)},
                 'lines': [['beta', 'delta', 'pi'], ['delta', 'Antares', 'tau', 'eps', 'mu', 'zeta', 'eta', 'theta', 'iota', 'lambda']],
                 'alpha': 'Antares'},
    'gemini': {'stars': {'Castor': (-7.08, -7.9), 'Pollux': (-9.36, -4.0), 'tau': (-1.6, -6.25), 'eps': (4.56, -1.1), 'mu': (9.36, 1.5),
                         'ups': (-7.3, -2.9), 'delta': (-3.65, 2.0), 'zeta': (0, 3.4), 'gamma': (5.93, 7.6),
                         'theta': (2.51, -10.0), 'kappa': (-9.13, -0.4)},
               'lines': [['Castor', 'tau', 'eps', 'mu'], ['tau', 'theta'], ['Pollux', 'ups', 'delta', 'zeta', 'gamma'], ['ups', 'kappa'], ['Castor', 'Pollux']],
               'alpha': 'Pollux'},
    'aries': {'stars': {'n41': (-6.93, -4.77), 'Hamal': (3.0, -0.97), 'beta': (5.77, 1.7), 'gamma': (6.0, 3.2)},
              'lines': [['n41', 'Hamal', 'beta', 'gamma']], 'alpha': 'Hamal'},
    'cancer': {'stars': {'beta': (5.44, 9.8), 'delta': (-1.18, 0.85), 'gamma': (-0.71, -2.47), 'iota': (-1.66, -9.77), 'alpha': (-4.26, 7.15)},
               'lines': [['beta', 'delta', 'gamma', 'iota'], ['delta', 'alpha']], 'alpha': 'beta'},
    'libra': {'stars': {'alpha': (5.9, -2.98), 'beta': (-0.24, -9.6), 'gamma': (-4.73, -4.2), 'sigma': (2.84, 6.3), 'ups': (-4.97, 9.1)},
              'lines': [['alpha', 'beta', 'gamma', 'alpha'], ['alpha', 'sigma'], ['gamma', 'ups']], 'alpha': 'beta'},
}


def constellation(t, name, cx, cy, scale, rot=0):
    """Draw one figure with its bounding box centred on (cx, cy). Lines stop short of each star."""
    c = CONST[name]
    a = math.radians(rot)
    raw = {k: (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a)) for k, (x, y) in c['stars'].items()}
    mx = (min(p[0] for p in raw.values()) + max(p[0] for p in raw.values())) / 2
    my = (min(p[1] for p in raw.values()) + max(p[1] for p in raw.values())) / 2
    pos = {k: (cx + scale * (x - mx), cy + scale * (y - my)) for k, (x, y) in raw.items()}
    parts = []
    for chain in c['lines']:
        for s0, s1 in zip(chain, chain[1:]):
            g0 = 5.2 if s0 == c['alpha'] else 3.4
            g1 = 5.2 if s1 == c['alpha'] else 3.4
            (x0, y0), (x1, y1) = pos[s0], pos[s1]
            L = math.hypot(x1 - x0, y1 - y0)
            if L < g0 + g1 + 3:
                continue
            ux, uy = (x1 - x0) / L, (y1 - y0) / L
            parts.append(f'M{f(x0 + ux * g0)} {f(y0 + uy * g0)}L{f(x1 - ux * g1)} {f(y1 - uy * g1)}')
    svg = f'<path d="{"".join(parts)}" stroke="#K#" stroke-width="1.5"/>'
    for k, (x, y) in pos.items():
        if k == c['alpha']:  # the brightest star: a tiny plus mark (red for Antares)
            tok = '#R#' if k == 'Antares' else '#K#'
            svg += f'<path d="M{f(x)} {f(y - 3.4)}v6.8M{f(x - 3.4)} {f(y)}h6.8" stroke="{tok}" stroke-width="1.75"/>'
        else:
            svg += f'<circle cx="{f(x)}" cy="{f(y)}" r="1.7" fill="#K#"/>'
    xs = [p[0] for p in pos.values()]; ys = [p[1] for p in pos.values()]
    t.add(svg, (min(xs) - 5, min(ys) - 5, max(xs) + 5, max(ys) + 5))
    return [((x, y), 7) for x, y in pos.values()], (min(xs), min(ys), max(xs), max(ys))


def planet(t, x, y, r, tok, ring=False):
    svg = ''
    if ring:
        svg += f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(r * 2.1)}" ry="{f(r * 0.7)}" transform="rotate(-18 {f(x)} {f(y)})" fill="#W#" stroke="#K#" stroke-width="1.5"/>'
    svg += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(r)}" fill="{tok}" stroke="#K#" stroke-width="1.75"/>'
    if ring:
        a = math.radians(-18); ex, ey = r * 2.1, r * 0.7
        p0 = (x - ex * math.cos(a), y - ex * math.sin(a)); p1 = (x + ex * math.cos(a), y + ex * math.sin(a))
        svg += f'<path d="M{f(p0[0])} {f(p0[1])}A{f(ex)} {f(ey)} -18 0 0 {f(p1[0])} {f(p1[1])}" stroke="#K#" stroke-width="1.5"/>'
    e = r * 2.2 if ring else r + 1
    t.add(svg, (x - e, y - e, x + e, y + e))
    return ((x, y), e + 2)


def constellations():
    rng = random.Random(5)
    t = Tile()
    taken = []
    layout = [('leo', 76, 40, 3.6, 0), ('gemini', 192, 50, 3.6, 0), ('scorpius', 196, 172, 3.7, 0),
              ('aries', 52, 118, 3.6, 0), ('cancer', 118, 122, 3.0, 0), ('libra', 62, 204, 3.3, 0)]
    for name, cx, cy, s, rot in layout:
        pts, _ = constellation(t, name, cx, cy, s, rot)
        taken += pts
    taken.append(planet(t, 124, 202, 6, '#A#', ring=True))
    taken.append(planet(t, 150, 96, 4.5, '#C#'))
    taken.append(planet(t, 16, 160, 3.5, '#B#'))
    sprinkle(t, taken, rng, n_dots=24, n_plus=3, clear=9)
    return t


META = {
    'glyph-scatter': {'title': 'Glyph scatter', 'caption': 'The twelve sign glyphs and ten planet glyphs of the AGS glyph set, scattered over a seamless tile, some on small glyph badges: the alphabet the grammar is written in.', 'symbol': None, 'role': 'scene'},
    'orbits': {'title': 'Orbits', 'caption': 'Concentric orbits with small planets around two suns, on a seamless tile: the planets, the verbs of the grammar, each on its own path.', 'symbol': None, 'role': 'scene'},
    'constellations': {'title': 'Constellations', 'caption': 'Stylised zodiac constellations (Leo, Scorpius, Gemini, Aries, Cancer, Libra) as dots joined by thin lines, with three planets wandering between them; Antares is the red star. A seamless tile.', 'symbol': None, 'role': 'scene'},
}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in [('glyph-scatter', glyph_scatter), ('orbits', orbits), ('constellations', constellations)]:
        (OUT / f'{name}.svg').write_text(fn().render())
    (OUT / '_meta.json').write_text(json.dumps(META, indent=1, ensure_ascii=False) + '\n')
    print('patterns:', ', '.join(sorted(p.stem for p in OUT.glob('*.svg'))))
