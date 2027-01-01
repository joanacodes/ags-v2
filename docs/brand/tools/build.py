"""Assemble the AGS brand-kit page (.build/kit/index.html), its files, and the symbols page (.build/symbols-page/).
Run tools/tokens.py first. See tools/README.md."""
import json, os, re, math, html, shutil, glob
import markdown

HERE = os.path.dirname(os.path.abspath(__file__))           # docs/brand/tools
D = os.path.dirname(HERE) + '/'                             # docs/brand/: the sources
REPO = os.path.dirname(os.path.dirname(os.path.dirname(HERE))) + '/'
BUILD = os.environ.get('AGS_BUILD', D + '.build/').rstrip('/') + '/'   # everything built goes here (not tracked)
ASTRO = os.path.normpath(os.environ.get('AGS_ASTRO_STUDY', REPO + '../astrostudy')) + '/'   # a checkout of the Astro Study repository, read only
OUT = BUILD + 'kit/'
os.makedirs(OUT, exist_ok=True)

# ---------- exact palette (sampled from the reference) + safety-net recolour for older drafts ----------
RECOLOUR = {'#340405': '#340404', '#FEF4E6': '#FFF3E7', '#D5DB3B': '#D7DC38', '#C4BBFC': '#C4BBFE', '#9FBCDB': '#9FBBDA', '#EF3E3E': '#F14141',
            '#141638': '#340404', '#F5EFE4': '#FFF3E7', '#D7F25B': '#D7DC38', '#CBBDF4': '#C4BBFE', '#BBD4F0': '#9FBBDA', '#F9B9D4': '#C4BBFE',
            '#E8432F': '#F14141', '#0C0D22': '#340404', '#5E6080': '#340404', '#B42318': '#F14141'}
def recolour(s):
    for a, b in RECOLOUR.items():
        s = re.sub(re.escape(a), b, s, flags=re.I)
    return s.replace('Inter Tight', 'Bricolage Grotesque')

