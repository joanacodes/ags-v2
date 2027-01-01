"""Five AGS logo suggestions as inline SVG in Bricolage Grotesque (the page loads the font). Widths measured in
measure.js at 100 px: Astrology 459.3, Grammar 452.6, System 360.4, full name 1312.2, 'Astrology ' 479.3, '[' 30.5,
' System' 380.4 (800, opsz 24, -0.02em); AGS 199.1 (800, opsz 12, -0.03em)."""
import json, math
LIL, INK, CH, DP = '#C4BBFE', '#340404', '#D7DC38', '#8F69AF'
F = "font-family=\"'Bricolage Grotesque',sans-serif\" font-weight=\"800\""
S24 = "style=\"font-variation-settings:'opsz' 24;letter-spacing:-.02em\""
S12 = "style=\"font-variation-settings:'opsz' 12;letter-spacing:-.03em\""

def asterisk(cx, cy, r, w, color=INK, dot=None, dotline=None):
    arms = ''.join(f'<line x1="{cx:.1f}" y1="{cy:.1f}" x2="{cx + r*math.cos(math.radians(-90 + i*60)):.1f}" y2="{cy + r*math.sin(math.radians(-90 + i*60)):.1f}" stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>' for i in range(6))
    if dot: arms += f'<circle cx="{cx}" cy="{cy}" r="{dot}" fill="{CH}" stroke="{color}" stroke-width="{dotline}"/>'
    return arms

def star4(cx, cy, r, color=INK):
    k = r * 0.28
    return f'<path d="M{cx} {cy-r}Q{cx+k} {cy-k} {cx+r} {cy}Q{cx+k} {cy+k} {cx} {cy+r}Q{cx-k} {cy+k} {cx-r} {cy}Q{cx-k} {cy-k} {cx} {cy-r}Z" fill="{color}"/>'

def avatar(inner):
    return f'<svg viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" role="img"><circle cx="200" cy="200" r="200" fill="{LIL}"/>{inner}</svg>'

def lockup(inner, w, h):
    return f'<svg viewBox="0 0 {w} {h}" xmlns="http://www.w3.org/2000/svg" role="img">{inner}</svg>'

C = []

# 1. the footnote: AGS keeps its letters, and the asterisk sends you to its meaning, piled one word a line
fs = 112; wA = 1.991 * fs; x0 = 200 - (wA + 36) / 2
foot = (f'<text x="{x0:.1f}" y="206" {F} font-size="{fs}" fill="{INK}" {S12}>AGS</text>'
        + asterisk(x0 + wA + 22, 118, 18, 9, dot=6, dotline=2.4)
        + asterisk(127, 248, 7.5, 3.6)
        + f'<text {F} font-size="30" fill="{INK}" {S24}><tspan x="141" y="258">Astrology</tspan><tspan x="141" y="290">Grammar</tspan><tspan x="141" y="322">System</tspan></text>')
C.append(dict(id='footnote', title='The footnote', avatar=avatar(foot),
    why='Keeps the three letters you know and gives them their meaning on the spot: an asterisk after AGS, and the footnote underneath, one word a line, like in a book. A grammar joke that explains itself.',
    lockup=lockup(f'<text x="0" y="112" {F} font-size="124" fill="{INK}" {S12}>AGS</text>' + asterisk(268, 30, 18, 9, dot=6, dotline=2.4)
                  + asterisk(318, 41, 7.5, 3.6)
                  + f'<text {F} font-size="34" fill="{INK}" {S24}><tspan x="332" y="52">Astrology</tspan><tspan x="332" y="82">Grammar</tspan><tspan x="332" y="112">System</tspan></text>', 500, 124)))

# 2. the seal: the name round the rim, AGS in the middle
seal = (f'<defs><path id="sealTop" d="M200 336A136 136 0 1 1 200 64A136 136 0 1 1 200 336"/>'
        f'<path id="sealBot" d="M200 43A157 157 0 1 0 200 357A157 157 0 1 0 200 43"/></defs>'
        f'<circle cx="200" cy="200" r="121" fill="none" stroke="{INK}" stroke-width="3"/>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{INK}" style="letter-spacing:.12em"><textPath href="#sealTop" startOffset="50%" text-anchor="middle">ASTROLOGY · GRAMMAR</textPath></text>'
        f'<text font-family="\'Bricolage Grotesque\',sans-serif" font-weight="700" font-size="29" fill="{INK}" style="letter-spacing:.12em"><textPath href="#sealBot" startOffset="50%" text-anchor="middle">SYSTEM</textPath></text>'
        + star4(54, 200, 10) + star4(346, 200, 10)
        + f'<text x="200" y="236" {F} font-size="102" fill="{INK}" text-anchor="middle" {S12}>AGS</text>')
seal_inner = seal
C.append(dict(id='seal', title='The seal', avatar=avatar(seal),
    why='The full name runs round the rim, so the initials never show up without their meaning. It reads like a school’s stamp, which suits a grammar.',
    lockup=lockup(f'<g transform="scale(.32)"><circle cx="200" cy="200" r="200" fill="{LIL}"/>{seal_inner.replace("sealTop","sealTop2").replace("sealBot","sealBot2")}</g>'
                  + f'<text {F} font-size="40" fill="{INK}" {S24}><tspan x="152" y="48">Astrology</tspan><tspan x="152" y="88">Grammar</tspan><tspan x="152" y="128">System</tspan></text>', 340, 136)))

