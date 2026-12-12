# Wedlumi design system

## Brand source

Use the supplied approved Wedlumi brand kit, version 0.2. The untouched originals and PNG companions are in `public/brand/`: `wedlumi-wordmark.svg`, `wedlumi-wordmark-ivory.svg`, `wedlumi-monogram.svg`, `wedlumi-seal.svg` and corresponding PNGs. Preserve proportions and provide generous clear space. The logo is vector artwork, not a font. The provided guide says the logo is visually reviewed but not yet manually refined for commercial print production; it also notes name and trademark rights have not been verified.

The SVGs were inspected for script, image embedding and external resource references. The only `http://` values are the standard SVG namespace declaration; the files contain vector paths and shapes.

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| Espresso | `#513D35` | Primary text and action |
| Ivory | `#FAF7F0` | Main background |
| Parchment | `#E5DBCE` | Secondary surface |
| Antique rose | `#C1A7A7` | Sparse warm accent |
| Wild sage | `#A5AC96` | Sparse botanical accent |
| Dusty lavender | `#B7A0B9` | Sparse playful accent |
| Champagne | `#B49A70` | Restrained highlight and focus |

Espresso and Ivory are the base palette. Avoid red and green pairings that read as seasonal holiday colors. Maintain readable contrast for functional text and controls.

## Typography

- Cormorant Garamond for headings.
- Baskervville for editorial body text.
- Source Sans 3 where compact functional interface text benefits from a sans serif.

Fonts are served locally through `@fontsource` packages. The current package metadata identifies all three families as SIL Open Font License 1.1. Preserve the package license files and re-check them if versions or packages change. Test Swedish diacritics and English copy in actual layouts.

## Layout and interaction

Use editorial type, generous whitespace, clear hierarchy, deliberate asymmetry and responsive layouts. The product should feel like a personal digital wedding folio, not a generic admin panel. Use semantic HTML, keyboard reachable links and buttons, visible focus, meaningful labels, mobile navigation, and reduced-motion support.

The Wedlumi product identity is a frame, not a forced wedding theme. Later customer styles may include Romantic, Classic, Wildflower, Dreamer, Rebel, Festival, Minimalist and Glamorous; these are documented future directions only and are not implemented in stage #00.
