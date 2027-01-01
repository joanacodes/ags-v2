"""The AGS logo family, decided on 1 January 2027 (AGS tests, rounds 3 to 5).

Four logos, each used alone: the seal, the footnote, the name and the brackets.
Versions, on three grounds: on lilac and reversed (lilac on oxblood), each with a green or a beige accent.
The accent is the seal's thin circle, a highlight behind Grammar and the brackets' dot.
On beige (added the same day), all four colours: oxblood letters, one colour leads and fills (the seal's
centre, the highlights behind Astrology and System, the brackets' centre) and the other is the accent.
The footnote stays two-colour, so it has three versions, one per ground.

Writes the final files to ../marks/family/: every SVG with its letters drawn as shapes, so it shows
the same everywhere without the font, plus family.json for the kit. With --live it also writes the
same logos with live text (the font by name) to ../.build/logo-live/, to compare against.

Needs tools/fonts/Bricolage.font: Bricolage Grotesque, the variable font (Google Fonts, SIL Open Font
License). See tools/README.md."""
import io, json, math, os, sys
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.dirname(HERE) + '/'
OUT = D + 'marks/family/'
LIL, INK, CH, BEIGE = '#C4BBFE', '#340404', '#D7DC38', '#FFF3E7'

# ---------- the font, shaped by HarfBuzz and drawn at the requested axes ----------
_ttf = TTFont(HERE + '/fonts/Bricolage.font'); _ttf.flavor = None
_buf = io.BytesIO(); _ttf.save(_buf)
FACE = hb.Face(_buf.getvalue()); UPEM = FACE.upem

def _font(wght, opsz, wdth=100):
    f = hb.Font(FACE); f.set_variations({'wght': wght, 'opsz': opsz, 'wdth': wdth}); return f

def shape(text, wght, opsz, ls_em):
    """glyphs with their pen positions in font units; letter-spacing after every glyph, as browsers do"""
    f = _font(wght, opsz); b = hb.Buffer(); b.add_str(text); b.guess_segment_properties()
    feats = {'liga': False, 'clig': False} if ls_em else {}
    hb.shape(f, b, feats)
    x, out = 0, []
    for info, pos in zip(b.glyph_infos, b.glyph_positions):
        adv = pos.x_advance + ls_em * UPEM
        out.append((info.codepoint, x + pos.x_offset, pos.y_offset, adv))
        x += adv
    return f, out, x

def _glyph_path(f, gid, transform):
    pen = SVGPathPen(None); f.draw_glyph_with_pen(gid, TransformPen(pen, transform)); return pen.getCommands()

def text_run(text, x, y, size, wght, opsz, ls, anchor, fill, live):
    if live:
        a = {'start': '', 'middle': ' text-anchor="middle"'}[anchor]
        return (f'<text x="{x}" y="{y}" font-family="\'Bricolage Grotesque\',sans-serif" font-weight="{wght}" font-size="{size}" fill="{fill}"{a} '
                f'style="font-variation-settings:\'opsz\' {opsz};letter-spacing:{ls}em">{text}</text>')
    f, glyphs, total = shape(text, wght, opsz, ls); k = size / UPEM
    x0 = x - (total * k / 2 if anchor == 'middle' else 0)
    d = ''.join(_glyph_path(f, g, (k, 0, 0, -k, x0 + gx * k, y - gy * k)) for g, gx, gy, _ in glyphs)
    return f'<path d="{d}" fill="{fill}"/>'

