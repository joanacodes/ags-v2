"""AGS tokens: palette (sampled from the reference board, 26 Dec 2026), measured contrast, type, spacing.
Writes contrast.json and .build/kit/tokens.json."""
import json, colorsys, os
HERE = os.path.dirname(os.path.abspath(__file__))           # docs/brand/tools
D = os.path.dirname(HERE) + '/'                             # docs/brand/: the sources
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE))) + '/'
BUILD = os.environ.get('AGS_BUILD', D + '.build/').rstrip('/') + '/'   # everything built goes here (not tracked)
ASTRO = os.path.normpath(os.environ.get('AGS_ASTRO_STUDY', REPO + '../astrostudy')) + '/'   # a checkout of the Astro Study repository, read only
os.makedirs(BUILD + 'kit/', exist_ok=True)

PALETTE = {
    'Oat': '#F1EAE0', 'Cream': '#FFF3E7', 'Oxblood': '#340404', 'Chartreuse': '#D7DC38',
    'Purple': '#C4BBFE', 'Deep purple': '#8F69AF', 'Sky': '#9FBBDA', 'Red': '#F14141', 'White': '#FFFFFF',
    'Butter': '#FBE38E', 'Light chartreuse': '#EDEFA5',   # added 30 Dec 2026 at Joana's request
}

def lum(h):
    h = h.lstrip('#'); r, g, b = [int(h[i:i+2], 16) / 255 for i in (0, 2, 4)]
    f = lambda c: c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)

def ratio(a, b):
    la, lb = lum(PALETTE[a]), lum(PALETTE[b]); hi, lo = max(la, lb), min(la, lb)
    return round((hi + 0.05) / (lo + 0.05), 2)

def rgb_hsl(h):
    r, g, b = [int(h.lstrip('#')[i:i+2], 16) for i in (0, 2, 4)]
    hh, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return f'{r}, {g}, {b}', f'{round(hh*360)}°, {round(s*100)}%, {round(l*100)}%'

PAIRS_OK = [('Oxblood', 'Oat'), ('Oxblood', 'Cream'), ('Oxblood', 'Chartreuse'), ('Oxblood', 'Purple'), ('Oxblood', 'Sky'), ('Oxblood', 'White'),
            ('Cream', 'Oxblood'), ('Chartreuse', 'Oxblood'), ('Purple', 'Oxblood'), ('Sky', 'Oxblood'), ('Red', 'Oxblood'), ('Oxblood', 'Butter'), ('Oxblood', 'Light chartreuse'), ('Butter', 'Oxblood'), ('Light chartreuse', 'Oxblood')]
PAIRS_LARGE = [('Deep purple', 'Cream'), ('Deep purple', 'Oat'), ('Red', 'Cream'), ('Red', 'Oat'), ('White', 'Deep purple'), ('White', 'Red'), ('Oxblood', 'Deep purple'), ('Deep purple', 'Butter'), ('Deep purple', 'Light chartreuse'), ('Red', 'Light chartreuse')]
PAIRS_BAN = [('Purple', 'Cream'), ('Chartreuse', 'Oat'), ('Sky', 'Oat'), ('White', 'Chartreuse'), ('Red', 'Chartreuse'), ('Red', 'Purple'), ('Deep purple', 'Purple'), ('Deep purple', 'Chartreuse'), ('Red', 'Butter'), ('White', 'Butter'), ('Purple', 'Butter'), ('Butter', 'Cream'), ('Light chartreuse', 'Oat')]
contrast = {f'{a} on {b}': ratio(a, b) for a, b in PAIRS_OK + PAIRS_LARGE + PAIRS_BAN}
json.dump({'palette': PALETTE, 'contrast': contrast, 'ok': PAIRS_OK, 'large': PAIRS_LARGE, 'banned': PAIRS_BAN},
          open(D + 'contrast.json', 'w'), indent=1)

