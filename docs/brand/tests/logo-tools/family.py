"""Round 3: the star between Pointed rays and Twinkle, and the logo family (footnote, seal, name, brackets) with colour."""
import json, math
LIL, INK, CH, DP, BUT, SKY, RED, CREAM, OAT = '#C4BBFE', '#340404', '#D7DC38', '#8F69AF', '#FBE38E', '#9FBBDA', '#F14141', '#FFF3E7', '#F1EAE0'
F = "font-family=\"'Bricolage Grotesque',sans-serif\" font-weight=\"800\""
S24 = "style=\"font-variation-settings:'opsz' 24;letter-spacing:-.02em\""
S12 = "style=\"font-variation-settings:'opsz' 12;letter-spacing:-.03em\""
# star specs at full size (longest ray 142-148): (angle, length, half-width at the centre)
STAR = {
 'pointed': [(-90 + i * 60, 132, 26) for i in range(6)],
 'tall':    [(-90, 148, 27), (90, 148, 27)] + [(a, 96, 21) for a in (-45, 45, 135, 225)],
 'even':    [(-90 + i * 90, 140, 26) for i in range(4)] + [(-45 + i * 90, 122, 23) for i in range(4)],
 'balanced':[(-90 + i * 90, 142, 27) for i in range(4)] + [(-45 + i * 90, 104, 21) for i in range(4)],
 'twinkle': [(-90 + i * 90, 142, 27) for i in range(4)] + [(-45 + i * 90, 78, 17) for i in range(4)],
}
def star(kind, cx, cy, size, fill=INK, line=None, lw=0, dot=None):
    """the star scaled so its longest ray is `size`; `line` draws an outline round the whole shape"""
    spec = STAR[kind]; f = size / max(r for _, r, _ in spec); soft = 7 * f
    def layer(colour, width):
        out = []
        for a, R, hw in spec:
            t = math.radians(a); dx, dy = math.cos(t), math.sin(t); px, py = -dy, dx
            pts = [(cx + px * hw * f, cy + py * hw * f), (cx + dx * R * f, cy + dy * R * f), (cx - px * hw * f, cy - py * hw * f), (cx - dx * hw * f * .6, cy - dy * hw * f * .6)]
            out.append('<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'Z" fill="{colour}" stroke="{colour}" stroke-width="{width:.1f}" stroke-linejoin="round"/>')
        return ''.join(out)
    s = (layer(line, soft + 2 * lw) if line else '') + layer(fill, soft)
    if dot: s += f'<circle cx="{cx}" cy="{cy}" r="{dot[0] * f:.1f}" fill="{dot[1]}" stroke="{INK}" stroke-width="{dot[2] * f:.1f}"/>'
    return s
def avatar(inner, bg=LIL):
    return f'<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img"><circle cx="200" cy="200" r="200" fill="{bg}"/>{inner}</svg>'

# ---------- the star, round 3 ----------
STARS = [
 ('pointed', 'Pointed rays', 'Round 2’s option 2, for reference: six equal rays.'),
 ('tall', 'Tall six', 'Six rays: two tall ones up and down, four shorter on the diagonals, like a glint of light.'),
 ('even', 'Even eight', 'Eight rays of almost the same length: fuller than the twinkle, calmer than the pointed rays.'),
 ('balanced', 'Balanced twinkle', 'The twinkle with its short rays grown to three quarters: halfway between the two you named.'),
 ('twinkle', 'Twinkle', 'Round 2’s option 4, your pick, for reference: four long rays and four short.'),
]
S = []
for k, title, why in STARS:
    mark = star(k, 200, 200, 146, dot=(15 * 142 / 146 * 146 / 142, CH, 3.8))
    S.append(dict(id=k, title=title, why=why, avatar=avatar(mark),
        lockup=f'<svg viewBox="0 0 370 150" xmlns="http://www.w3.org/2000/svg" role="img"><g transform="translate(-20 -26) scale(.5)">{mark}</g><text {F} font-size="40" fill="{INK}" {S24}><tspan x="186" y="50">Astrology</tspan><tspan x="186" y="90">Grammar</tspan><tspan x="186" y="130">System</tspan></text></svg>'))
json.dump(S, open('stars3.json', 'w'), ensure_ascii=False, indent=1)

# ---------- the logo family ----------
def footnote(accent=None, bg=LIL):
    fs = 112; wA = 1.991 * fs; x0 = 200 - (wA + 40) / 2
    st = star('twinkle', x0 + wA + 24, 116, 24, fill=accent or INK, line=INK if accent else None, lw=3)
    small = star('twinkle', 127, 248, 10, fill=accent or INK, line=INK if accent else None, lw=1.6)
    return avatar(f'<text x="{x0:.1f}" y="206" {F} font-size="{fs}" fill="{INK}" {S12}>AGS</text>{st}{small}'
                  f'<text {F} font-size="30" fill="{INK}" {S24}><tspan x="141" y="258">Astrology</tspan><tspan x="141" y="290">Grammar</tspan><tspan x="141" y="322">System</tspan></text>', bg)
def seal(accent=None, bg=LIL, ids='s'):
    sep = lambda x: star('twinkle', x, 200, 13, fill=accent or INK, line=INK if accent else None, lw=1.8)
    return avatar(f'<defs><path id="{ids}T" d="M200 336A136 136 0 1 1 200 64A136 136 0 1 1 200 336"/><path id="{ids}B" d="M200 43A157 157 0 1 0 200 357A157 157 0 1 0 200 43"/></defs>'
        f'<circle cx="200" cy="200" r="121" fill="none" stroke="{INK}" stroke-width="3"/>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{INK}" style="letter-spacing:.12em"><textPath href="#{ids}T" startOffset="50%" text-anchor="middle">ASTROLOGY · GRAMMAR</textPath></text>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{INK}" style="letter-spacing:.12em"><textPath href="#{ids}B" startOffset="50%" text-anchor="middle">SYSTEM</textPath></text>'
        + sep(54) + sep(346) + f'<text x="200" y="236" {F} font-size="102" fill="{INK}" text-anchor="middle" {S12}>AGS</text>', bg)
def name(accent=None, bg=LIL):
    mark = star('twinkle', 200, 70, 21, fill=accent, line=INK, lw=2.6) if accent else ''
    return avatar(f'<text {F} font-size="68" fill="{INK}" text-anchor="middle" {S24}><tspan x="200" y="152.5">Astrology</tspan><tspan x="200" y="224.5">Grammar</tspan><tspan x="200" y="296.5">System</tspan></text>{mark}', bg)
def brackets(accent=None, bg=LIL):
    c = accent or INK; t, b, l, r = 105, 295, 82, 318
    return avatar(f'<path d="M126 {t}H{l}V{b}H126" fill="none" stroke="{c}" stroke-width="30"/><path d="M274 {t}H{r}V{b}H274" fill="none" stroke="{c}" stroke-width="30"/>'
                  f'<circle cx="200" cy="200" r="50" fill="none" stroke="{INK}" stroke-width="20"/><circle cx="200" cy="200" r="18" fill="{INK}"/>', bg)
TREAT = [
 ('plain', 'Plain', 'Oxblood on lilac, no other colour: the four as you picked them.',
  [footnote(), seal(ids='p'), name(), brackets()]),
 ('accent', 'Lilac with one accent', 'Same lilac circle for all four, and one small colour each: the star in chartreuse, the brackets in deep purple.',
  [footnote(CH), seal(CH, ids='a'), name(CH), brackets(DP)]),
 ('colours', 'Four colours, one each', 'Each logo keeps its own circle: lilac, chartreuse, butter and sky, all with oxblood ink, so the profile colours change as the logos alternate.',
  [seal(ids='c', bg=LIL), footnote(bg=CH), name(bg=BUT), brackets(bg=SKY)]),
]
ROLES = [('The seal', 'Profile pictures everywhere: the full name is always in it.'),
         ('The footnote', 'The corner of posts and carousels, the watermark on videos, the email sign-off.'),
         ('The name', 'The website header, the YouTube banner, the newsletter, covers.'),
         ('The brackets', 'Video thumbnails, the Parse this series, stickers.')]
json.dump(dict(treat=[dict(id=i, title=t, why=w, marks=m) for i, t, w, m in TREAT], roles=ROLES), open('family.json', 'w'), ensure_ascii=False, indent=1)
print('ok', len(S), 'stars;', len(TREAT), 'treatments')
