# Merry Christmas — A Stitched Holiday Letter

An interactive Fair-Isle knitted and hand-embroidered Christmas card built with **Vite + Vanilla TypeScript + HTML5 Canvas + SVG + CSS** — with zero static artwork dependencies inside the app.

**Live site:** https://kayesashfaq.github.io/christmas-letter/

## Features
- **Procedural V-Stitch Knit Engine**: Synthesizes woven fabric tiles, Fair-Isle snowflake/pine/palm divider bands, 3D twisted yarn cursive lettering, and knitted cultural illustrations on HTML5 Canvas.
- **Scroll-Driven Sewing Needle**: An SVG steel sewing needle with curved gold embroidery thread stitches dashed running-stitch borders across every section as you scroll.
- **Interactive Cultural Quilt & World Christmas Tree**:
  - 12 clickable traditional textile swatches (*Nakshi kantha, Sashiko, Tenango, Adire, Vyshyvka, Boteh, Awayo, Selburose, Tatreez, Kawung batik, Bojagi, Aran cables*).
  - 12 knitted cultural figures linked along a responsive serpentine golden thread.
  - 18 clickable World Tree ornaments featuring native-language holiday greetings (including automatic `dir="rtl"` for Hebrew, Persian, and Arabic).
- **3 Full Re-Knit Holiday Themes**: Switch live between **Classic Fair-Isle**, **Forest Pine**, and **Midnight Gold** inside the *Personalize & share* dialog (or via `?theme=forest` / `?theme=midnight`) — all WCAG 2.1 AA contrast verified.
- **Shareable URL Personalization**: Customize the badge (`?tag=`), recipient (`?to=`), messages (`?m1=`, `?m2=`), sender (`?from=`), and theme (`?theme=`) without any backend database.
- **Single-File Standalone Export**: Export the entire app as one self-contained HTML file (`npm run build:single`) or download the `christmas-letter-standalone` artifact from GitHub Actions.

## Local Development

```bash
npm install
npm run dev          # Start Vite dev server
npm test             # Run Vitest unit, XSS, RTL, and WCAG contrast tests
npm run build        # Build production site into dist/
npm run build:single # Build standalone single-file HTML into dist-single/index.html
```