tokens = {
 'name': 'AGS | Astrology Grammar System', 'version': 4,
 'source': 'Sampled pixel-exact from the main reference board on 26 December 2026; Butter and Light chartreuse added on 30 December 2026 at your request.',
 'color': {
  'core': {'oat': '#F1EAE0', 'cream': '#FFF3E7', 'oxblood': '#340404', 'chartreuse': '#D7DC38', 'purple': '#C4BBFE'},
  'roles': {'verb': '#D7DC38', 'modifier': '#C4BBFE', 'context': '#9FBBDA', 'connector': '#340404', 'frame': 'outline #340404, no fill'},
  'extended': {'deepPurple': '#8F69AF', 'sky': '#9FBBDA', 'red': '#F14141', 'white': '#FFFFFF'},
  'accents': {'butter': '#FBE38E', 'lightChartreuse': '#EDEFA5', 'note': 'No grammatical role: tiles, stickers, tags and name plates. Light chartreuse is Chartreuse mixed half and half with white.'},
  'themes': {
   'light': {'background': '#F1EAE0', 'surface': '#FFF3E7', 'text': '#340404', 'muted': 'Oxblood at 75% (#633E3B on Oat)', 'accent': '#D7DC38', 'highlight': '#C4BBFE', 'brackets': '#8F69AF (large text only)'},
   'dark': {'background': '#340404', 'surface': 'Cream at 8% over Oxblood (#441716)', 'text': '#FFF3E7', 'muted': 'Cream at 78% (#D2BEB5)', 'accent': '#D7DC38', 'highlight': '#C4BBFE', 'brackets': '#C4BBFE'}},
  'proportions': {'oatAndCream': 0.34, 'oxblood': 0.16, 'chartreuse': 0.14, 'lightChartreuse': 0.04, 'purple': 0.18, 'butter': 0.08, 'skyAndDeepPurple': 0.04, 'red': 0.02},
  'details': {n: {'hex': h, 'rgb': rgb_hsl(h)[0], 'hsl': rgb_hsl(h)[1]} for n, h in PALETTE.items()},
  'contrast': contrast},
 'type': {
  'families': {'display': '"Bricolage Grotesque", "Arial Black", sans-serif', 'text': '"Bricolage Grotesque", Arial, sans-serif',
               'serif': '"Source Serif 4", Georgia, serif', 'mono': '"JetBrains Mono", ui-monospace, monospace', 'hand': '"Caveat", "Comic Sans MS", cursive'},
  'axes': {'Bricolage Grotesque': {'wght': '200-800', 'wdth': '75-100', 'opsz': '12-96'}, 'Source Serif 4': {'wght': '200-900', 'opsz': '8-60', 'ital': 'roman and italic'}},
  'serif_use': {'family': 'Source Serif 4', 'style': 'italic', 'settings': {'wght': 400, 'opsz': 60}, 'note': 'Editorial lines only: statements, quotes, the newsletter name. Closest free cousin of Newsreader, which Maison Tarot uses.'},
  'wordmark': {'family': 'Bricolage Grotesque', 'settings': {'wght': 800, 'wdth': 100, 'opsz': 12}, 'note': 'opsz 12 keeps the ink traps at logo size; tracking -3.5%'},
  'scale': {
   'post_4x5_1080x1350': {'headline': '96px/1.0 Bricolage 800, -2.5%, sentence case', 'strike': '72px/1 Bricolage 800', 'body': '36px/1.2 Bricolage 500', 'tag': '24px JetBrains Mono 500, caps, +6%', 'folio': '22px JetBrains Mono 500'},
   'carousel_1080x1350': {'cover': '112px/0.98 Bricolage 800', 'title': '72px/1.02 Bricolage 800', 'body': '36px/1.3 Bricolage 500, max 7 lines', 'step': '30px JetBrains Mono 500'},
   'statement_post_1080x1350': {'label': '96px/1 Bricolage 800, Purple on Oxblood', 'statement': '112px/1.02 Source Serif 4 Italic 400, opsz 60, -1.5%', 'folio': '22px JetBrains Mono 500'},
   'story_reel_cover_1080x1920': {'headline': '128px/0.98 Bricolage 800', 'sub': '44px/1.15 Bricolage 700', 'tag': '28px JetBrains Mono 500'},
   'youtube_thumbnail_1280x720': {'headline': '140px/0.95 Bricolage 800, max 4 words', 'tag': '30px JetBrains Mono 500'},
   'newsletter_600w': {'masthead': '44px Source Serif 4 Italic 500, opsz 60, as an image', 'h1': '34px/1.1 Bricolage 800', 'body': '17px/1.6 Bricolage 400 (Arial where web fonts are blocked)', 'caption': '13px JetBrains Mono 400'},
   'long_read_web': {'h1': '52px/1.05 Bricolage 800', 'h2': '32px/1.1 Bricolage 700', 'body': '18px/1.65 Bricolage 400, 66ch', 'pull_quote': '36px/1.15 Source Serif 4 Italic 400, opsz 60'}}},
 'spacing': {'post_margin': '80px', 'grid': '6 columns, 24px gutter', 'radius': {'chip': '999px', 'panel': '40px at 1080px canvas', 'board_tile': 'about 7% of tile width', 'post_edge': 'square (platforms crop)'}},
 'line': {'glyph': '2.0 on 24 grid', 'illustration': 'about 3% of artboard width, round caps', 'sticker_border': 'white, about 7% of sticker width', 'diagram': '5px at 1080px canvas'},
}
json.dump(tokens, open(BUILD + 'kit/tokens.json', 'w'), indent=2, ensure_ascii=False)
for k, v in contrast.items():
    print(f'{k:24s} {v}')
print('tokens ok')
