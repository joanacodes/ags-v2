"""Outline a word in Bricolage Grotesque as SVG path data (no font needed to display).
Usage: python3 tools/textpath.py "Hot take" --size 30 --weight 800 [--x 0 --y 0] [--center]
Prints: d="..." and the advance width. --center makes x the centre of the word. y is the baseline."""
import sys, argparse
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.varLib import instancer
import os
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'Bricolage-subset.woff2')
ap = argparse.ArgumentParser(); ap.add_argument('text'); ap.add_argument('--size', type=float, default=30); ap.add_argument('--weight', type=int, default=800)
ap.add_argument('--x', type=float, default=0); ap.add_argument('--y', type=float, default=0); ap.add_argument('--center', action='store_true'); ap.add_argument('--track', type=float, default=-0.02)
a = ap.parse_args()
font = instancer.instantiateVariableFont(TTFont(F), {'wght': a.weight, 'opsz': 12, 'wdth': 100})
upm = font['head'].unitsPerEm; s = a.size / upm; gs = font.getGlyphSet(); cmap = font.getBestCmap(); hm = font['hmtx']
def run(x0):
    out = []; cx = x0
    for ch in a.text:
        g = cmap.get(ord(ch))
        if g is None:
            sys.exit(f'character not in font subset: {ch!r}')
        pen = SVGPathPen(gs); gs[g].draw(TransformPen(pen, (s, 0, 0, -s, cx, a.y))); out.append(pen.getCommands())
        cx += hm[g][0] * s + a.track * a.size
    return ' '.join(out), cx - x0 - a.track * a.size
d, w = run(0)
if a.center:
    d, w = run(a.x - w / 2)
elif a.x:
    d, w = run(a.x)
print(f'd="{d}"'); print(f'width={w:.1f}', file=sys.stderr)
