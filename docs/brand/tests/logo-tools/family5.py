"""Round 5 (1 January 2027): the logo family in full, three colours each.
Four versions: on lilac with a green accent, on lilac with a beige accent, reversed (lilac on oxblood) with green,
reversed with beige. The accent: the seal's inner circle, the word Grammar in the name (on a highlight, so it stays
readable on lilac), the dot in the brackets. The footnote stays two-colour, as Joana said it may.
Writes family5.json."""
import json, math, os
LIL, INK, CH, BEIGE = '#C4BBFE', '#340404', '#D7DC38', '#FFF3E7'
F = "font-family=\"'Bricolage Grotesque',sans-serif\" font-weight=\"800\""
S24 = "style=\"font-variation-settings:'opsz' 24;letter-spacing:-.02em\""
S12 = "style=\"font-variation-settings:'opsz' 12;letter-spacing:-.03em\""
BALANCED = [(-90 + i * 90, 142, 27) for i in range(4)] + [(-45 + i * 90, 104, 21) for i in range(4)]

def star(cx, cy, size, fill):
    f = size / 142; soft = 7 * f; out = []
    for a, R, hw in BALANCED:
        t = math.radians(a); dx, dy = math.cos(t), math.sin(t); px, py = -dy, dx
        pts = [(cx + px * hw * f, cy + py * hw * f), (cx + dx * R * f, cy + dy * R * f), (cx - px * hw * f, cy - py * hw * f), (cx - dx * hw * f * .6, cy - dy * hw * f * .6)]
        out.append('<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'Z" fill="{fill}" stroke="{fill}" stroke-width="{soft:.1f}" stroke-linejoin="round"/>')
    return ''.join(out)

def avatar(inner, bg, label):
    return f'<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="{label}"><circle cx="200" cy="200" r="200" fill="{bg}"/>{inner}</svg>'

def seal(ink, bg, acc, ids):
    """the inner circle in the accent, drawn wide enough to keep its colour at profile-picture size"""
    sep = lambda x: star(x, 200, 13, ink)
    edge = f'<circle cx="200" cy="200" r="127" fill="none" stroke="{ink}" stroke-width="2"/><circle cx="200" cy="200" r="115" fill="none" stroke="{ink}" stroke-width="2"/>' if bg == LIL else ''
    return avatar(f'<defs><path id="{ids}T" d="M200 336A136 136 0 1 1 200 64A136 136 0 1 1 200 336"/><path id="{ids}B" d="M200 43A157 157 0 1 0 200 357A157 157 0 1 0 200 43"/></defs>'
        f'<circle cx="200" cy="200" r="121" fill="none" stroke="{acc}" stroke-width="12"/>{edge}'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{ink}" style="letter-spacing:.12em"><textPath href="#{ids}T" startOffset="50%" text-anchor="middle">ASTROLOGY · GRAMMAR</textPath></text>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{ink}" style="letter-spacing:.12em"><textPath href="#{ids}B" startOffset="50%" text-anchor="middle">SYSTEM</textPath></text>'
        + sep(54) + sep(346) + f'<text x="200" y="236" {F} font-size="102" fill="{ink}" text-anchor="middle" {S12}>AGS</text>', bg, 'The seal')

def footnote(ink, bg):
    fs = 112; wA = 1.991 * fs; x0 = 200 - (wA + 40) / 2
    return avatar(f'<text x="{x0:.1f}" y="206" {F} font-size="{fs}" fill="{ink}" {S12}>AGS</text>{star(x0 + wA + 24, 116, 24, ink)}{star(127, 248, 10, ink)}'
                  f'<text {F} font-size="30" fill="{ink}" {S24}><tspan x="141" y="258">Astrology</tspan><tspan x="141" y="290">Grammar</tspan><tspan x="141" y="322">System</tspan></text>', bg, 'The footnote')

def name(ink, bg, acc):
    """Grammar sits on a highlight in the accent, in oxblood, so it reads on lilac and on oxblood alike"""
    band = f'<rect x="40" y="181" width="320" height="58" rx="10" fill="{acc}"/>'
    return avatar(f'{band}<text {F} font-size="68" text-anchor="middle" {S24}><tspan x="200" y="152.5" fill="{ink}">Astrology</tspan><tspan x="200" y="224.5" fill="{INK}">Grammar</tspan><tspan x="200" y="296.5" fill="{ink}">System</tspan></text>', bg, 'The name')

def brackets(ink, bg, acc):
    t, b, l, r = 105, 295, 82, 318
    rim = f' stroke="{INK}" stroke-width="4"' if bg == LIL else ''
    return avatar(f'<path d="M126 {t}H{l}V{b}H126" fill="none" stroke="{ink}" stroke-width="30"/><path d="M274 {t}H{r}V{b}H274" fill="none" stroke="{ink}" stroke-width="30"/>'
                  f'<circle cx="200" cy="200" r="50" fill="none" stroke="{ink}" stroke-width="20"/><circle cx="200" cy="200" r="19" fill="{acc}"{rim}/>', bg, 'The brackets')

VERSIONS = [('lilac-green', 'On lilac, green', INK, LIL, CH), ('lilac-beige', 'On lilac, beige', INK, LIL, BEIGE),
            ('rev-green', 'Reversed, green', LIL, INK, CH), ('rev-beige', 'Reversed, beige', LIL, INK, BEIGE)]
out = dict(versions=[dict(id=v, title=t, marks=[seal(ink, bg, acc, v.replace('-', '')), footnote(ink, bg), name(ink, bg, acc), brackets(ink, bg, acc)])
                     for v, t, ink, bg, acc in VERSIONS])
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'family5.json'), 'w'), ensure_ascii=False, indent=1)
print('ok: 4 logos x', len(VERSIONS), 'versions')