def text_on_circle(text, cx, cy, r, start_deg, clockwise, size, wght, opsz, ls, fill, live, pid):
    """text centred halfway along a full circle that starts at start_deg (screen degrees, 0 = right, 90 = down)"""
    if live:
        sx, sy = cx + r * math.cos(math.radians(start_deg)), cy + r * math.sin(math.radians(start_deg))
        ox, oy = 2 * cx - sx, 2 * cy - sy; sweep = 1 if clockwise else 0
        return (f'<defs><path id="{pid}" d="M{sx:g} {sy:g}A{r} {r} 0 1 {sweep} {ox:g} {oy:g}A{r} {r} 0 1 {sweep} {sx:g} {sy:g}"/></defs>'
                f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="{wght}" font-size="{size}" fill="{fill}" style="letter-spacing:{ls}em">'
                f'<textPath href="#{pid}" startOffset="50%" text-anchor="middle">{text}</textPath></text>')
    f, glyphs, total = shape(text, wght, opsz, ls); k = size / UPEM
    L = 2 * math.pi * r; s0 = L / 2 - total * k / 2; dirn = 1 if clockwise else -1; d = ''
    for g, gx, gy, adv in glyphs:
        s = s0 + (gx + adv / 2) * k                      # each glyph sits on the circle at its middle
        phi = math.radians(start_deg) + dirn * s / r
        px, py = cx + r * math.cos(phi), cy + r * math.sin(phi)
        tx, ty = -dirn * math.sin(phi), dirn * math.cos(phi)   # the way the text runs
        # glyph space (font units, y up) -> page: along the tangent, with the glyph's up pointing away from the text's right-hand side
        ox = -adv / 2 * k
        m = (tx * k, ty * k, ty * k, -tx * k, px + tx * ox - ty * (-gy * k), py + ty * ox + tx * (-gy * k))
        d += _glyph_path(f, g, m)
    return f'<path d="{d}" fill="{fill}"/>'

# ---------- the star: the balanced twinkle ----------
BALANCED = [(-90 + i * 90, 142, 27) for i in range(4)] + [(-45 + i * 90, 104, 21) for i in range(4)]
def star(cx, cy, size, fill):
    f = size / 142; soft = 7 * f; out = []
    for a, R, hw in BALANCED:
        t = math.radians(a); dx, dy = math.cos(t), math.sin(t); px, py = -dy, dx
        pts = [(cx + px * hw * f, cy + py * hw * f), (cx + dx * R * f, cy + dy * R * f), (cx - px * hw * f, cy - py * hw * f), (cx - dx * hw * f * .6, cy - dy * hw * f * .6)]
        out.append('<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'Z" fill="{fill}" stroke="{fill}" stroke-width="{soft:.1f}" stroke-linejoin="round"/>')
    return ''.join(out)

def svg(inner, bg, label):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400" role="img" aria-label="{label}">'
            f'<title>{label}</title><circle cx="200" cy="200" r="200" fill="{bg}"/>{inner}</svg>\n')

# ---------- the four logos ----------
def seal(ink, bg, acc, live, pid, lead=None):
    disc = f'<circle cx="200" cy="200" r="114" fill="{lead}"/>' if lead else ''   # on beige: the leading colour fills the centre
    t = text_on_circle('ASTROLOGY · GRAMMAR', 200, 200, 136, 90, True, 29, 700, 29, .12, ink, live, pid + 'T')
    b = text_on_circle('SYSTEM', 200, 200, 157, -90, False, 29, 700, 29, .12, ink, live, pid + 'B')
    return (f'{disc}<circle cx="200" cy="200" r="121" fill="none" stroke="{acc}" stroke-width="3"/>{t}{b}'
            + star(54, 200, 13, ink) + star(346, 200, 13, ink) + text_run('AGS', 200, 236, 102, 800, 12, -.03, 'middle', ink, live))

def footnote(ink, live):
    fs = 112; wA = 1.991 * fs; x0 = 200 - (wA + 40) / 2
    lines = ''.join(text_run(w, 141, y, 30, 800, 24, -.02, 'start', ink, live) for w, y in (('Astrology', 258), ('Grammar', 290), ('System', 322)))
    return text_run('AGS', round(x0, 1), 206, fs, 800, 12, -.03, 'start', ink, live) + star(x0 + wA + 24, 116, 24, ink) + star(127, 248, 10, ink) + lines