# 3. the name is the logo: the three words, piled
fs = 68
name = f'<text {F} font-size="{fs}" fill="{INK}" text-anchor="middle" {S24}><tspan x="200" y="152.5">Astrology</tspan><tspan x="200" y="224.5">Grammar</tspan><tspan x="200" y="296.5">System</tspan></text>'
C.append(dict(id='name', title='The name is the logo', avatar=avatar(name),
    why='No initials to decode: the three words themselves, piled in the lilac circle. AGS stays as the handle only.',
    lockup=lockup(f'<text {F} font-size="54" fill="{INK}" {S24}><tspan x="0" y="48">Astrology</tspan><tspan x="0" y="104">Grammar</tspan><tspan x="0" y="160">System</tspan></text>', 256, 176)))

# 4. the asterisk: grammar's own little star
C.append(dict(id='asterisk', title='The asterisk', avatar=avatar(asterisk(200, 200, 112, 44, dot=20, dotline=4)),
    why='“Asterisk” is Greek for “little star”: the one punctuation mark that is already astrology. The symbol works alone on the avatar, and the name sits beside it everywhere else.',
    lockup=lockup(asterisk(64, 76, 56, 23, dot=10, dotline=3) + f'<text {F} font-size="40" fill="{INK}" {S24}><tspan x="144" y="44">Astrology</tspan><tspan x="144" y="84">Grammar</tspan><tspan x="144" y="124">System</tspan></text>', 330, 150)))

# 5. the brackets: the sky, parsed
def brackets(cx, cy, h, gap, w, arm):
    t, b, l, r = cy - h/2, cy + h/2, cx - gap, cx + gap
    return (f'<path d="M{l+arm} {t}H{l}V{b}H{l+arm}" fill="none" stroke="{INK}" stroke-width="{w}"/>'
            f'<path d="M{r-arm} {t}H{r}V{b}H{r-arm}" fill="none" stroke="{INK}" stroke-width="{w}"/>')
sun = f'<circle cx="200" cy="200" r="50" fill="none" stroke="{INK}" stroke-width="20"/><circle cx="200" cy="200" r="18" fill="{INK}"/>'
C.append(dict(id='brackets', title='The brackets', avatar=avatar(brackets(200, 200, 190, 118, 30, 44) + sun),
    why='AGS’s signature is brackets that parse every sentence. Here they parse the Sun: the sky, read like a sentence. In the long version they frame the key word.',
    lockup=lockup(f'<text {F} font-size="54" fill="{INK}" {S24}><tspan x="22" y="48">Astrology</tspan><tspan x="4" y="104"><tspan fill="{DP}">[</tspan>Grammar<tspan fill="{DP}">]</tspan></tspan><tspan x="22" y="160">System</tspan></text>', 290, 176)))

def rays(cx, cy, spec, color=INK, soft=7):
    """tapered rays from the centre: spec = [(angle_deg, length, half_width_at_centre)]"""
    out = []
    for a, R, hw in spec:
        t = math.radians(a); dx, dy = math.cos(t), math.sin(t); px, py = -dy, dx
        pts = [(cx + px * hw, cy + py * hw), (cx + dx * R, cy + dy * R), (cx - px * hw, cy - py * hw), (cx - dx * hw * .6, cy - dy * hw * .6)]
        out.append('<path d="M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts) + f'Z" fill="{color}" stroke="{color}" stroke-width="{soft}" stroke-linejoin="round"/>')
    return ''.join(out)
def caps(cx, cy, spec, color=INK):
    return ''.join(f'<line x1="{cx}" y1="{cy}" x2="{cx + R*math.cos(math.radians(a)):.1f}" y2="{cy + R*math.sin(math.radians(a)):.1f}" stroke="{color}" stroke-width="{w}" stroke-linecap="round"/>' for a, R, w in spec)
dot = lambda r, lw: f'<circle cx="200" cy="200" r="{r}" fill="{CH}" stroke="{INK}" stroke-width="{lw}"/>'
STARS = [
  ('rounded', 'Rounded (as now)', 'The asterisk as you saw it: six rounded arms and the chartreuse dot.', asterisk(200, 200, 112, 44, dot=20, dotline=4)),
  ('pointed', 'Pointed rays', 'The same six arms, sharpened into rays that narrow to a point, the way a star twinkles.', rays(200, 200, [(-90 + i * 60, 132, 26) for i in range(6)]) + dot(17, 4)),
  ('five', 'Five points', 'Five rays, the number everyone draws when they draw a star, still built like an asterisk.', rays(200, 200, [(-90 + i * 72, 134, 30) for i in range(5)]) + dot(18, 4)),
  ('twinkle', 'Twinkle', 'Four long rays and four short ones, like a star on a clear night. Reads as a star first, an asterisk second.', rays(200, 200, [(-90 + i * 90, 142, 27) for i in range(4)] + [(-45 + i * 90, 78, 17) for i in range(4)]) + dot(14, 3.5)),
  ('soft', 'Soft twinkle', 'The twinkle with the rounded ends of the original: long and short arms, friendlier.', caps(200, 200, [(-90 + i * 90, 122, 40) for i in range(4)] + [(-45 + i * 90, 70, 30) for i in range(4)]) + dot(16, 3.5)),
]
S = []
for sid, title, why, mark in STARS:
    small = mark.replace('200', '0')  # not used
    lock_mark = f'<g transform="translate(-20 -26) scale(.5)">{mark}</g>'
    S.append(dict(id=sid, title=title, why=why, avatar=avatar(mark),
        lockup=lockup(lock_mark + f'<text {F} font-size="40" fill="{INK}" {S24}><tspan x="186" y="50">Astrology</tspan><tspan x="186" y="90">Grammar</tspan><tspan x="186" y="130">System</tspan></text>', 370, 150)))
json.dump(S, open('stars.json', 'w'), ensure_ascii=False, indent=1)
json.dump(C, open('logos.json', 'w'), ensure_ascii=False, indent=1)
print('ok', [c['id'] for c in C])
