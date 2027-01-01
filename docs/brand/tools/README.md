# The AGS brand kit's build scripts

These scripts make the AGS brand kit page and its companion symbols page. Both are artifacts on claude.ai:

- The kit: https://claude.ai/artifact/RxZU8gnYKmX1WkQtM7qBoq
- The symbols page: https://claude.ai/artifact/MzdaLPef7KzH52aJfNT6My (shown inside the kit's Symbols section)

Rebuilding from this folder gives the same pages, byte for byte, as the versions live on 1 January 2027.

## What you need

- Python 3 with `markdown`, `Pillow` and `fontTools`.
- Node.js, for the library build (`library/tools/build.cjs`) and for the tests.
- Playwright with Chromium, for the tests only.
- A checkout of the Astro Study repository beside this one (`../astrostudy`). The sign illustrations, the symbols, the centaur extras and the silhouettes are read from its `media/` folder. They are copied into the built pages only, never into this repository. If it lives elsewhere, point `AGS_ASTRO_STUDY` at it.

## Build

From the repository root:

```
python3 docs/brand/tools/tokens.py    # colours and contrast: writes docs/brand/contrast.json and .build/kit/tokens.json
python3 docs/brand/tools/build.py     # the kit: .build/kit/ ; the symbols page: .build/symbols-page/
```

Everything built goes to `docs/brand/.build/`, which git ignores. Set `AGS_BUILD` to build somewhere else.

## What each file does

| File | Job |
| --- | --- |
| `build.py` | Assembles the kit page from the book (`../book`), the copy bank, the logo family, the glyphs, the library, the icons and the signs. Writes the kit's files and its ZIP, the preview sheets, and the symbols page. |
| `page.html` | The kit page template. |
| `page-symbols.html` | The symbols page template. |
| `signs.js` | The picture panels: design, ink and ground chips, downloads and ZIPs. Every PNG version is made in the browser from one white-on-black master, by swapping the palette, so the files match Maison Tarot's own versions exactly. |
| `notes.js` | The notes: "+ Note" under every heading, and "✎ Note anything", which lets you tap any part of the kit and write a note on it. Both save as you type (the viewer's account and the device) and go out together with the Send to Claude sheet. |
| `tokens.py` | The palette, measured contrast and design tokens. |
| `logo_family.py` | Draws the logo family into `../marks/family/`: 21 SVGs with the letters drawn as shapes (HarfBuzz shapes the text, fontTools draws it), and `family.json`, which the kit reads. `--live` also writes live-text copies to `.build/logo-live/` to compare. It needs `pip install fonttools uharfbuzz brotli` and Bricolage Grotesque, the variable font, saved as `tools/fonts/Bricolage.font` (Google Fonts, SIL Open Font License); git ignores that folder. The kit build itself doesn't need the font. |
| `logo_png.js` | Renders every logo in `../marks/family/` to a 2000 × 2000 PNG in `png/`, transparent outside the circle. Run it after `logo_family.py`. |
| `marks.py` | Drew the retired logo files, now in `../marks/retired/`. Kept for the record; running it writes them back into `../marks`. |
| `marks-sheet.html`, `marks-sheet.js` | A review sheet for the logo files. |
| `publist.py` | Lists the kit's files for an upload, in batches. |
| `glyph-tools/` | The scripts that drew the astrology glyphs in `../glyphs`. |
| `illo-tools/` | The scripts that drew the illustrations in `../illos`. |
| `tests/` | Browser checks: the page at four widths in light and dark mode (`check-http.js`, with the page's file URL as its argument), the notes (`notes-test.js` for the heading notes, `el-notes-test.js` for notes on any part of the kit), the logo family and its downloads (`logo-test.js`), the three picture panels and their downloads (`signs-test.js`, `myths-test.js`, `symbols-page-test.js`), and the centaur and silhouette downloads (`extras-test.js`). |

The icon, pattern and sticker scripts are in `../library/src-icons/_tools/`. The script that renders the signs in Maison Tarot's designs is `../assets/signs/render-signs.mjs`.

## Updating the artifacts

An artifact version holds at most 512 files. The kit has about 412, which is why the 280 symbols live on a page of their own. Upload only the files that changed, and the page last. The upload tool refuses files whose content doesn't match their name, so keep every picture as a real `.png` or `.jpg`.
