# The signs, in Maison Tarot's designs

The twelve zodiac signs in all twelve of Maison Tarot's designs. AGS and Maison Tarot share these designs since 1 January 2027: AGS is a Maison Tarot creation. On social media, credit them **"Signs by Maison Tarot"**.

| What | Where |
| --- | --- |
| The pictures, 2000 × 2000 px | `<design>/<number>-<sign>--<version>.png`, numbered in zodiac order, from `01-aries` to `12-pisces` |
| The first eight designs | `line/`, `brush/`, `stipple/`, `halftone/`, `mosaic/`, `constellation/`, `woodcut/`, `paper-cut/` |
| Maison Tarot's own four | `topographic/` (contour lines), `op-art/` (ruled lines), `scratchboard/`, `stencil/` |
| The four versions | `--white-on-black`, `--black-on-white`, `--white-transparent`, `--black-transparent` |
| Plus, in Maison Tarot's own four | `--gold-on-black` and `--gold-transparent`, in the house gold (#a88c52 on #0a0a0a) |
| The sign alone, black on a transparent ground, to recolour | `silhouettes/<number>-<sign>.svg` |

672 pictures in all. The kit's signs panel (The illustration library, The signs) makes any AGS ink on any AGS ground, or on a transparent ground, from the white-on-black file, pixel for pixel.

**How they were made:** AGS's own sign shapes (`../../glyphs/sign-*.svg`), drawn bolder (2.4 units in their 24-unit grid, the longer side 720 units on a 1000-unit canvas), then rendered with Maison Tarot's design machine: `tools/cards/kit/` in the `joanacodes/maison-tarot` repository, branch `claude/astrostudy-website-tdhyzt`, commit `b20ff65`. Maison Tarot's repository was only read, never changed, and no file came from The Astro Study.

**To render them again:** with both repositories checked out where the paths at the top of the script say, run `node render-signs.mjs <output folder> [design …] [--signs aries,leo] [--sheets <folder>]`. It writes the white-on-black picture of each sign, then uses Maison Tarot's own `grey.py` and `versions.py` for the other versions.

**Good to know:** the first eight designs are also the look of The Astro Study's social pictures. Maison Tarot's own pictures use only its four.
