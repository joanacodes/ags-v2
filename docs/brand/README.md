# AGS brand kit

The brand book for AGS | Astrology Grammar System, version 1, 26 December 2026, updated 1 January 2027.

## The direction, in five lines

1. **Grammar Club:** astrology's own cast acts out the grammar: planets do their verbs, signs show how, houses are where.
2. **The enemy:** phrasebook astrology, keywords with no grammar.
3. **The voice:** a friend who corrects the sentence, never the person.
4. **The look:** the main reference board's exact colours, with AGS's own cast:
   - Oat #F1EAE0, Cream #FFF3E7 and Oxblood #340404;
   - Chartreuse #D7DC38 and Purple #C4BBFE in the lead;
   - Deep purple #8F69AF, Sky #9FBBDA and Red #F14141, used small.
   - Butter #FBE38E and Light chartreuse #EDEFA5, accents added on 30 December.

   Type is Bricolage Grotesque, with Source Serif 4 italic for editorial lines (statements, quotes, the newsletter's name), and the illustrations are thin-line drawings.
5. **The signature:** brackets that parse every sentence, and an illustration library where every picture teaches the system.

## What's here

| Path | What it is |
| --- | --- |
| `kit/index.html` | The whole kit as one page: open it in a browser. The illustration library, the signs panel (every sign in any of the twelve designs, in any AGS colour, as PNG) and the icons are built into it. Every heading has a + Note button: inside the Claude artifact, notes save to your account as you type and a Send to Claude button sends them all; opened elsewhere, they stay on that device. |
| `tests/index.html` | AGS tests: the choices on one page, each with a pick, a note and Send to Claude. Round 2, 1 January 2027: five logos that make sense on their own, the star five ways, four new ways to show people (`tests/img/people2-*.jpg`), the line weight, then the serif font finder, the wellbeing icons and children in family pictures. |
| `book/` | The brand book chapters: reading notes and territories, goal, enemy, voice and stylebook, type, images, illustration and layout, the brand prompt, and the assumptions and open questions. |
| `copy-bank.md` | Taglines, bios, hooks, calls to engage, hot takes, sample posts, the welcome email, YouTube titles, replies, rewrites and the on-brand checklist. |
| `brand-prompt.txt` | The brand in one prompt, under 600 words, for future threads. |
| `tokens.json` | Colours, themes, measured contrast, fonts, type scale, spacing and line weights. |
| `contrast.json` | Every colour pair's WCAG contrast ratio. |
| `marks/` | The logo family in `marks/family/`: the seal, the footnote, the name and the brackets on lilac, beige (four colours) and reversed, 21 SVGs with the letters drawn as shapes, 2000 px PNGs in `png/`, and `family.json` for the kit. The retired lockups, avatars and bar are in `marks/retired/`. |
| `glyphs/` | The AGS glyph set: 62 symbols (planets, signs, 23 aspects, angles, points, elements, modes, retrograde), `sprite.svg` and `glyphs.json`. |
| `assets/illustrations/` | 78 illustrations in 9 sets (scenes, planets, aspects, houses, angles, points, elements, modes, techniques), plus stickers and patterns, each as `<name>--chartreuse/purple/sky/mono.svg`. The sign emblems were retired on 1 January 2027. |
| `assets/signs/` | The twelve signs in Maison Tarot's twelve designs, shared with Maison Tarot since 1 January 2027 (credit: "Signs by Maison Tarot"): 672 PNGs at 2000 × 2000 px, in every version, transparent ones included, plus the plain shapes. See its README. |
| `assets/icons/` | `basic/` (48 everyday icons), `houses/` (the twelve houses), `wellbeing/` (24 icons for rest, meditation, smiles, friends and family), `symbols/` (every glyph, plain and `--tile`). |
| `library/` | The sources: `STYLE.md` (the illustration rules), `src/` (one template per illustration, colours as tokens), `src-icons/`, and `tools/build.cjs`, which rebuilds every colourway (`node library/tools/build.cjs --contact`). |

## Rules that matter most

- Every meaning comes from the definitions library in `knowledge/vocabulary`. The copy was checked against it.
- Small text is always Oxblood. Chartreuse, Purple and Sky never carry text on light grounds.
- No predictions about the reader, no fear, and no health, death, pregnancy, money or legal topics. Adults only, and someone's OK before reading their chart.
- AI images are labelled and never show a face.

The open questions for the next step (the social media strategy) are at the end of `book/09-assumptions-questions.md`.

The scripts that build the kit and the symbols page are in [tools/](tools/README.md), with how to run them.

Requests that wait for a later step, like the social media colour split, are kept in [notes-for-later.md](notes-for-later.md).
