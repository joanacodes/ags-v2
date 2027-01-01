"""AGS stickers, redrawn thin: badge with a 2.5 ink outline, a ~5-unit cream die-cut edge, outlined words, one astro mark.
Usage: python3 src-icons/_tools/stickers.py   (writes src/stickers/*.svg and _meta.json; needs shapely)"""
import json, math, re, subprocess
from pathlib import Path
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union
from shapely import affinity

LIB = Path(__file__).resolve().parents[2]
OUT = LIB / 'src' / 'stickers'
GLYPHS = LIB.parent / 'glyphs'
INK = 2.5          # badge outline
DIE = INK / 2 + 5  # die-cut reaches 5 units beyond the outer edge of the ink


def f(v):
    r = round(v, 2)
    return ('%g' % r) if r != 0 else '0'


def d_of(geom):
    """Path data for a polygon (exterior only)."""
    g = geom.simplify(0.04)
    pts = list(g.exterior.coords)[:-1]
    return 'M' + 'L'.join(f'{f(x)} {f(y)}' for x, y in pts) + 'Z'


def words(text, size, x, y):
    out = subprocess.run(['python3', str(LIB / 'tools' / 'textpath.py'), text, '--size', str(size), '--center', '--x', str(x), '--y', str(y)],
                         capture_output=True, text=True, check=True).stdout
    return re.search(r'd="([^"]*)"', out).group(1)


def glyph(gid, cx, cy, s, sw=2.0):
    inner = re.sub(r'^<svg[^>]*>|</svg>\s*$', '', (GLYPHS / f'{gid}.svg').read_text().strip())
    return f'<g transform="translate({f(cx - 12 * s)} {f(cy - 12 * s)}) scale({f(s)})" stroke="#K#" stroke-width="{f(sw / s)}">{inner}</g>'


def sticker(shape, fill, content, extra_cut=None, rotate=0):
    """shape: shapely polygon of the badge outline (centre line of the ink). extra_cut: shapes that also get the die-cut."""
    cut = unary_union([shape] + (extra_cut or [])).buffer(DIE, join_style='round', quad_segs=24)
    parts = [f'<path d="{d_of(cut)}" fill="#W#"/>',
             f'<path d="{d_of(shape)}" fill="{fill}" stroke="#K#" stroke-width="{INK}"/>'] + content
    body = '\n  '.join(parts)
    if rotate:
        body = f'<g transform="rotate({rotate} 120 120)">\n  {body}\n  </g>'
    return f'<svg viewBox="0 0 240 240" fill="none" stroke-linecap="round" stroke-linejoin="round">\n  {body}\n</svg>\n', cut


def polar(fn, n=720, cx=120, cy=120):
    return Polygon([(cx + fn(t) * math.cos(t), cy + fn(t) * math.sin(t)) for t in (2 * math.pi * i / n for i in range(n))])


def ink_text(d):
    return f'<path d="{d}" fill="#K#"/>'


def wheel(cx, cy, r):
    ticks = ''
    for i in range(12):
        a = math.radians(-90 + 30 * i); r1 = r * (0.55 if i % 3 == 0 else 0.74)
        ticks += f'M{f(cx + r1 * math.cos(a))} {f(cy + r1 * math.sin(a))}L{f(cx + r * math.cos(a))} {f(cy + r * math.sin(a))}'
    return (f'<circle cx="{f(cx)}" cy="{f(cy)}" r="{f(r)}" fill="#W#" stroke="#K#" stroke-width="2"/>'
            f'<path d="{ticks}" stroke="#K#" stroke-width="1.5"/>')


# ------------------------------------------------------------------ the six stickers
def parsed():
    shape = polar(lambda t: 82 + 4.2 * math.cos(12 * t))           # twelve scallops: the twelve houses
    content = [f'<circle cx="120" cy="120" r="69" stroke="#K#" stroke-width="1.5"/>',
               glyph('planet-mercury', 120, 87, 1.15),
               ink_text(words('Parsed', 31, 120, 147))]
    return sticker(shape, '#A#', content)


def practised():
    shape = Point(120, 120).buffer(84, quad_segs=64)
    content = [f'<circle cx="120" cy="120" r="73" stroke="#K#" stroke-width="1.5"/>',
               wheel(120, 84, 14),
               ink_text(words('Practised', 25, 120, 137)),
               ink_text(words('on a real person', 12.5, 120, 158))]
    return sticker(shape, '#C#', content)