def name(ink, acc, live, lead=None):
    band = f'<rect x="40" y="181" width="320" height="58" rx="10" fill="{acc}"/>'
    if lead:   # on beige: Astrology and System get the leading colour, Grammar the accent, like highlighter strokes
        band = f'<rect x="36" y="109" width="328" height="58" rx="10" fill="{lead}"/>' + band + f'<rect x="70" y="253" width="260" height="58" rx="10" fill="{lead}"/>'
    return band + ''.join(text_run(w, 200, y, 68, 800, 24, -.02, 'middle', c, live) for w, y, c in (('Astrology', 152.5, ink), ('Grammar', 224.5, INK), ('System', 296.5, ink)))

def brackets(ink, bg, acc, lead=None):
    t, b, l, r = 105, 295, 82, 318
    hole = f'<circle cx="200" cy="200" r="41" fill="{lead}"/>' if lead else ''   # on beige: the leading colour fills the ring
    rim = f' stroke="{INK}" stroke-width="4"' if bg != INK else ''   # on light grounds the dot gets an oxblood rim
    return (f'<path d="M126 {t}H{l}V{b}H126" fill="none" stroke="{ink}" stroke-width="30"/><path d="M274 {t}H{r}V{b}H274" fill="none" stroke="{ink}" stroke-width="30"/>'
            f'{hole}<circle cx="200" cy="200" r="50" fill="none" stroke="{ink}" stroke-width="20"/><circle cx="200" cy="200" r="19" fill="{acc}"{rim}/>')

# (id, title, letters, ground, accent, leading colour on beige)
VERSIONS = [('lilac-green', 'On lilac, green', INK, LIL, CH, None), ('lilac-beige', 'On lilac, beige', INK, LIL, BEIGE, None),
            ('beige-lilac', 'On beige, lilac and green', INK, BEIGE, CH, LIL), ('beige-green', 'On beige, green and lilac', INK, BEIGE, LIL, CH),
            ('reversed-green', 'Reversed, green', LIL, INK, CH, None), ('reversed-beige', 'Reversed, beige', LIL, INK, BEIGE, None)]
GROUND = {LIL: 'lilac', BEIGE: 'beige', INK: 'reversed'}
LOGOS = [('seal', 'The seal', 'Profile pictures everywhere: the full name is always in it.'),
         ('footnote', 'The footnote', 'The corner of posts and carousels, the watermark on videos, the email sign-off.'),
         ('name', 'The name', 'The website header, the YouTube banner, the newsletter, covers.'),
         ('brackets', 'The brackets', 'Video thumbnails, the Parse this series, stickers.')]

def family(live=False):
    files, grid = {}, []
    for vid, vtitle, ink, bg, acc, lead in VERSIONS:
        row = []
        for lid, ltitle, _ in LOGOS:
            fvid = GROUND[bg] if lid == 'footnote' else vid   # the footnote has no accent
            fname = f'ags-logo-{lid}-{fvid}.svg'
            if fname not in files:
                inner = {'seal': lambda: seal(ink, bg, acc, live, f'{lid}{fvid}'.replace('-', ''), lead), 'footnote': lambda: footnote(ink, live),
                         'name': lambda: name(ink, acc, live, lead), 'brackets': lambda: brackets(ink, bg, acc, lead)}[lid]()
                files[fname] = svg(inner, bg, f'AGS, {ltitle.lower()}, {vtitle.lower()}' if lid != 'footnote' else f'AGS, the footnote, {"reversed" if bg == INK else "on " + GROUND[bg]}')
            row.append(fname)
        grid.append(dict(id=vid, title=vtitle, ground=GROUND[bg], files=row))
    return files, grid

if __name__ == '__main__':
    files, grid = family()
    os.makedirs(OUT, exist_ok=True)
    for n, s in files.items():
        open(OUT + n, 'w', encoding='utf-8').write(s)
    json.dump(dict(versions=grid, logos=[dict(id=i, title=t, role=r) for i, t, r in LOGOS]), open(OUT + 'family.json', 'w'), ensure_ascii=False, indent=1)
    print(len(files), 'logo files in', OUT)
    if '--live' in sys.argv:
        lf, _ = family(live=True); lo = D + '.build/logo-live/'; os.makedirs(lo, exist_ok=True)
        for n, s in lf.items():
            open(lo + n, 'w', encoding='utf-8').write(s)
        print(len(lf), 'live-text versions in', lo)
