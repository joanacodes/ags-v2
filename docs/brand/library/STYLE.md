# AGS illustration library: style guide (v2)

This library replaces the first set of AGS illustrations. The client rejected that set for three reasons:
- its outlines were too thick;
- it didn't relate to astrology;
- its characters didn't make sense.

Everything here must be **clearly astrological, meaningful at a glance, and drawn with thin lines.**

The reference piece is `src/planets/venus.svg`. Render it with `node tools/build.cjs --set planets --contact` and look at `out/contact-planets.png` before you draw anything.

## Canvas and format

- One SVG per illustration: `<svg viewBox="0 0 240 240" fill="none" stroke-linecap="round" stroke-linejoin="round">`. The background is transparent.
- Keep the subject centred, with a 14-unit margin, filling about 65–80% of the canvas. Every piece should carry about the same visual weight as the Venus reference.
- Allowed elements: `path`, `circle`, `ellipse`, `rect`, `line`, `polyline`, `polygon`, `g`.
- Allowed transforms: simple `translate()`, `rotate()` and `scale()`.
- Forbidden: `<text>`, gradients, filters, `opacity`, `<image>`, `<style>`, scripts and `matrix()` transforms. Draw any letter, number or glyph as strokes.

## Colour: tokens only, never hex values

Use these tokens. The build swaps them to make four colourways: Chartreuse, Purple, Sky and Mono.

| Token | Meaning | In the Chartreuse colourway |
| --- | --- | --- |
| `#K#` | ink: every outline, and small solid details (feet, pupils) | Oxblood #340404 |
| `#A#` | the main colour: the subject's body | Chartreuse #D7DC38 |
| `#B#` | the second colour | Purple #C4BBFE |
| `#C#` | the third colour | Sky #9FBBDA |
| `#D#` | the deep accent: small areas, handles, shadows on purple things | Deep purple #8F69AF |
| `#W#` | the light body: hands, faces of objects, paper, skin | Cream #FFF3E7 |
| `#R#` | the red accent: small, at most about 5% of the area | Red #F14141 |

In **Mono**, A, C and W all become Cream, and B and D become Oat. The piece must still read in Mono, so rely on outlines rather than on contrast between fills.

## Line: thin, the main fix

- Main outlines: `stroke-width="2.5"`.
- Details: 1.5 to 2.
- Visible outlines are never thicker than 3.
- One exception, for handles: a thick `#K#` line with a thinner colour line on top, leaving a border of about 1.75. The Venus reference does this on the magnifier handle.
- Lines are smooth and confident, gently hand-drawn in feel: no jitter, no sketchy double lines.

## Characters

**Planets** are round characters built like the Venus reference:
- a circle body;
- a small round **glyph badge** (a `#W#` circle with the planet's glyph in thin strokes), so every planet is identifiable;
- a simple face: closed happy eyes (◡ ◡) or dot eyes, and a small smile;
- thin arms ending in small round `#W#` mitten hands;
- short legs ending in small `#K#` oval feet.

Give each planet the feature people know it by:
- Saturn: its rings;
- Jupiter: bands, and it is big;
- Uranus: a vertical ring;
- the Sun: rays;
- the Moon: a crescent;
- Mercury: small, with tiny wings at its feet.

**Zodiac animals** use the same face language (◡ ◡ or dots, a small smile) and simple shapes. They are friendly, never menacing.

**People** follow these rules:
- adults only;
- simple and stylised;
- dot eyes or no features, and never a recognisable person;
- skin is `#W#`, and hair is `#K#`, `#D#` or `#A#`;
- seen from the side or from behind is often best.

## Meaning: every piece must make sense

- Each idea comes from the **AGS definitions library**: `/home/user/ags-v2/knowledge/vocabulary/<type>/<id>/identity.json` and `language.json`. Read the `canonicalFunction`, `coreDomains` and `notInherent` fields there.
- Planets act out their verb: the Sun organizes, the Moon regulates, Mercury processes, Venus evaluates, Mars initiates, Jupiter expands, Saturn establishes structure, Uranus innovates, Neptune imagines, Pluto transforms.
- Never draw a stereotype the library lists under `notInherent`, such as a stubborn Taurus or a jealous Scorpio.
- **Glyphs must match the AGS glyph set.** Copy path data from `/tmp/claude-0/-home-user/c1ed0d9e-5110-517b-927d-f2b2c3cb2e15/scratchpad/ags/glyphs/<id>.svg` (24-unit grid) and place it with `transform="translate(x y) scale(s)"`. Set the stroke width so it lands at about 1.5–2 after scaling (for example `stroke-width="2"` inside `scale(0.8)`).
- **Never draw:**
  - fear, or health, death, pregnancy, money or legal imagery;
  - children;
  - tarot, crystal balls, candles, incense;
  - glitter, sparkles, purple-gradient skies, or cartoon "mystic" clichés.
- Stars appear only as small dots (r 1.4–1.8) and tiny plus marks.

## Little extras

- Allowed: small sky dots, tiny plus marks, short motion lines, a thin ground line (`#K#`, 2), and the glyph badge.
- At most one `#R#` accent per piece.

## Meta file (required)

Write `src/<set>/_meta.json` with one entry per file:

```json
{ "venus": { "title": "Venus evaluates", "caption": "One sentence: what it shows, and the library idea behind it.", "symbol": "planet-venus", "role": "verb" } }
```

- `symbol` is a glyph id from `glyphs/glyphs.json`, or `null`.
- `role` is one of: verb, modifier, context, connector, frame, direction, point, element, mode, technique, scene.

## How to work

1. Draw two pieces.
2. Run `node tools/build.cjs --set <your set> --contact` from the library folder.
3. Open `out/contact-<your set>.png` with the Read tool and look at it carefully: all four colourways, and the 64 px row.
4. Fix what you see, then carry on with the rest.
5. Before you finish, check every piece:
   - Is it thin-lined?
   - Is it clearly astrological?
   - Does it make sense without its caption?
   - Does it read in Mono and at 64 px?
   - Is it consistent with the Venus reference?
   - Does the build report "no problems"?
6. Only touch your own folder, `src/<your set>/`. Don't edit `tools/` or other sets.