def level_a1():
    pts = [(54, 42), (186, 42), (186, 118)]
    for i in range(1, 25):  # right flank curves to the point
        t = i / 24; x = (1 - t) ** 2 * 186 + 2 * (1 - t) * t * 186 + t * t * 120; y = (1 - t) ** 2 * 118 + 2 * (1 - t) * t * 178 + t * t * 212
        pts.append((x, y))
    left = [(240 - x, y) for x, y in reversed(pts[2:-1])]
    raw = Polygon(pts + left + [(54, 118)])
    shape = raw.buffer(-9, join_style='round', quad_segs=16).buffer(9, join_style='round', quad_segs=16)
    inner = shape.buffer(-11, join_style='round', quad_segs=16)
    content = [f'<path d="{d_of(inner)}" stroke="#K#" stroke-width="1.5"/>',
               ink_text(words('Level', 24, 120, 90)),
               ink_text(words('A1', 70, 120, 152)),
               glyph('sign-aries', 120, 178, 0.95)]
    return sticker(shape, '#B#', content)


def red_pen():
    card = box(36, 58, 204, 182).buffer(-10, join_style='round').buffer(10, join_style='round', quad_segs=16)
    # an editor's wavy underline under "pen"
    wave = 'M86 162' + ''.join(f'q{f(4.5)} {f(-5 if i % 2 == 0 else 5)} 9 0' for i in range(8))
    content = [ink_text(words('Red', 46, 112, 112)),
               ink_text(words('pen', 46, 120, 150)),
               f'<path d="{wave}" stroke="#R#" stroke-width="3"/>',
               glyph('planet-saturn', 177, 84, 1.05)]
    return sticker(card, '#W#', content, rotate=-6)


def hot_take():
    pts = []
    for i in range(24):
        r = 94 if i % 2 == 0 else 74
        a = math.radians(-90 + 15 * i)
        pts.append((120 + r * math.cos(a), 120 + r * math.sin(a)))
    raw = Polygon(pts)
    shape = raw.buffer(-4, join_style='round', quad_segs=12).buffer(4, join_style='round', quad_segs=12)
    shape = shape.buffer(3, join_style='round', quad_segs=12).buffer(-3, join_style='round', quad_segs=12)
    content = [glyph('planet-mars', 120, 77, 1.1),
               ink_text(words('Hot', 40, 120, 126)),
               ink_text(words('take', 40, 120, 160))]
    return sticker(shape, '#B#', content)


def field_notes():
    cover = box(52, 50, 188, 196).buffer(-8, join_style='round').buffer(8, join_style='round', quad_segs=16)
    rings, ring_svg = [], []
    for i in range(6):
        x = 70 + i * 20
        r = box(x - 3.5, 38, x + 3.5, 62).buffer(-3.4, join_style='round').buffer(3.4, join_style='round', quad_segs=12)
        rings.append(r)
        ring_svg.append(f'<rect x="{f(x - 3.5)}" y="38" width="7" height="24" rx="3.5" fill="#W#" stroke="#K#" stroke-width="2"/>')
    content = ring_svg + [glyph('planet-moon', 120, 93, 1.1),
                          ink_text(words('Field', 38, 120, 145)),
                          ink_text(words('notes', 38, 120, 178))]
    return sticker(cover, '#C#', content, extra_cut=rings, rotate=4)


META = {
    'parsed': {'title': 'Parsed', 'caption': 'A twelve-scalloped seal stamped "Parsed", with the Mercury glyph: Mercury processes information and creates meaning, which is what parsing a placement does.', 'symbol': 'planet-mercury', 'role': 'scene'},
    'practised': {'title': 'Practised on a real person', 'caption': 'A round stamp for homework done on a real chart, with consent: a small chart wheel above "Practised on a real person".', 'symbol': None, 'role': 'scene'},
    'level-a1': {'title': 'Level A1', 'caption': 'A shield for the first level of the AGS ladder (A1, one term), marked with Aries, the first sign of the zodiac.', 'symbol': 'sign-aries', 'role': 'scene'},
    'red-pen': {'title': 'Red pen', 'caption': 'A paper card for Red Pen corrections, underlined in red, with the Saturn glyph: Saturn establishes structure, as the red pen restores the grammar of a sentence.', 'symbol': 'planet-saturn', 'role': 'scene'},
    'hot-take': {'title': 'Hot take', 'caption': 'A burst for a confident one-line opinion, with the Mars glyph: Mars initiates assertion, a take that opens the argument.', 'symbol': 'planet-mars', 'role': 'scene'},
    'field-notes': {'title': 'Field notes', 'caption': 'A ringed notebook for Field Notes, tests published with their misses, with the Moon glyph from the first test: can people spot their own Moon, blind?', 'symbol': 'planet-moon', 'role': 'scene'},
}

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in [('parsed', parsed), ('practised', practised), ('level-a1', level_a1), ('red-pen', red_pen), ('hot-take', hot_take), ('field-notes', field_notes)]:
        svg, cut = fn()
        (OUT / f'{name}.svg').write_text(svg)
        x0, y0, x1, y1 = cut.bounds
        print(f'{name:12s} die-cut bounds {x0:6.1f} {y0:6.1f} {x1:6.1f} {y1:6.1f}  ({len(svg) // 1024} KB)')
    (OUT / '_meta.json').write_text(json.dumps(META, indent=1, ensure_ascii=False) + '\n')
