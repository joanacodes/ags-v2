"""AGS marks: wordmark lockups, avatars, the bar. Bricolage Grotesque outlined to paths (no font needed to display)."""
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib import instancer
import os
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.dirname(HERE) + '/'   # docs/brand/: the marks go to docs/brand/marks/
INK, OAT, CREAM, CHAR, PURPLE = '#340404', '#F1EAE0', '#FFF3E7', '#D7DC38', '#C4BBFE'

def inst(**ax):
    return instancer.instantiateVariableFont(TTFont(HERE + '/fonts/Bricolage.font')   # Bricolage Grotesque, variable TTF (Google Fonts, OFL): not in the repo, see README, ax)
WM = inst(opsz=12, wght=800, wdth=100)   # wordmark: ink traps on
TX = inst(opsz=12, wght=600, wdth=100)   # descriptor line

def run(font, text, size, x, y, track=0):
    upm = font['head'].unitsPerEm; s = size / upm; gs = font.getGlyphSet(); cmap = font.getBestCmap(); hm = font['hmtx']
    out = []; cx = x
    for ch in text:
        g = cmap.get(ord(ch))
        if g is None:
            continue
        pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (s, 0, 0, -s, cx, y)))
        out.append(pen.getCommands()); cx += hm[g][0] * s + track
    return ' '.join(out), cx - track

def capH(font, size=1):
    return font['OS/2'].sCapHeight * size / font['head'].unitsPerEm

def bar(x, top, h, w, dark, fill=CHAR):
    stroke = '' if dark else f' stroke="{INK}" stroke-width="{w*0.24:.1f}"'
    return f'<rect x="{x:.1f}" y="{top:.1f}" width="{w:.1f}" height="{h:.1f}" rx="{w/2:.1f}" fill="{fill}"{stroke}/>'

def svg(w, h, body, bg=None, label='AGS | Astrology Grammar System'):
    b = f'<rect width="{w:.0f}" height="{h:.0f}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} {h:.0f}" width="{w:.0f}" height="{h:.0f}"><title>{label}</title>{b}{body}</svg>\n'

def wordmark(S, x, base, text='AGS'):
    """returns (path d, end x, cap height, bar geometry)"""
    ch = capH(WM, S)
    d, xe = run(WM, text, S, x, base, track=-S * 0.035)
    bw = ch * 0.19; gap = ch * 0.20; bx = xe + gap; bh = ch * 1.30; by = base - ch * 1.15
    return d, xe, ch, (bx, by, bh, bw)

def lockup_h(dark=False):
    ink = CREAM if dark else INK; S = 200; pad = 60
    ch = capH(WM, S); base = pad + ch * 1.15
    d, xe, ch, (bx, by, bh, bw) = wordmark(S, pad, base)
    s2 = ch * 0.40 / capH(TX)
    d2, x2 = run(TX, 'Astrology Grammar System', s2, bx + bw + ch * 0.30, base)
    W = x2 + pad; H = base + pad + ch * 0.15
    return svg(W, H, f'<path d="{d}" fill="{ink}"/>{bar(bx, by, bh, bw, dark)}<path d="{d2}" fill="{ink}"/>', INK if dark else None)

def lockup_compact(dark=False):
    ink = CREAM if dark else INK; S = 200; pad = 60
    ch = capH(WM, S); base = pad + ch * 1.15
    d, xe, ch, (bx, by, bh, bw) = wordmark(S, pad, base)
    cap_t = ch * 0.235; sz = cap_t / capH(TX); tx = bx + bw + ch * 0.30; parts = []; mx = tx
    for i, word in enumerate(['Astrology', 'Grammar', 'System']):
        dd, xe2 = run(TX, word, sz, tx, base - ch + cap_t + i * (ch - cap_t) / 2)
        parts.append(dd); mx = max(mx, xe2)
    W = mx + pad; H = base + pad + ch * 0.15
    return svg(W, H, f'<path d="{d}" fill="{ink}"/>{bar(bx, by, bh, bw, dark)}<path d="{" ".join(parts)}" fill="{ink}"/>', INK if dark else None)

