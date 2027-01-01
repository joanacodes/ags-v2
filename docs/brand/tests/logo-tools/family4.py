"""Round 4 (1 January 2027): the logo family as picked in round 3.
Plain (oxblood on lilac), the balanced twinkle star, the dot in the brackets in chartreuse,
and a reversed version of each logo (lilac on oxblood). Writes family4.json."""
import json, math, os
LIL, INK, CH = '#C4BBFE', '#340404', '#D7DC38'
F = "font-family=\"'Bricolage Grotesque',sans-serif\" font-weight=\"800\""
S24 = "style=\"font-variation-settings:'opsz' 24;letter-spacing:-.02em\""
S12 = "style=\"font-variation-settings:'opsz' 12;letter-spacing:-.03em\""
# the balanced twinkle, as in family.py: four long rays, four at three quarters (angle, length, half-width at the centre)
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

def seal(ink, bg, ids):
    sep = lambda x: star(x, 200, 13, ink)
    return avatar(f'<defs><path id="{ids}T" d="M200 336A136 136 0 1 1 200 64A136 136 0 1 1 200 336"/><path id="{ids}B" d="M200 43A157 157 0 1 0 200 357A157 157 0 1 0 200 43"/></defs>'
        f'<circle cx="200" cy="200" r="121" fill="none" stroke="{ink}" stroke-width="3"/>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{ink}" style="letter-spacing:.12em"><textPath href="#{ids}T" startOffset="50%" text-anchor="middle">ASTROLOGY · GRAMMAR</textPath></text>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{ink}" style="letter-spacing:.12em"><textPath href="#{ids}B" startOffset="50%" text-anchor="middle">SYSTEM</textPath></text>'
        + sep(54) + sep(346) + f'<text x="200" y="236" {F} font-size="102" fill="{ink}" text-anchor="middle" {S12}>AGS</text>', bg, 'The seal')

def footnote(ink, bg):
    fs = 112; wA = 1.991 * fs; x0 = 200 - (wA + 40) / 2
    return avatar(f'<text x="{x0:.1f}" y="206" {F} font-size="{fs}" fill="{ink}" {S12}>AGS</text>{star(x0 + wA + 24, 116, 24, ink)}{star(127, 248, 10, ink)}'
                  f'<text {F} font-size="30" fill="{ink}" {S24}><tspan x="141" y="258">Astrology</tspan><tspan x="141" y="290">Grammar</tspan><tspan x="141" y="322">System</tspan></text>', bg, 'The footnote')

def name(ink, bg):
    return avatar(f'<text {F} font-size="68" fill="{ink}" text-anchor="middle" {S24}><tspan x="200" y="152.5">Astrology</tspan><tspan x="200" y="224.5">Grammar</tspan><tspan x="200" y="296.5">System</tspan></text>', bg, 'The name')

def brackets(ink, bg, rim):
    """the dot is chartreuse; on lilac it gets a thin oxblood rim so it doesn't melt into the ground"""
    t, b, l, r = 105, 295, 82, 318
    rim_attr = f' stroke="{rim}" stroke-width="4"' if rim else ''
    return avatar(f'<path d="M126 {t}H{l}V{b}H126" fill="none" stroke="{ink}" stroke-width="30"/><path d="M274 {t}H{r}V{b}H274" fill="none" stroke="{ink}" stroke-width="30"/>'
                  f'<circle cx="200" cy="200" r="50" fill="none" stroke="{ink}" stroke-width="20"/><circle cx="200" cy="200" r="19" fill="{CH}"{rim_attr}/>', bg, 'The brackets')

ROLES = [('The seal', 'Profile pictures everywhere: the full name is always in it.'),
         ('The footnote', 'The corner of posts and carousels, the watermark on videos, the email sign-off.'),
         ('The name', 'The website header, the YouTube banner, the newsletter, covers.'),
         ('The brackets', 'Video thumbnails, the Parse this series, stickers.')]
out = dict(normal=[seal(INK, LIL, 'n'), footnote(INK, LIL), name(INK, LIL), brackets(INK, LIL, INK)],
           reversed=[seal(LIL, INK, 'r'), footnote(LIL, INK), name(LIL, INK), brackets(LIL, INK, None)],
           roles=ROLES)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'family4.json'), 'w'), ensure_ascii=False, indent=1)
print('ok: 4 logos, on lilac and reversed')