LIST_RE = re.compile(r'^( *)([-*]|\d+\.) ')
def norm_md(t):
    out, prev_list, in_code = [], False, False
    for line in t.split('\n'):
        if line.strip().startswith('```'):
            in_code = not in_code
        m = None if in_code else LIST_RE.match(line)
        if m:
            n = len(m.group(1))
            line = ' ' * ((n // 2) * 4) + line[n:]
            if not prev_list and out and out[-1].strip() and not out[-1].lstrip().startswith(('|', '>')):
                out.append('')
            prev_list = True
        elif line.startswith('  ') and prev_list and line.strip() and not in_code:
            line = '    ' + line.lstrip()          # continuation of a nested item
        else:
            prev_list = bool(line.strip()) and prev_list and line.startswith(' ')
        out.append(line)
    return '\n'.join(out)

def md(path, shift=1):
    if not os.path.exists(path):
        return '<p class="pending">Coming in the next update.</p>'
    t = norm_md(open(path, encoding='utf-8').read())
    t = re.sub(r'(?m)^((?:>\s*)*)#(?=[^\s#])', r'\1\\#', t)  # '#astrology' is a hashtag, not a heading
    h = markdown.markdown(t, extensions=['tables', 'sane_lists'])
    for lvl in range(5, 0, -1):
        h = h.replace(f'<h{lvl}>', f'<h{min(lvl+shift,6)}>').replace(f'</h{lvl}>', f'</h{min(lvl+shift,6)}>')
    h = h.replace('<table>', '<div class="tw"><table>').replace('</table>', '</table></div>')
    h = h.replace('[ASSUMPTION]', '<span class="asm">[ASSUMPTION]</span>')
    return h

def md_parts(path):
    t = open(path, encoding='utf-8').read()
    parts = {}
    for chunk in re.split(r'(?m)^## ', t):
        if not chunk.strip():
            continue
        title, _, body = chunk.partition('\n')
        h = markdown.markdown(norm_md(body), extensions=['tables', 'sane_lists'])
        for lvl in range(5, 0, -1):
            h = h.replace(f'<h{lvl}>', f'<h{min(lvl+1,6)}>').replace(f'</h{lvl}>', f'</h{min(lvl+1,6)}>')
        h = h.replace('<table>', '<div class="tw"><table>').replace('</table>', '</table></div>')
        h = h.replace('[ASSUMPTION]', '<span class="asm">[ASSUMPTION]</span>')
        parts[title.strip()] = h
    return parts

def svgfile(name, label='AGS logo'):
    p = D + 'marks/' + name
    if not os.path.exists(p):
        return ''
    s = open(p).read()
    s = re.sub(r'<title>.*?</title>', '', s)
    return s.replace('<svg ', f'<svg role="img" aria-label="{label}" ', 1)

# ---------- glyph sprite ----------
sprite, glyphs = '', []
if os.path.exists(D + 'glyphs/sprite.svg'):
    s = open(D + 'glyphs/sprite.svg').read()
    s = re.sub(r'<\?xml[^>]*>', '', s)
    sprite = re.sub(r'<svg', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"', s, count=1)
if os.path.exists(D + 'glyphs/glyphs.json'):
    glyphs = json.load(open(D + 'glyphs/glyphs.json'))
    if isinstance(glyphs, dict):
        glyphs = glyphs.get('glyphs', [])
have = {g.get('id') for g in glyphs}
def gl(gid, cls='gl'):
    if gid in have:
        return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#ags-{gid}"/></svg>'
    fb = {'planet-venus': '♀', 'planet-mars': '♂', 'sign-taurus': '♉', 'aspect-square': '□', 'planet-saturn': '♄', 'planet-mercury': '☿', 'sign-libra': '♎', 'planet-sun': '☉'}
    return f'<span class="glf">{fb.get(gid, "•")}&#xFE0E;</span>'

# ---------- illustrations ----------
def have_illo(name):
    return os.path.exists(D + 'illos/' + name)
def illo_inline(name):
    if not have_illo(name):
        return ''
    s = re.sub(r'<\?xml[^>]*>', '', open(D + 'illos/' + name).read())
    s = recolour(s)
    # make ids unique per inclusion so repeated stickers don't clash
    illo_inline.n = getattr(illo_inline, 'n', 0) + 1
    pre = f'i{illo_inline.n}-'
    ids = set(re.findall(r'id="([^"]+)"', s))
    for i in ids:
        s = s.replace(f'id="{i}"', f'id="{pre}{i}"').replace(f'#{i})', f'#{pre}{i})').replace(f'"#{i}"', f'"#{pre}{i}"')
    return s
def illo_img(name, alt=''):
    if not have_illo(name):
        return f'<div class="illo-missing">{html.escape(alt or name)}</div>'
    return f'<img src="illos/{name}" alt="{html.escape(alt)}" loading="lazy">'
def pk(name, cls, style=''):
    st = f' style="{style}"' if style else ''
    return f'<div class="pk {cls}"{st}>{illo_img(name, "")}</div>'

# ---------- the illustration library (scratchpad/ags/library) ----------
import subprocess
LIBD = D + 'library/'
subprocess.run(['node', LIBD + 'tools/build.cjs'], check=False, capture_output=True)
LIB = json.load(open(LIBD + 'out/index.json')) if os.path.exists(LIBD + 'out/index.json') else {}
SET_ORDER = [('scenes', 'Scenes', 'chartreuse'), ('planets', 'Planets', 'chartreuse'), ('aspects', 'Aspects', 'chartreuse'),  # the signs set retired 1 Jan 2027
             ('houses', 'Houses', 'sky'), ('angles', 'Angles', 'sky'), ('points', 'Points', 'purple'), ('elements', 'Elements', 'chartreuse'),
             ('modes', 'Modes', 'purple'), ('techniques', 'Techniques', 'sky')]
DEF_CW = {k: cw for k, _, cw in SET_ORDER}
import urllib.parse
CWMAP = {
  'chartreuse': {'A': '#D7DC38', 'B': '#C4BBFE', 'C': '#9FBBDA', 'D': '#8F69AF', 'W': '#FFF3E7', 'R': '#F14141', 'K': '#340404'},
  'purple':     {'A': '#C4BBFE', 'B': '#D7DC38', 'C': '#9FBBDA', 'D': '#8F69AF', 'W': '#FFF3E7', 'R': '#F14141', 'K': '#340404'},
  'sky':        {'A': '#9FBBDA', 'B': '#D7DC38', 'C': '#C4BBFE', 'D': '#8F69AF', 'W': '#FFF3E7', 'R': '#F14141', 'K': '#340404'},
  'mono':       {'A': '#FFF3E7', 'B': '#F1EAE0', 'C': '#FFF3E7', 'D': '#F1EAE0', 'W': '#FFF3E7', 'R': '#340404', 'K': '#340404'}}
def tpl_src(st, name):
    p = f'{LIBD}src/{st}/{name}.svg'
    if not os.path.exists(p):
        return None
    t = open(p, encoding='utf-8').read()
    t = re.sub(r'<!--.*?-->', '', t, flags=re.S)
    t = re.sub(r'>\s+<', '><', t).strip()
    return re.sub(r'\s{2,}', ' ', t)
EXTRA_CW = {'butter': {'A': '#FBE38E', 'B': '#FBE38E', 'C': '#FBE38E', 'D': '#8F69AF', 'W': '#FFF3E7', 'R': '#F14141', 'K': '#340404'}}  # stickers only
def colour_svg(t, cw):
    for k, v in (CWMAP.get(cw) or EXTRA_CW[cw]).items():
        t = t.replace(f'#{k}#', v)
    return t if 'xmlns=' in t else t.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"', 1)
def data_uri(svg):
    return 'data:image/svg+xml;charset=utf-8,' + urllib.parse.quote(svg, safe=' /:=;,-_.')
def have_lib(st, name):
    return os.path.exists(f'{LIBD}src/{st}/{name}.svg')
def lib_img(st, name, cw='chartreuse', alt=''):
    t = tpl_src(st, name)
    if not t:
        return f'<div class="illo-missing">{html.escape(alt or name)}</div>'
    return f'<img src="{data_uri(colour_svg(t, cw))}" alt="{html.escape(alt)}">'
def lib_pk(st, name, cw, cls='', style=''):
    stl = f' style="{style}"' if style else ''
    return f'<div class="pk {cls}"{stl}>{lib_img(st, name, cw)}</div>'
def lib_sticker(name, style, cw='chartreuse'):
    return f'<div class="stkr" style="{style}">{lib_img("stickers", name, cw)}</div>'

# ---------- the signs, in Maison Tarot's designs (rendered by signs/render-signs.mjs with Maison Tarot's design machine) ----------
SIGND = D + 'assets/signs/'
SIGN_NAMES = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
SIGN_DESIGNS = [('line', 'Line', 0), ('brush', 'Brush', 0), ('stipple', 'Stipple', 0), ('halftone', 'Halftone', 0), ('mosaic', 'Mosaic', 0),
                ('constellation', 'Constellation', 0), ('woodcut', 'Woodcut', 0), ('paper-cut', 'Paper cut', 0),
                ('topographic', 'Contour lines', 1), ('op-art', 'Ruled lines', 1), ('scratchboard', 'Scratchboard', 1), ('stencil', 'Stencil', 1)]
SIGN_INKS = [('#340404', 'Oxblood'), ('#000000', 'Black'), ('#FFFFFF', 'White'), ('#FFF3E7', 'Cream'), ('#C4BBFE', 'Purple'),
             ('#8F69AF', 'Deep purple'), ('#D7DC38', 'Chartreuse'), ('#9FBBDA', 'Sky')]
SIGN_GROUNDS = [('none', 'Transparent'), ('#F1EAE0', 'Oat'), ('#FFF3E7', 'Cream'), ('#C4BBFE', 'Purple'), ('#D7DC38', 'Chartreuse'),
                ('#FBE38E', 'Butter'), ('#9FBBDA', 'Sky'), ('#340404', 'Oxblood'), ('#000000', 'Black'), ('#FFFFFF', 'White')]
def sign_slug(i, n):
    return f'{i + 1:02d}-{n}'
TILE = 360
def grid_of(n):
    cols = 4 if n <= 12 else 5
    return cols, (n + cols - 1) // cols
def write_sheet(base, design, slugs):
    """one preview sheet per design: an artifact version holds at most 512 files, so the 360 px previews share a file"""
    from PIL import Image
    cols, rows = grid_of(len(slugs))
    sheet = Image.new('LA', (cols * TILE, rows * TILE), (255, 0))
    for i, s in enumerate(slugs):
        sheet.paste(Image.open(f'{OUT}{base}/t/{design}/{s}.png'), ((i % cols) * TILE, (i // cols) * TILE))
    os.makedirs(f'{OUT}{base}/s', exist_ok=True)
    sheet.save(f'{OUT}{base}/s/{design}.png', optimize=True)
def write_sign_assets():
    """the page's files: one master per picture (the 8-bit grey white-on-black PNG, exactly as rendered) and a 360 px
    alpha thumbnail the page uses as a mask, so any ink colour shows without another file"""
    from PIL import Image
    made = 0
    for d, _, _ in SIGN_DESIGNS:
        os.makedirs(f'{OUT}signs/m/{d}', exist_ok=True); os.makedirs(f'{OUT}signs/t/{d}', exist_ok=True)
        for i, n in enumerate(SIGN_NAMES):
            src = f'{SIGND}{d}/{sign_slug(i, n)}--white-on-black.png'
            m, t = f'{OUT}signs/m/{d}/{sign_slug(i, n)}.png', f'{OUT}signs/t/{d}/{sign_slug(i, n)}.png'
            if not os.path.exists(src):
                continue
            if not os.path.exists(m) or os.path.getmtime(m) < os.path.getmtime(src):
                shutil.copy(src, m)
            if not os.path.exists(t) or os.path.getmtime(t) < os.path.getmtime(src):
                light = Image.open(src).convert('L').resize((360, 360), Image.LANCZOS)
                alpha = light.point(lambda v: max(0, min(255, round((v - 90) * 255 / 110)))) if d == 'mosaic' else light
                Image.merge('LA', (Image.new('L', light.size, 255), alpha)).save(t, optimize=True)
                made += 1
    for d, _, _ in SIGN_DESIGNS:
        write_sheet('signs', d, [sign_slug(k, n) for k, n in enumerate(SIGN_NAMES)])
    return made
# ---------- the sign and planet illustrations (the myth series, drawn with Maison Tarot's design machine) ----------
MYTHD = ASTRO + 'media/myths/feed/'   # read only: copied into the kit page, never into this repo
MYTHS = [('aries', 'phrixus-and-the-golden-ram', 'The golden ram'), ('taurus', 'europa-and-the-bull', 'Europa and the bull'),
         ('gemini', 'castor-and-pollux', 'Castor and Pollux'), ('cancer', 'the-crab-of-the-hydra', 'The crab of the Hydra'),
         ('leo', 'heracles-and-the-nemean-lion', 'Heracles and the Nemean lion'), ('virgo', 'astraea-the-star-maiden', 'Astraea, the star maiden'),
         ('libra', 'the-scales-of-astraea', 'The scales of Astraea'), ('scorpio', 'orion-and-the-scorpion', 'Orion and the scorpion'),
         ('sagittarius', 'the-centaur-archer', 'The centaur archer'), ('capricorn', 'the-sea-goat', 'The sea-goat'),
         ('aquarius', 'ganymede-the-water-bearer', 'Ganymede, the water bearer'), ('pisces', 'two-fish-bound-by-a-cord', 'Two fish bound by a cord'),
         ('sun', 'helios-drives-the-sun-chariot', 'Helios drives the sun chariot'), ('moon', 'selene-and-endymion', 'Selene and Endymion'),
         ('mercury', 'hermes-messenger-of-the-gods', 'Hermes, messenger of the gods'), ('venus', 'aphrodite-goddess-of-love', 'Aphrodite, goddess of love'),
         ('mars', 'ares-god-of-war', 'Ares, god of war'), ('jupiter', 'zeus-with-the-thunderbolt', 'Zeus with the thunderbolt'),
         ('saturn', 'saturn-with-the-sickle', 'Saturn with the sickle'), ('uranus', 'caelus-spreads-the-sky', 'Caelus spreads the sky'),
         ('neptune', 'poseidon-god-of-the-sea', 'Poseidon, god of the sea'), ('pluto', 'hades-enthroned-with-cerberus', 'Hades enthroned, with Cerberus'),
         ('chiron', 'chiron-teaches-achilles-the-lyre', 'Chiron teaches Achilles the lyre'), ('lilith', 'lilith-queen-of-the-night', 'Lilith, queen of the night'),
         ('the-sky', 'atlas-carries-the-heavens', 'Atlas carries the heavens')]
MYTH_DESIGNS = [x for x in SIGN_DESIGNS if not x[2]]
def myth_slug(i):
    return f'{i + 1:02d}-{MYTHS[i][0]}'
def myth_name(i):
    return {'the-sky': 'The sky'}.get(MYTHS[i][0], MYTHS[i][0].capitalize())
def write_myth_assets():
    """one master per picture (Astro Study's white-on-black PNG, byte for byte) and a 360 px alpha thumbnail"""
    from PIL import Image
    made = 0
    for d, _, _ in MYTH_DESIGNS:
        os.makedirs(f'{OUT}myths/m/{d}', exist_ok=True); os.makedirs(f'{OUT}myths/t/{d}', exist_ok=True)
        for i, (sign, subj, _) in enumerate(MYTHS):
            src = f'{MYTHD}{d}/{subj}--white-on-black.png'
            m, t = f'{OUT}myths/m/{d}/{myth_slug(i)}.png', f'{OUT}myths/t/{d}/{myth_slug(i)}.png'
            if not os.path.exists(m) or os.path.getmtime(m) < os.path.getmtime(src):
                shutil.copy(src, m)
            if not os.path.exists(t) or os.path.getmtime(t) < os.path.getmtime(src):
                light = Image.open(src).convert('L').resize((360, 360), Image.LANCZOS)
                alpha = light.point(lambda v: max(0, min(255, round((v - 90) * 255 / 110)))) if d == 'mosaic' else light
                Image.merge('LA', (Image.new('L', light.size, 255), alpha)).save(t, optimize=True)
                made += 1
    for d, _, _ in MYTH_DESIGNS:
        write_sheet('myths', d, [myth_slug(k) for k in range(len(MYTHS))])
    return made
def folder_mb(base, designs):
    if os.path.isdir(f'{OUT}{base}/p'):
        return max(1, round(sum(os.path.getsize(f'{OUT}{base}/p/{d}.bin') for d, _, _ in designs) / 1e6))
    tot = sum(os.path.getsize(f'{OUT}{base}/m/{d}/{f}') for d, _, _ in designs for f in os.listdir(f'{OUT}{base}/m/{d}'))
    return max(1, round(tot / 1e6))
def sign_mb():
    return folder_mb('signs', SIGN_DESIGNS)
def panel_html(P, base, word, words, designs, grids, default='paper-cut', pack=None):
    """a picture panel: design, ink and ground chips, tiles, ZIPs and a download sheet. grids: [(label or None, [(slug, name, sub, file)])]"""
    n_all = sum(len(g[1]) for g in grids)
    cols, rows = grid_of(n_all)
    cfg = {'designs': [[d, l, o] for d, l, o in designs], 'base': base, 'word': word, 'words': words, 'cols': cols}
    if pack:
        cfg['pack'] = pack
    dchips = ''.join(f'<button type="button" data-sgd="{d}" aria-pressed="{str(d == default).lower()}">{l}{" <small>MT</small>" if o else ""}</button>' for d, l, o in designs)
    ichips = ''.join(f'<button type="button" data-sgink="{h}" data-name="{n}" aria-pressed="{str(i == 0).lower()}"><b style="background:{h}"></b>{n}</button>' for i, (h, n) in enumerate(SIGN_INKS))
    gchips = ''.join(f'<button type="button" data-sgbg="{h}" data-name="{n}" aria-pressed="{str(i == 0).lower()}"><b class="{"chkb" if h == "none" else ""}" style="{"" if h == "none" else "background:" + h}"></b>{n}</button>' for i, (h, n) in enumerate(SIGN_GROUNDS))
    art = f'<svg class="sgart" viewBox="0 0 360 360" aria-hidden="true"><image width="{cols * TILE}" height="{rows * TILE}" filter="url(#{P}-tint)"/></svg>'
    def tile(idx, s, name, sub, file):
        extra = (f' data-sub="{html.escape(sub)}"' if sub else '') + (f' data-file="{file}"' if file else '')
        small = f'<small>{html.escape(sub)}</small>' if sub else ''
        return (f'<button type="button" class="sg" data-s="{s}" data-i="{idx}" data-name="{html.escape(name)}"{extra} aria-label="{html.escape(name)}{": " + html.escape(sub) if sub else ""}: download options">'
                f'<span class="sgbox">{art}</span><span class="sgname">{html.escape(name)}{small}</span></button>')
    gh = ''; nidx = 0
    for k, (glabel, items) in enumerate(grids):
        if glabel:
            gh += f'<p class="sglab sgglab">{html.escape(glabel)}</p>'
        gh += f'<div class="sggrid" id="{P}grid{k + 1 if k else ""}">' + ''.join(tile(nidx + q, *it) for q, it in enumerate(items)) + '</div>'
        nidx += len(items)
    return (f'<div id="{P}-root" class="signs" data-cfg="{html.escape(json.dumps(cfg, separators=(",", ":")))}">'
            f'<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="{P}-tint" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="360" color-interpolation-filters="sRGB"><feFlood id="{P}-flood" flood-color="#340404"/><feComposite in2="SourceAlpha" operator="in"/></filter></svg>'
            f'<div class="sgbar"><p class="sglab" id="{P}l-d">Design</p><div class="chipset" role="group" aria-labelledby="{P}l-d">{dchips}</div>'
            f'<p class="sglab" id="{P}l-i">Ink</p><div class="chipset" role="group" aria-labelledby="{P}l-i">{ichips}</div>'
            f'<p class="sglab" id="{P}l-g">Ground</p><div class="chipset" role="group" aria-labelledby="{P}l-g">{gchips}</div></div>'
            f'<p class="sgwarn" id="{P}-warn" hidden>Low contrast: this ink and ground are hard to tell apart.</p>'
            f'{gh}'
            f'<div class="sgall"><p class="sglab">All {n_all} in this design (ZIP)</p><div class="sgzips">'
            '<button type="button" class="zip" data-zv="custom" data-zall="0">In these colours</button>'
            '<button type="button" class="zip" data-zv="black-transparent" data-zall="0">Black, transparent</button>'
            '<button type="button" class="zip" data-zv="white-transparent" data-zall="0">White, transparent</button></div>'
            f'<p class="sglab">Every design at once: {len(designs) * n_all} PNGs, about {folder_mb(base, designs)} MB (ZIP)</p><div class="sgzips">'
            '<button type="button" class="zip" data-zv="black-transparent" data-zall="1">Black, transparent</button>'
            '<button type="button" class="zip" data-zv="white-transparent" data-zall="1">White, transparent</button></div>'
            f'<p class="dlnote" id="{P}-msg" aria-live="polite"></p></div>'
            f'<dialog class="sgdlg" id="{P}-dlg" aria-labelledby="{P}d-title"><div class="sgd-in"><div class="sgd-top"><h4 id="{P}d-title">{html.escape(grids[0][1][0][1])}</h4>'
            f'<button type="button" class="sgd-x" id="{P}d-x" aria-label="Close">×</button></div>'
            f'<div class="sgd-prev sgbox">{art}</div><p class="sgd-sub" id="{P}d-sub"></p><div class="sgd-btns" id="{P}d-btns">'
            '<button type="button" class="pri" data-v="custom">In these colours</button>'
            '<button type="button" data-v="black-transparent">Black ink, transparent</button><button type="button" data-v="white-transparent">White ink, transparent</button>'
            '<button type="button" data-v="black-on-white">Black on white</button><button type="button" data-v="white-on-black">White on black</button>'
            '<button type="button" class="mt" data-v="gold-on-black">Gold on black <small>Maison Tarot’s gold</small></button>'
            '<button type="button" class="mt" data-v="gold-transparent">Gold ink, transparent <small>Maison Tarot’s gold</small></button>'
            f'</div><p class="sgd-msg" id="{P}d-msg" aria-live="polite"></p></div></dialog></div>')
# ---------- the symbols: signs, planets, points and aspects, in eight designs (Astro Study's symbol series) ----------
SYMD = ASTRO + 'media/symbols/feed/'   # read only: copied into the kit page, never into this repo
SYM_GROUPS = [('The twelve signs', ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']),
              ('The planets', ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']),
              ('The points', ['chiron', 'black-moon-lilith']),
              ('The aspects', ['conjunction', 'opposition', 'trine', 'square', 'sextile', 'quincunx', 'semi-sextile', 'semi-square', 'sesquiquadrate', 'quintile', 'biquintile'])]
SYMS = [s for _, g in SYM_GROUPS for s in g]
def sym_slug(i):
    return f'{i + 1:02d}-{SYMS[i]}'
def sym_name(s):
    return {'black-moon-lilith': 'Black Moon Lilith'}.get(s, s.replace('-', '-').capitalize())
OUT_SY = BUILD + 'symbols-page/'   # the companion page: the kit's own page holds at most 512 files, so the 280 symbols live on a page of their own
SYM_COMPANION = 'https://claude.ai/artifact/MzdaLPef7KzH52aJfNT6My'   # the symbols page
def write_sym_assets():
    """the symbols page's files: one master per picture (Astro Study's white-on-black PNG, byte for byte) and one preview sheet per design"""
    from PIL import Image
    made = 0
    for d, _, _ in MYTH_DESIGNS:
        os.makedirs(f'{OUT}symbols/m/{d}', exist_ok=True); os.makedirs(f'{OUT}symbols/t/{d}', exist_ok=True)
        for i, s in enumerate(SYMS):
            src = f'{SYMD}{d}/{s}--white-on-black.png'
            m, t = f'{OUT}symbols/m/{d}/{sym_slug(i)}.png', f'{OUT}symbols/t/{d}/{sym_slug(i)}.png'
            if not os.path.exists(m) or os.path.getmtime(m) < os.path.getmtime(src):
                shutil.copy(src, m)
            if not os.path.exists(t) or os.path.getmtime(t) < os.path.getmtime(src):
                light = Image.open(src).convert('L').resize((360, 360), Image.LANCZOS)
                alpha = light.point(lambda v: max(0, min(255, round((v - 90) * 255 / 110)))) if d == 'mosaic' else light
                Image.merge('LA', (Image.new('L', light.size, 255), alpha)).save(t, optimize=True)
                made += 1
        write_sheet('symbols', d, [sym_slug(i) for i in range(len(SYMS))])
    if os.path.isdir(f'{OUT}symbols/p'):
        shutil.rmtree(f'{OUT}symbols/p')
    return made
def symbols_embed_html():
    link = SYM_COMPANION or '#'
    return (f'<div id="sy-embed" class="syembed" title="The symbols in eight designs"><p class="intro">The symbols have a page of their own, shown here in the kit. '
            f'If it doesn’t appear, <a href="{link}">open the symbols page</a>.</p></div>')
def symbols8_html():
    grids, k = [], 0
    for label, names in SYM_GROUPS:
        grids.append((label, [(sym_slug(k + q), sym_name(s), '', s) for q, s in enumerate(names)])); k += len(names)
    return panel_html('sy', 'symbols', 'symbol', 'symbols', MYTH_DESIGNS, grids)

# ---------- the extras: the centaur archer in every design and twelve more styles, and the plain silhouettes ----------
MYTHX = ASTRO + 'media/myths/'
MONO = [('line', 'Line'), ('brush', 'Brush'), ('stipple', 'Stipple'), ('halftone', 'Halftone'), ('mosaic', 'Mosaic'), ('constellation', 'Constellation'),
        ('woodcut', 'Woodcut'), ('paper-cut', 'Paper cut'), ('topographic', 'Contour lines'), ('op-art', 'Ruled lines'), ('scratchboard', 'Scratchboard'), ('stencil', 'Stencil')]
STYLES = [('black-figure', 'Black-figure vase'), ('red-figure', 'Red-figure vase'), ('cameo', 'Cameo'), ('coin', 'Coin'), ('star-atlas', 'Star atlas'), ('line-art', 'Line art'),
          ('stained-glass', 'Stained glass'), ('risograph', 'Risograph'), ('mosaic', 'Mosaic'), ('paper-cut', 'Paper cut'), ('stipple', 'Stipple'), ('woodcut', 'Woodcut')]
def write_extras():
    from PIL import Image
    os.makedirs(f'{OUT}myths/x/mono', exist_ok=True); os.makedirs(f'{OUT}myths/x/styles', exist_ok=True)
    def sheet(paths, out, mode, fmt):
        cols, rows = grid_of(len(paths)) if len(paths) > 12 else (4, 3)
        im = Image.new('RGB', (cols * TILE, rows * TILE), 'white')
        for i, p in enumerate(paths):
            t = Image.open(p)
            if t.mode in ('RGBA', 'LA'):
                base = Image.new('RGBA', t.size, (0, 0, 0, 255) if 'mono' in p else (255, 255, 255, 255)); base.alpha_composite(t.convert('RGBA')); t = base
            im.paste(t.convert('RGB').resize((TILE, TILE), Image.LANCZOS), ((i % cols) * TILE, (i // cols) * TILE))
        (im.convert('L') if mode == 'L' else im).save(out, **({'quality': 86} if fmt == 'jpg' else {'optimize': True}))
    for d, _ in MONO:
        shutil.copy(f'{MYTHX}mono/{d}--the-centaur-archer.png', f'{OUT}myths/x/mono/{d}.png')
    for s, _ in STYLES:
        shutil.copy(f'{MYTHX}styles/{s}--the-centaur-archer.jpg', f'{OUT}myths/x/styles/{s}.jpg')
    sheet([f'{MYTHX}mono/{d}--the-centaur-archer.png' for d, _ in MONO], f'{OUT}myths/x/mono-sheet.png', 'L', 'png')
    sheet([f'{MYTHX}styles/{s}--the-centaur-archer.jpg' for s, _ in STYLES], f'{OUT}myths/x/styles-sheet.jpg', 'RGB', 'jpg')
    sil = [subj for _, subj, _ in MYTHS]
    sheet([f'{MYTHX}silhouettes/{s}--black-on-white.png' for s in sil], f'{OUT}myths/x/silhouettes-sheet.png', 'L', 'png')
    import zipfile
    zp = f'{OUT}myths/x/ags-myth-silhouettes.zip'
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
        for s in sil:
            for ext in ('.svg', '--black-on-white.png', '--white-on-black.png'):
                z.write(f'{MYTHX}silhouettes/{s}{ext}', f'silhouettes/{s}{ext}')
def extras_html():
    def tiles(items, folder, sheetf, ext, cols=4, rows=3):
        out = []
        for i, (k, label) in enumerate(items):
            x, y = (i % cols) * 100 / (cols - 1), (i // cols) * 100 / (rows - 1)
            out.append(f'<button type="button" class="xt" data-href="myths/x/{folder}/{k}.{ext}" data-file="ags-illustration-sagittarius-the-centaur-archer-{k}.{ext}" aria-label="The centaur archer, {html.escape(label)}: download">'
                       f'<span class="xbox" style="background-image:url(myths/x/{sheetf});background-size:{cols * 100}% {rows * 100}%;background-position:{x:.4f}% {y:.4f}%"></span><span class="sgname">{html.escape(label)}</span></button>')
        return ''.join(out)
    return ('<h3 class="h3x">The centaur archer in every design</h3>'
            '<p class="intro">Sagittarius’s centaur is drawn in all twelve designs, Maison Tarot’s own four included. White on black, 2000 × 2000 px. Tap one to download it.</p>'
            f'<div class="xwrap"><div class="xgrid">{tiles(MONO, "mono", "mono-sheet.png", "png")}</div><p class="dlnote xmsg" aria-live="polite"></p></div>'
            '<h3 class="h3x">The centaur archer in twelve more styles</h3>'
            '<p class="intro">Style studies in colour: Greek vases, a cameo, a coin, a star atlas, stained glass, risograph and more. JPG, 2000 × 2000 px. Some carry a word, like SAGITTARIUS.</p>'
            f'<div class="xwrap"><div class="xgrid">{tiles(STYLES, "styles", "styles-sheet.jpg", "jpg")}</div><p class="dlnote xmsg" aria-live="polite"></p></div>'
            '<h3 class="h3x">The plain silhouettes</h3>'
            '<p class="intro">All 25 pictures as flat shapes: SVG, black on white and white on black.</p>'
            '<div class="xwrap"><img class="xsheet" src="myths/x/silhouettes-sheet.png" alt="The 25 silhouettes: the ram, the bull, the twins, the crab, the lion, the maiden, the scales, the scorpion, the centaur archer, the sea-goat, the water bearer, the two fish and the planets’ gods" width="1800" height="1800" loading="lazy">'
            '<div class="sgzips"><button type="button" class="zip xt" data-href="myths/x/ags-myth-silhouettes.zip" data-file="ags-myth-silhouettes.zip">Download all 25 silhouettes (ZIP)</button></div>'
            '<p class="dlnote xmsg" aria-live="polite"></p></div>')
# ---------- the logo family (tools/logo_family.py draws the files in marks/family) ----------
LOGOD = D + 'marks/family/'
def logo_family_html():
    fam = json.load(open(LOGOD + 'family.json'))
    titles = {l['id']: l['title'] for l in fam['logos']}
    out = []
    for v in fam['versions']:
        tiles = []
        for f in v['files']:
            lid = f.split('-')[2]; png = f.replace('.svg', '.png'); label = html.escape(titles[lid] + ', ' + v['title'].lower())
            tiles.append(f'<figure class="lgt"><img src="files/logo/{f}" alt="AGS, {label}" width="400" height="400" loading="lazy"><figcaption>{titles[lid]}</figcaption>'
                         f'<div class="lgb"><button type="button" class="lgx" data-href="files/logo/{f}" data-file="{f}" aria-label="Download {label} as SVG">SVG</button>'
                         f'<button type="button" class="lgx" data-href="files/logo/png/{png}" data-file="{png}" aria-label="Download {label} as PNG">PNG</button></div></figure>')
        gb = ' gb' if v.get('ground') == 'beige' else ''   # beige logos sit on oat, so their circle shows
        out.append(f'<p class="sglab lgrow">{html.escape(v["title"])}</p><div class="lggrid{gb}">{"".join(tiles)}</div>')
    return ''.join(out)
def logo_roles_html():
    fam = json.load(open(LOGOD + 'family.json'))
    return '<ul class="lgroles">' + ''.join(f'<li><strong>{l["title"]}:</strong> {l["role"]}</li>' for l in fam['logos']) + '</ul>'
def signs_html():
    return panel_html('sg', 'signs', 'sign', 'signs', SIGN_DESIGNS, [(None, [(sign_slug(i, n), n.capitalize(), '', '') for i, n in enumerate(SIGN_NAMES)])])
def myths_html():
    items = [(myth_slug(i), myth_name(i), MYTHS[i][2], f'{MYTHS[i][0]}-{MYTHS[i][1]}') for i in range(len(MYTHS))]
    return panel_html('my', 'myths', 'illustration', 'illustrations', MYTH_DESIGNS, [('The twelve signs', items[:12]), ('The planets and points', items[12:])])
def sign_pk(design, n, style, ink='#340404'):
    i = SIGN_NAMES.index(n); cols, rows = grid_of(len(SIGN_NAMES)); fid = 'sgk-' + ink.lstrip('#').lower()
    return (f'<svg class="sgpk" style="{style}" viewBox="0 0 360 360" role="img" aria-label="{n.capitalize()}"><filter id="{fid}" filterUnits="userSpaceOnUse" x="0" y="0" width="360" height="360" color-interpolation-filters="sRGB">'
            f'<feFlood flood-color="{ink}"/><feComposite in2="SourceAlpha" operator="in"/></filter><image href="signs/s/{design}.png" x="{-(i % cols) * TILE}" y="{-(i // cols) * TILE}" width="{cols * TILE}" height="{rows * TILE}" filter="url(#{fid})"/></svg>')

C = json.load(open(D + 'contrast.json'))
contrast, PAL = C['contrast'], C['palette']

# ---------- pieces ----------
def strike(text):
    return (f'<span class="x">{text}<svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true">'
            f'<path d="M1 13 C 22 8, 48 15, 70 9 S 92 8, 99 7"/></svg></span>')
def br(t):
    return f'<span class="br">{t}</span>'
# the balanced twinkle, the star of the logo family, for the small marks in templates
def lstar():
    pts = []
    for a, R, hw in [(-90 + i * 90, 142, 27) for i in range(4)] + [(-45 + i * 90, 104, 21) for i in range(4)]:
        f = 46 / 142; t = math.radians(a); dx, dy = math.cos(t), math.sin(t); px, py = -dy, dx; cx = cy = 50
        q = [(cx + px * hw * f, cy + py * hw * f), (cx + dx * R * f, cy + dy * R * f), (cx - px * hw * f, cy - py * hw * f), (cx - dx * hw * f * .6, cy - dy * hw * f * .6)]
        pts.append('M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + 'Z')
    return f'<svg class="lstar" viewBox="0 0 100 100" aria-hidden="true"><path d="{"".join(pts)}" fill="currentColor" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"/></svg>'
def foot(line='Astrology, parsed.'):
    return f'<div class="foot"><span class="logo">AGS{lstar()}</span><span class="fl">{line or ""}</span></div>'

def wheel_svg():
    cx = cy = 200; R1, R2 = 182, 120
    out = ['<svg class="wheel" viewBox="0 0 400 400" role="img" aria-label="A chart drawn the AGS way: twelve house contexts, the frame lines, Venus and Mars as verb dots, and the connector between them labelled argues with">']
    out.append(f'<circle cx="{cx}" cy="{cy}" r="{R1}" class="w-ring"/><circle cx="{cx}" cy="{cy}" r="{R2}" class="w-ring"/>')
    for k in range(12):
        a = math.radians(180 + k * 30)
        x1, y1 = cx + R2 * math.cos(a), cy - R2 * math.sin(a)
        x2, y2 = cx + R1 * math.cos(a), cy - R1 * math.sin(a)
        out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" class="{"w-frame" if k in (0, 3, 6, 9) else "w-cusp"}"/>')
        am = math.radians(180 + k * 30 + 15)
        out.append(f'<text x="{cx + 151*math.cos(am):.1f}" y="{cy - 151*math.sin(am) + 5:.1f}" class="w-num">{k+1}</text>')
    out.append(f'<line x1="{cx-R2}" y1="{cy}" x2="{cx+R2}" y2="{cy}" class="w-axis"/><line x1="{cx}" y1="{cy-R2}" x2="{cx}" y2="{cy+R2}" class="w-axis"/>')
    for lab, x, y in (('ASC', 8, cy - 8), ('DSC', 352, cy - 8), ('MC', cx + 6, 22), ('IC', cx + 6, 392)):
        out.append(f'<text x="{x}" y="{y}" class="w-lab">{lab}</text>')
    pts = {}
    for name, deg in (('Venus', 375), ('Mars', 465)):
        a = math.radians(deg); pts[name] = (cx + 96 * math.cos(a), cy - 96 * math.sin(a))
    (vx, vy), (mx, my) = pts['Venus'], pts['Mars']
    out.append(f'<line x1="{vx:.1f}" y1="{vy:.1f}" x2="{mx:.1f}" y2="{my:.1f}" class="w-conn"/>')
    out.append(f'<text x="{(vx+mx)/2-32:.1f}" y="{(vy+my)/2+32:.1f}" class="w-connlab">argues with</text>')
    for name, (px, py) in pts.items():
        gid = 'planet-venus' if name == 'Venus' else 'planet-mars'
        out.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="18" class="w-dot"/>')
        if gid in have:
            out.append(f'<use href="#ags-{gid}" x="{px-11:.1f}" y="{py-11:.1f}" width="22" height="22" class="w-gl"/>')
        else:
            out.append(f'<text x="{px:.1f}" y="{py+6:.1f}" class="w-glf">{"♀" if name=="Venus" else "♂"}&#xFE0E;</text>')
    out.append(f'<text x="{vx+24:.1f}" y="{vy+30:.1f}" class="w-verb">evaluates</text>')
    out.append(f'<text x="{mx-86:.1f}" y="{my-24:.1f}" class="w-verb">initiates</text>')
    out.append('</svg>')
    return ''.join(out)

# ---------- templates ----------
def tpl_redpen():
    return f'''<div class="art r45 cream"><span class="folio">No. 001 · A1</span><span class="tag tg-red">Red pen</span>
<div class="mid"><p class="h">Venus {strike("= love.")}</p><p class="note-red">A keyword, not a sentence.</p>
<p class="h">Venus {br("evaluates")}.</p><p class="b" style="max-width:60%">Love is one of the things she evaluates. So are taste, worth and who gets your time.</p></div>
{lib_pk("planets", "venus", "chartreuse", "", "right:2cqw;bottom:12cqw;width:42%")}{foot()}</div>'''

def tpl_parse(r='r11', no='No. 002 · A2'):
    return f'''<div class="art {r} inkt"><span class="folio">{no}</span><span class="tag tg-char">Parse this</span>
<div class="cen"><div class="strip"><span class="chip v">[{gl("planet-venus")} Venus]</span><span class="chip m">[{gl("sign-taurus")} in Taurus]</span><span class="chip c">[in the 7th]</span></div>
<p class="h sm" style="margin-top:5cqw"><i class="barin"></i>values steadily, in <span style="white-space:nowrap">one-to-one</span> partnership.</p></div>{foot()}</div>'''

def tpl_photo():
    return f'''<div class="art r45 sky"><div class="mid" style="top:9cqw;text-align:center"><p class="h md">Your Sun sign is {br("one word")}.</p></div>
<div class="ph" style="left:9cqw;right:9cqw;top:36cqw;bottom:16cqw">your photo: you laughing in the sun, a printed chart in hand</div>{foot("Read the whole sentence.")}</div>'''

def tpl_quote(colour='butter'):
    return f'''<div class="art r45 {colour}"><span class="folio">Hot take · No. 005</span><div class="cen" style="left:13cqw"><i class="qbar"></i><p class="h xl">Keywords aren’t a language.</p><p class="b">We correct sentences, not people.</p></div>''' + foot() + '</div>'

def tpl_statement():
    return f'''<div class="art r45 inkt stmt"><span class="folio">No. 006 · A1</span>
<div class="mid" style="top:24cqw"><p class="st-lab">Correction:</p><p class="st-line">Your Sun sign was never the whole sentence.</p></div>{foot("Read the whole sentence.")}</div>'''

def tpl_carousel():
    cover = f'''<div class="art r45 lchar"><span class="folio">No. 003 · 1/7</span><span class="tag tg-ink">Parse this · A1</span>
<div class="mid"><p class="h xl" style="max-width:90%">Parse your Venus in three steps.</p></div>{lib_pk("planets", "venus", "purple", "", "right:3cqw;bottom:11cqw;width:52%")}{foot("")}</div>'''
    inner = f'''<div class="art r45 cream"><span class="folio">No. 003 · 3/7</span><span class="tag tg-butter">Step 2 · find how</span>
<div class="mid"><p class="h md">The sign is the {br("modifier")}.</p>
<p class="b">It changes how Venus evaluates, never what she is. Taurus: steadily, built to last.</p>
<div class="strip" style="margin-top:4cqw"><span class="chip v">[{gl("planet-venus")} evaluates]</span><span class="chip m">[{gl("sign-taurus")} steadily]</span><span class="chip c ghost">[where?]</span></div></div>
{sign_pk("paper-cut", "taurus", "right:5cqw;bottom:13cqw;width:33%")}{foot()}</div>'''
    close = f'''<div class="art r45 lav"><span class="folio">No. 003 · 7/7</span><span class="tag tg-ink">Homework</span>
<div class="mid"><p class="h md">Parse a friend’s Venus.</p><p class="b">Ask first. Find the verb, the modifier, the context. Write one sentence. Send it to them.</p></div>
{lib_sticker("practised", "right:5cqw;bottom:14cqw;width:32%;transform:rotate(8deg)", "butter")}
<p class="b sm" style="position:absolute;left:7cqw;bottom:16cqw;max-width:52%;margin:0">Save this for when someone asks what their Venus means.</p>{foot()}</div>'''
    return cover, inner, close

def tpl_practice():
    steps = ['Find the verb: which planet?', 'Find the modifier: which sign?', 'Find the context: which house?', 'Write one sentence.', 'Read it to them. Ask: does it fit?']
    lis = ''.join(f'<li><i></i>{s}</li>' for s in steps)
    return f'''<div class="art r45 butter"><span class="folio">No. 004 · B1</span><span class="tag tg-lav">Homework</span>
<div class="mid"><p class="h md">Practise on a real person.</p><p class="b sm">With their OK. Five minutes.</p><ol class="ticks">{lis}</ol></div>
{lib_sticker("practised", "right:4cqw;bottom:11cqw;width:27%;transform:rotate(-10deg)")}{foot()}</div>'''

def tpl_loved():
    return f'''<div class="art r45 butter"><div class="mid" style="top:11cqw;text-align:center"><p class="h md">Practise on the people you love, {br("with their OK")}.</p></div>
{lib_pk("scenes", "practise-with-a-friend", "purple", "", "left:50%;bottom:13cqw;width:68%;transform:translateX(-50%)")}{foot()}</div>'''

def tpl_flatlay():
    return f'''<div class="art r45 char"><div class="ph" style="left:7cqw;right:7cqw;top:7cqw;bottom:16cqw">your photo, from above, on chartreuse paper: a purple notebook, a red pen, index cards, a printed chart</div>
{lib_sticker("field-notes", "right:3cqw;top:3cqw;width:30%;transform:rotate(9deg)")}{foot("Field notes, every miss.")}</div>'''

def tpl_meet():
    return f'''<div class="art r45 lav"><div class="mid" style="top:8cqw"><p class="h md">Every planet is a {br("verb")}.</p></div>
{lib_pk("scenes", "planet-parade", "chartreuse", "", "left:50%;bottom:11cqw;width:86%;transform:translateX(-50%)")}{foot("Meet the verbs.")}</div>'''

def tpl_story():
    return f'''<div class="art r916 lav"><div class="ph" style="left:7cqw;right:7cqw;top:88cqw;bottom:35cqw">your photo: you at your desk, laughing, a red pen in hand</div>
<div class="safe top" aria-hidden="true">keep clear</div><div class="safe bot" aria-hidden="true">keep clear</div>
<div class="story"><p class="h xl">Your Sun sign is {br("one word")}.</p><p class="b">Read the sentence.</p><span class="pill">New: Parse this</span></div></div>'''

def tpl_newsletter():
    return f'''<div class="art r31 cream nl"><div><p class="nl-name">The Proof</p><p class="nl-sub">No. 001 · from the editor’s desk · AGS | Astrology Grammar System</p></div><div class="nl-right"><div class="nl-mark">AGS<i></i></div><div class="nl-pk">{lib_img("scenes", "the-proof-newsletter", "chartreuse")}</div></div></div>'''

def tpl_thumb():
    return f'''<div class="art r169 butter thumb"><div class="th-left"><p class="h th">Venus isn’t {strike("love.")}</p><p class="note-red" style="font-size:5cqw;margin:1.4cqw 0 0 6%!important">She’s a verb.</p></div>
<div class="ph th-ph">you, holding a red pen</div>{lib_pk("planets", "venus", "purple", "", "right:31%;bottom:0;width:24%")}<span class="th-tag">AGS · lesson 1</span></div>'''

def tpl_titlecard():
    return f'''<div class="art r169 lav"><div class="tc-in">{gl("planet-venus", "gl big")}<div><p class="tc-k">Lesson 1</p><p class="h tc-h">The verb.</p></div></div>{lib_pk("planets", "mars", "chartreuse", "", "right:3cqw;bottom:2cqw;width:22%")}<span class="folio" style="top:auto;bottom:4cqw;left:5cqw;font-size:1.8cqw">AGS | Astrology Grammar System</span></div>'''

def tpl_lower():
    return '''<div class="art r169 sky lt"><div class="ph" style="left:5cqw;right:5cqw;top:5cqw;bottom:5cqw;font-size:1.8cqw">video frame</div><div class="lower" style="background:#FBE38E"><i class="lbar"></i><div><p class="lt-n">The editor</p><p class="lt-r">AGS | Astrology Grammar System</p></div></div></div>'''

def tpl_cover(n, colour, main, lines, ill, sticker, scw='chartreuse'):
    cl = ''.join(f'<li>{l}</li>' for l in lines)
    return f'''<div class="art r45 {colour} cover"><div class="cv-mast">AGS{lstar()}</div><p class="cv-issue">No. {n} · January 2027 · Read the whole sentence.</p>
<p class="h cv-main">{main}</p><ul class="cv-lines">{cl}</ul><div class="cv-ill">{lib_img(ill[0], ill[1], ill[2])}</div><div class="cv-stick">{lib_img("stickers", sticker, scw)}</div></div>'''

# ---------- colour data ----------
DET = json.load(open(OUT + 'tokens.json'))['color']['details']
CORE = [('Oat', 'Ground'), ('Cream', 'Tiles, cards, character bodies'), ('Oxblood', 'Every letter and outline; connectors'),
        ('Chartreuse', 'Verbs, the bar; shares the lead'), ('Purple', 'Modifiers; shares the lead')]
ACC = [('Butter', 'Warm accent, added 30 December: tiles, stickers, tags, name plates. No grammar role'),
       ('Light chartreuse', 'Chartreuse’s lighter twin, added 30 December: a softer tile beside full Chartreuse. No grammar role')]
EXT = [('Deep purple', 'Bracketed words on light grounds (large text), small accents'), ('Sky', 'Contexts (houses), photo skies'),
       ('Red', 'The red pen: strikes, circles, big notes'), ('White', 'Die-cut sticker edges')]
def swatches(rows):
    return ''.join(f'<div class="swc"><b style="background:{DET[n]["hex"]}"></b><p><strong>{n}</strong><br>{DET[n]["hex"]}<br><span>RGB {DET[n]["rgb"]}<br>HSL {DET[n]["hsl"]}</span><br><em>{role}</em></p></div>' for n, role in rows)
def pairrow(fg, bg, verdict):
    r = contrast[f'{fg} on {bg}']
    return f'<tr><td><span class="pp" style="color:{PAL[fg]};background:{PAL[bg]}">Aa</span></td><td>{fg} on {bg}</td><td>{r:.2f} : 1</td><td>{verdict}</td></tr>'
pairs_html = ''.join(pairrow(f, b, 'AAA, any size' if contrast[f'{f} on {b}'] >= 7 else 'AA, any size') for f, b in C['ok']) + \
             ''.join(pairrow(f, b, 'Large text and graphics only') for f, b in C['large'])
banned_html = ''.join(pairrow(f, b, 'Never for text') for f, b in C['banned'])

# ---------- profile kit ----------
PROFILES = [
 ('Instagram', 'Profile photo', 'Upload 320 × 320 or more; shows as a circle about 110 px wide', 'The seal, on lilac (green or beige)'),
 ('Instagram', 'Feed post', '4:5, 1080 × 1350. The grid shows 3:4 tiles and trims about 34 px each side', 'Scheduling tools such as Postly use Instagram’s API, which accepts 4:5 at most: 3:4 (1080 × 1440) only when posting in the app'),
 ('Instagram', 'Story', '1080 × 1920', 'Keep the top 250 px and bottom 340 px clear'),
 ('Instagram', 'Reel', '1080 × 1920', 'Keep the top 270 px, bottom 670 px and 65 px each side clear. The grid shows the centred 3:4 area'),
 ('Instagram', 'Highlight covers', '1080 × 1920 canvas', 'Icon inside the central 720 px circle'),
 ('TikTok', 'Profile photo', '200 × 200 or more', 'The seal, on lilac (green or beige)'),
 ('TikTok', 'Video', '1080 × 1920', 'Keep the top 240 px, bottom 660 px and 120 px each side clear, plus the 180 px button column on the right'),
 ('YouTube', 'Profile picture', '800 × 800', 'The seal, on lilac (green or beige)'),
 ('YouTube', 'Channel banner', '2560 × 1440 (minimum 2048 × 1152, under 6 MB)', 'Everything important inside the centred 1546 × 423'),
 ('YouTube', 'Thumbnail', '16:9; 3840 × 2160 recommended since 2025–26, minimum 640 wide', 'Four words at most'),
 ('YouTube', 'Watermark', '150 × 150 or more, under 1 MB', 'The footnote, reversed or on lilac'),
 ('X', 'Profile photo', '400 × 400', 'The seal, reversed'),
 ('X', 'Header', '1500 × 500', 'Avatar overlaps the lower left; keep text right of centre'),
 ('Threads', 'Profile photo', 'Same as Instagram', 'Mirrors Instagram if the account is Meta Verified'),
 ('Facebook', 'Page photo', '320 × 320 or more', 'Circle crop'),
 ('Facebook', 'Page cover', 'Design at 1640 × 720', 'Keep key content in the central 1280 × 624 (desktop and phone crops differ)'),
 ('Pinterest', 'Profile photo', '400 to 600 px square', 'The seal, on lilac'),
 ('Pinterest', 'Profile cover', '800 × 450 or more (16:9)', ''),
 ('Pinterest', 'Pin', '1000 × 1500 (2:3)', 'Taller pins get cut off'),
 ('LinkedIn', 'Personal photo and banner', '400 × 400 · 1584 × 396', 'The photo overlaps the banner’s lower left'),
 ('LinkedIn', 'Company logo and cover', '400 × 400 · 1128 × 191', ''),
 ('Substack', 'Logo · wordmark', '256 × 256, transparent · at least 1344 × 256', 'Wordmark no wider than 21:4'),
 ('Substack', 'Email header · social preview', '1100 × 220 transparent PNG · 1200 × 630', 'Previews may be cropped to 3:2'),
]
def profiles_table():
    rows = ''.join(f'<tr><td>{p}</td><td>{a}</td><td>{s}</td><td>{n}</td></tr>' for p, a, s, n in PROFILES)
    return f'<div class="tw"><table class="stack"><thead><tr><th>Platform</th><th>Asset</th><th>Size</th><th>Note</th></tr></thead><tbody>{rows}</tbody></table></div>'

def highlights():
    items = [('Start here', ic('sun'), 'char'), ('Parse this', ic('brackets'), 'lav'), ('Red pen', ic('pencil'), 'cream'),
             ('Field notes', ic('flask'), 'sky'), ('Homework', ic('clipboard'), 'char'), ('Glossary', ic('book'), 'lav')]
    return ''.join(f'<div class="hlc"><div class="hl-circ {c}">{inner}</div><span>{lab}</span></div>' for lab, inner, c in items)

def glyph_grid():
    if not glyphs:
        return '<p class="pending">The glyph set appears here in the next update.</p>'
    cats = {}
    for g in glyphs:
        cats.setdefault(g.get('category', 'other'), []).append(g)
    names = {'planet': 'Planets · verbs', 'sign': 'Signs · modifiers', 'aspect': 'Aspects · connectors', 'angle': 'Angles · frame', 'point': 'Points · direction and points'}
    out = []
    for c in ('planet', 'sign', 'aspect', 'angle', 'point'):
        if c in cats:
            cells = ''.join(f'<div class="gc"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ags-{g["id"]}"/></svg><span>{html.escape(g.get("name", g["id"]))}</span></div>' for g in cats[c])
            out.append(f'<h4 style="font-weight:800;margin:14px 0 6px">{names[c]}</h4><div class="ggrid {c}">{cells}</div>')
    return ''.join(out)

def lib_sets_html():
    out = [f'<button type="button" data-set="all" aria-pressed="true">All <small>{sum(len(LIB.get(k, [])) for k, _, _ in SET_ORDER)}</small></button>']
    for k, label, _ in SET_ORDER:
        if LIB.get(k):
            out.append(f'<button type="button" data-set="{k}" aria-pressed="false">{label} <small>{len(LIB[k])}</small></button>')
    return ''.join(out)
def lib_cards_html():
    out = []
    for k, label, cw in SET_ORDER:
        for it in LIB.get(k, []):
            n = it['name']; t = html.escape(it.get('title', n)); c = html.escape(it.get('caption', ''))
            out.append(f'<figure class="lcard" data-set="{k}" data-name="{n}" data-def="{cw}"><img alt="{t}" width="240" height="240"><figcaption><b>{t}</b><span>{c}</span></figcaption><button type="button" class="dl">Download SVG</button></figure>')
    return ''.join(out)
def lib_count():
    n = sum(len(LIB.get(k, [])) for k, _, _ in SET_ORDER)
    sets = sum(1 for k, _, _ in SET_ORDER if LIB.get(k))
    return f'{n} illustrations in {sets} sets, each in four colourways: {n*4} files.'
def stickers():
    return ''.join(f'<div class="stk">{lib_img("stickers", it["name"], cw, it.get("title", ""))}</div>' for it, cw in zip(LIB.get('stickers', []), ['chartreuse', 'purple', 'sky'] * 4))
def patterns():
    return ''.join(f'''<figure class="pat"><div class="patsw" role="img" aria-label="{html.escape(it.get("title", ""))}" style="background-image:url('{data_uri(colour_svg(tpl_src("patterns", it["name"]), cw))}')"></div><figcaption>{html.escape(it.get("title", it["name"]))}</figcaption></figure>''' for it, cw in zip(LIB.get('patterns', []), ['chartreuse', 'purple', 'sky']))
def lib_data_json():
    data = {k: {it['name']: tpl_src(k, it['name']) for it in LIB.get(k, [])} for k, _, _ in SET_ORDER}
    return json.dumps({'cw': CWMAP, 'lib': data}, separators=(',', ':')).replace('<', '\\u003c')

# ---------- icons ----------
ICOND = LIBD + 'src-icons/'
def icon_files(sub):
    return sorted(glob.glob(f'{ICOND}{sub}/*.svg'))
def icon_symbol(path, prefix):
    s = open(path).read()
    m = re.search(r'<svg([^>]*)>(.*)</svg>', s, re.S)
    if not m:
        return ''
    name = os.path.basename(path)[:-4]
    attrs = ' '.join(a for a in re.findall(r'(\b(?:fill|stroke|stroke-width|stroke-linecap|stroke-linejoin)="[^"]*")', m.group(1)))
    return f'<symbol id="{prefix}{name}" viewBox="0 0 24 24" {attrs}>{m.group(2)}</symbol>'
icon_sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + ''.join(icon_symbol(f, 'ic-') for f in icon_files('basic')) + ''.join(icon_symbol(f, 'hs-') for f in icon_files('houses')) + ''.join(icon_symbol(f, 'wb-') for f in icon_files('wellbeing')) + '</svg>'
HOUSE_NAMES = ['Identity', 'Resources', 'Communication', 'Home', 'Creativity', 'Daily work', 'Partnership', 'Shared resources', 'Learning, travel', 'Career', 'Friends, groups', 'Inner life']
def icons_grid(sub, prefix):
    out = []
    for f in icon_files(sub):
        n = os.path.basename(f)[:-4]
        label = n
        if sub == 'houses':
            k = int(re.sub(r'\D', '', n) or 0)
            label = f'{k} · {HOUSE_NAMES[k-1]}' if 1 <= k <= 12 else n
        out.append(f'<button type="button" class="ic" data-sym="{prefix}{n}" data-file="ags-icon-{n}" aria-label="Download the {html.escape(label)} icon"><svg aria-hidden="true"><use href="#{prefix}{n}"/></svg><span>{html.escape(label)}</span></button>')
    return ''.join(out) or '<p class="pending">The icons appear here in the next update.</p>'
def ic(name, cls='gl hl-g'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-{name}"/></svg>' if os.path.exists(f'{ICOND}basic/{name}.svg') else gl('planet-sun', cls)

# ---------- astrology symbols as icons ----------
SYM_STYLE = {'planet': ('#D7DC38', '#340404', '0'), 'sign': ('#C4BBFE', '#340404', '0'), 'aspect': ('#340404', '#FFF3E7', '0'),
             'angle': ('#FFF3E7', '#340404', '2px'), 'point': ('#9FBBDA', '#340404', '0'), 'element': ('#C4BBFE', '#340404', '0'),
             'mode': ('#D7DC38', '#340404', '0'), 'marker': ('#F14141', '#FFF3E7', '0')}
SYM_NAMES = {'planet': 'Planets · verbs', 'sign': 'Signs · modifiers', 'aspect': 'Aspects · connectors', 'angle': 'Angles · frame',
             'point': 'Points · direction', 'element': 'Elements', 'mode': 'Modes', 'marker': 'Markers'}
SPRITE_SYMS = dict(re.findall(r'<symbol id="ags-([^"]+)"[^>]*>(.*?)</symbol>', sprite, re.S))
def symbols_html():
    cats = {}
    for g in glyphs:
        if g.get('id') in SPRITE_SYMS:
            cats.setdefault(g.get('category', 'marker'), []).append(g)
    out = []
    for c in SYM_NAMES:
        if c not in cats:
            continue
        bg, fg, ring = SYM_STYLE.get(c, SYM_STYLE['marker'])
        cells = ''.join(f'<button type="button" class="sym" data-sym="ags-{g["id"]}" data-file="ags-symbol-{g["id"]}" data-bg="{bg}" data-fg="{fg}" data-ring="{ring}" style="--tile:{bg};--tfg:{fg};--ring:{ring}" aria-label="Download the {html.escape(g.get("name", g["id"]))} symbol"><span class="disc"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ags-{g["id"]}"/></svg></span><span>{html.escape(g.get("name", g["id"]))}</span></button>' for g in cats[c])
        out.append(f'<p class="symcat">{SYM_NAMES[c]} <span class="mono" style="font-weight:400;font-size:13px;color:var(--muted)">{len(cats[c])}</span></p><div class="symgrid">{cells}</div>')
    return ''.join(out)
def sym_count():
    n = sum(1 for g in glyphs if g.get('id') in SPRITE_SYMS)
    return f'{n} symbols: every planet, sign, aspect, angle, point, element and mode in the AGS definitions library.'
def write_symbol_files(dest):
    os.makedirs(dest, exist_ok=True)
    cat = {g['id']: g.get('category', 'marker') for g in glyphs}
    for gid, body in SPRITE_SYMS.items():
        attrs = 'fill="none" stroke-linecap="round" stroke-linejoin="round"'
        open(f'{dest}/{gid}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="48" height="48" {attrs} stroke="#340404" stroke-width="2">{body}</svg>\n')
        bg, fg, ring = SYM_STYLE.get(cat.get(gid, 'marker'), SYM_STYLE['marker'])
        ringel = '<circle cx="24" cy="24" r="23" fill="none" stroke="#340404" stroke-width="2"/>' if ring != '0' else ''
        open(f'{dest}/{gid}--tile.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96"><circle cx="24" cy="24" r="24" fill="{bg}"/>{ringel}<g transform="translate(9 9) scale(1.25)" {attrs} stroke="{fg}" stroke-width="2">{body}</g></svg>\n')

# ---------- assemble ----------
copybank = re.sub(r'^\s*<h2>AGS copy bank</h2>', '', md(D + 'copy-bank.md', shift=1))
v6 = md_parts(D + 'book/06-images-illustration-layout.md')
prompt_txt = open(D + 'book/07-brand-prompt.md', encoding='utf-8').read()
c_r, c_i, c_c = tpl_carousel()
covers = [tpl_cover('001', 'char', f'Venus isn’t {strike("love.")}', ['Parse your partner’s Moon (ask first)', 'False friends: the 12th house', 'Field notes: every miss, published'], ('planets', 'venus', 'purple'), 'red-pen'),
          tpl_cover('002', 'lav', 'There are no bad aspects.', ['The square, parsed', 'Conjugate Mars in 12 signs', 'Homework: your Saturn, out loud'], ('aspects', 'square', 'sky'), 'hot-take', 'butter'),
          tpl_cover('003', 'sky', 'Your Sun sign is one word.', ['Read the whole sentence', 'Glossary: modifier', 'Conversation Class opens'], ('planets', 'sun', 'chartreuse'), 'parsed')]
board = [tpl_redpen(), tpl_parse('r45', 'No. 002 · A2'), tpl_photo(), tpl_quote('lav'), c_r, tpl_loved(), tpl_flatlay(), tpl_meet(), covers[1]]
mascot = lib_img('planets', 'sun', 'chartreuse', 'The Sun, from the AGS illustration library') if have_lib('planets', 'sun') else lib_img('planets', 'venus', 'chartreuse', 'Venus, from the AGS illustration library')

PAGE = open(D + 'tools/page.html', encoding='utf-8').read()
SIGN_MADE, MYTH_MADE = write_sign_assets(), write_myth_assets()
SYM_MADE = write_sym_assets(); write_extras()
rep = {
 '{{SPRITE}}': sprite + icon_sprite, '{{MASCOT}}': mascot, '{{PK_SMALL}}': lib_img('planets', 'venus', 'chartreuse'),
 '{{LOGO_FAMILY}}': logo_family_html(), '{{LOGO_ROLES}}': logo_roles_html(), '{{LSTAR}}': lstar(), '{{LOGO_N}}': str(len(glob.glob(LOGOD + '*.svg'))),
 '{{LOGO_HEAD}}': ''.join(f'<img src="files/logo/ags-logo-{k}.svg" alt="AGS, {t}" width="400" height="400">' for k, t in (('seal-lilac-green', 'the seal'), ('footnote-lilac', 'the footnote'), ('name-lilac-green', 'the name'), ('brackets-lilac-green', 'the brackets'))),
 '{{LOGO_XAV}}': '<img src="files/logo/ags-logo-seal-reversed-green.svg" alt="" width="400" height="400">',
 '{{BOARD}}': ''.join(board),
 '{{T_REDPEN}}': tpl_redpen(), '{{T_PARSE}}': tpl_parse(), '{{T_STORY}}': tpl_story(),
 '{{T_CAR_COVER}}': c_r, '{{T_CAR_INNER}}': c_i, '{{T_CAR_CLOSE}}': c_c,
 '{{T_QUOTE}}': tpl_quote(), '{{T_STATEMENT}}': tpl_statement(), '{{T_PRACTICE}}': tpl_practice(), '{{T_NEWSLETTER}}': tpl_newsletter(),
 '{{T_THUMB}}': tpl_thumb(), '{{T_TITLE}}': tpl_titlecard(), '{{T_LOWER}}': tpl_lower(),
 '{{T_COVER1}}': covers[0], '{{T_COVER2}}': covers[1], '{{T_COVER3}}': covers[2],
 '{{CORE}}': swatches(CORE), '{{EXT}}': swatches(EXT), '{{ACC}}': swatches(ACC), '{{PAIRS}}': pairs_html, '{{BANNED}}': banned_html,
 '{{WHEEL}}': wheel_svg(),
 '{{GL_VENUS}}': gl('planet-venus'), '{{GL_MARS}}': gl('planet-mars'), '{{GL_TAURUS}}': gl('sign-taurus'), '{{GL_SQUARE}}': gl('aspect-square'),
 '{{STICKERS}}': stickers(), '{{PATTERNS}}': patterns(), '{{LIBDATA}}': lib_data_json(),
 '{{SIGNS}}': signs_html(), '{{MYTHS}}': myths_html(), '{{SYMBOLS2}}': symbols_embed_html(), '{{MYTH_EXTRAS}}': extras_html(), '{{SIGNS_JS}}': open(D + 'tools/signs.js', encoding='utf-8').read(), '{{LIB_SETS}}': lib_sets_html(), '{{LIB_CARDS}}': lib_cards_html(), '{{LIB_COUNT}}': lib_count(),
 '{{ICONS_BASIC}}': icons_grid('basic', 'ic-'), '{{ICONS_HOUSES}}': icons_grid('houses', 'hs-'), '{{ICONS_WELL}}': icons_grid('wellbeing', 'wb-'), '{{SYMBOLS}}': symbols_html(), '{{SYM_COUNT}}': sym_count(),
 '{{NOTES}}': md(D + 'book/01-reading-notes.md'), '{{GOAL}}': md(D + 'book/02-goal.md'), '{{ENEMY}}': md(D + 'book/03-enemy.md'),
 '{{VOICE}}': md(D + 'book/04-voice.md'), '{{COPY}}': copybank, '{{TYPEMD}}': md(D + 'book/05-type.md'),
 '{{IMAGES}}': v6.get('Images', ''), '{{ILLUS}}': v6.get('Illustrations', ''), '{{LAYOUT}}': v6.get('Layout', ''), '{{MOTION}}': v6.get('Motion and sound', ''),
 '{{PROMPT}}': html.escape(prompt_txt), '{{PROMPT_WORDS}}': str(len(prompt_txt.split())),
 '{{KITNOTES_JS}}': open(D + 'tools/notes.js', encoding='utf-8').read(), '{{PROFILES}}': profiles_table(), '{{HIGHLIGHTS}}': highlights(), '{{QUESTIONS}}': md(D + 'book/09-assumptions-questions.md'),
}
for k, v in rep.items():
    PAGE = PAGE.replace(k, v)
left = re.findall(r'\{\{[A-Z_0-9]+\}\}', PAGE)
open(OUT + 'index.html', 'w', encoding='utf-8').write(PAGE)
print('sign thumbnails made:', SIGN_MADE, '; illustration thumbnails made:', MYTH_MADE, '; symbol thumbnails made:', SYM_MADE)
def write_companion():
    css_src = open(D + 'tools/page.html', encoding='utf-8').read()
    keep = [ln for ln in css_src.split('\n') if re.match(r'^(\.sg|\.chipset|\.dlnote|\.zip|button\.zip|@media\(min-width:700px\)\{\.sggrid)', ln)]
    root = css_src[css_src.index(':root{'):css_src.index('}', css_src.index('--bg:light-dark')) + 1]
    tpl = open(D + 'tools/page-symbols.html', encoding='utf-8').read()
    page = tpl.replace('{{ROOT}}', root).replace('{{CSS}}', '\n'.join(keep)).replace('{{PANEL}}', symbols8_html()).replace('{{SIGNS_JS}}', open(D + 'tools/signs.js', encoding='utf-8').read())
    os.makedirs(OUT_SY, exist_ok=True)
    open(OUT_SY + 'index.html', 'w', encoding='utf-8').write(page)
    if not os.path.exists(OUT_SY + 'symbols'):
        os.symlink(OUT + 'symbols', OUT_SY + 'symbols')   # for local tests only; uploads use copies
    return len(page)
print('symbols page', write_companion(), 'bytes')

# ---------- publish folder: a few files plus one ZIP of everything ----------
import zipfile
for sub in ('illos', 'files', 'lib'):
    shutil.rmtree(OUT + sub, ignore_errors=True)
os.makedirs(OUT + 'files/logo/png')
for f in sorted(glob.glob(LOGOD + '*.svg')):
    shutil.copy(f, OUT + 'files/logo/')
for f in sorted(glob.glob(LOGOD + 'png/*.png')):
    shutil.copy(f, OUT + 'files/logo/png/')
with zipfile.ZipFile(OUT + 'files/ags-logo-family.zip', 'w', zipfile.ZIP_DEFLATED) as lz:
    for f in sorted(glob.glob(LOGOD + '*.svg')):
        lz.write(f, 'svg/' + os.path.basename(f))
    for f in sorted(glob.glob(LOGOD + 'png/*.png')):
        lz.write(f, 'png/' + os.path.basename(f))
    lz.writestr('README.txt', 'AGS logo family, chosen 1 January 2027: the seal, the footnote, the name and the brackets, on three grounds: on lilac and reversed with a green or a beige accent, on beige with a green or a lilac accent (the footnote stays two-colour). svg/: letters drawn as shapes. png/: 2000 x 2000, transparent outside the circle. One logo per piece; see the brand kit for the rules.\n')
shutil.copy(OUT + 'tokens.json', OUT + 'files/tokens.json')
if os.path.exists(D + 'glyphs/sprite.svg'):
    shutil.copy(D + 'glyphs/sprite.svg', OUT + 'files/glyphs-sprite.svg')
open(OUT + 'files/brand-prompt.txt', 'w', encoding='utf-8').write(prompt_txt)
shutil.copy(D + 'copy-bank.md', OUT + 'files/copy-bank.md')
symd = BUILD + 'tmp-symbols'
shutil.rmtree(symd, ignore_errors=True); write_symbol_files(symd)
zp = OUT + 'files/ags-brand-assets.zip'
with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
    for k in LIB:
        if k == 'signs':
            continue  # retired on 1 January 2027: the signs are now the Maison Tarot designs below
        for it in LIB[k]:
            t = tpl_src(k, it['name'])
            for cw in CWMAP:
                z.writestr(f'illustrations/{k}/{it["name"]}--{cw}.svg', colour_svg(t, cw))
    for sub in ('basic', 'houses', 'wellbeing'):
        for f in icon_files(sub):
            z.writestr(f'icons/{sub}/{os.path.basename(f)}', open(f).read().replace('currentColor', '#340404'))
    for f in sorted(glob.glob(symd + '/*.svg')):
        z.write(f, f'icons/symbols/{os.path.basename(f)}')
    for f in sorted(glob.glob(LOGOD + '*.svg')):
        z.write(f, f'logo/svg/{os.path.basename(f)}')
    for f in sorted(glob.glob(LOGOD + 'png/*.png')):
        z.write(f, f'logo/png/{os.path.basename(f)}')
    for f in ('tokens.json', 'glyphs-sprite.svg', 'brand-prompt.txt', 'copy-bank.md'):
        z.write(OUT + 'files/' + f, f)
    for f in sorted(glob.glob(SIGND + 'silhouettes/*.svg')):
        z.write(f, f'signs/silhouettes/{os.path.basename(f)}')
    nill = sum(len(LIB.get(k, [])) for k, _, _ in SET_ORDER)
    z.writestr('README.txt', f'AGS | Astrology Grammar System, brand assets, 1 January 2027.\nillustrations/<set>/<name>--<colourway>.svg: {nill} illustrations, plus stickers and patterns, each in chartreuse, purple, sky and mono.\nsigns/silhouettes/: the twelve signs as plain black shapes to recolour. The signs in Maison Tarot\'s twelve designs, every version as 2000 px PNG, download from the kit (The illustration library, The signs) or take them from the repository: docs/brand/assets/signs/. Credit them "Signs by Maison Tarot".\nicons/: basic, houses, wellbeing, symbols (plain and --tile). logo/: the logo family, SVG (letters as shapes) and 2000 px PNG. Colours are the exact palette in tokens.json.\n')
nfiles = sum(len(fs) for _, _, fs in os.walk(OUT + 'files'))
print('built', len(PAGE), 'bytes; unreplaced:', left, '; glyphs:', len(glyphs), '; library:', {k: len(v) for k, v in LIB.items()}, '; files to publish:', nfiles + 1, '; zip KB:', os.path.getsize(zp) // 1024)