def stacked(dark=False):
    ink = CREAM if dark else INK; S = 240; pad = 60
    ch = capH(WM, S); base = pad + ch * 1.15
    d, xe, ch, (bx, by, bh, bw) = wordmark(S, pad, base)
    s2 = ch * 0.255 / capH(TX)
    d2, x2 = run(TX, 'Astrology Grammar System', s2, pad + 6, base + ch * 0.62)
    W = max(bx + bw, x2) + pad; H = base + ch * 0.62 + pad
    return svg(W, H, f'<path d="{d}" fill="{ink}"/>{bar(bx, by, bh, bw, dark)}<path d="{d2}" fill="{ink}"/>', INK if dark else None)

def lower_option():
    """lowercase alternative, shown as an option only"""
    S = 200; pad = 60
    d, xe = run(WM, 'ags', S, pad, pad + S * 0.78, track=-S * 0.035)
    xh = WM['OS/2'].sxHeight * S / WM['head'].unitsPerEm; base = pad + S * 0.78
    bw = xh * 0.26; bx = xe + xh * 0.22; bh = xh * 1.62; by = base - xh * 1.30
    W = bx + bw + pad; H = base + S * 0.30 + pad
    return svg(W, H, f'<path d="{d}" fill="{INK}"/>{bar(bx, by, bh, bw, False)}', None, 'ags, lowercase option')

def avatar(kind='chartreuse'):
    R = 200
    _, x1 = run(WM, 'AGS', 100, 0, 0, track=-3.5)
    tw1 = x1 + capH(WM, 100) * (0.17 + 0.20)          # text + gap + bar at size 100
    S = 100 * (400 * 0.76) / tw1; ch = capH(WM, S)
    _, xe = run(WM, 'AGS', S, 0, 0, track=-S * 0.035)
    bw = ch * 0.20; gap = ch * 0.17; tw = xe + gap + bw
    ox = R - tw / 2; oy = R + ch / 2
    d, xe = run(WM, 'AGS', S, ox, oy, track=-S * 0.035)
    bg, ink, bfill = {'chartreuse': (CHAR, INK, INK), 'ink': (INK, CREAM, CHAR), 'oat': (OAT, INK, CHAR), 'purple': (PURPLE, INK, CHAR)}[kind]
    bx = xe + gap; bh = ch * 1.30; by = oy - ch * 1.15
    stroke = f' stroke="{INK}" stroke-width="{bw*0.24:.1f}"' if kind in ('oat', 'purple') else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><title>AGS</title>'
            f'<circle cx="200" cy="200" r="200" fill="{bg}"/><path d="{d}" fill="{ink}"/>'
            f'<rect x="{bx:.1f}" y="{by:.1f}" width="{bw:.1f}" height="{bh:.1f}" rx="{bw/2:.1f}" fill="{bfill}"{stroke}/></svg>\n')

def bar_only(dark=False):
    st = '' if dark else f' stroke="{INK}" stroke-width="6"'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 160" width="40" height="160"><title>The AGS bar</title><rect x="8" y="8" width="24" height="144" rx="12" fill="{CHAR}"{st}/></svg>\n'

out = {'ags-lockup-horizontal.svg': lockup_h(), 'ags-lockup-horizontal-dark.svg': lockup_h(True),
       'ags-lockup-compact.svg': lockup_compact(), 'ags-lockup-compact-dark.svg': lockup_compact(True),
       'ags-lockup-stacked.svg': stacked(), 'ags-lockup-stacked-dark.svg': stacked(True),
       'ags-lowercase-option.svg': lower_option(),
       'ags-avatar-purple.svg': avatar('purple'), 'ags-avatar-chartreuse.svg': avatar('chartreuse'), 'ags-avatar-ink.svg': avatar('ink'), 'ags-avatar-oat.svg': avatar('oat'),
       'ags-bar.svg': bar_only(), 'ags-bar-dark.svg': bar_only(True)}
import os, glob
for old in glob.glob(D + 'marks/*.svg'):
    os.remove(old)
for k, v in out.items():
    open(D + 'marks/' + k, 'w').write(v)
print('wrote', len(out), 'marks; cap height per px', round(capH(WM), 3))
