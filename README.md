# css-color4-wcag-oklch

Zero-dependency JavaScript/TypeScript library and verified 80-color W3C CSS Color 4 dataset for:

- **HEX / RGB / HSL &harr; CSS Color 4 `oklch()` conversion** (Björn Ottosson OKLab math + sRGB gamut checking)
- **Perceptually uniform 50&ndash;950 OKLCH shade scales** ready for Tailwind v4 `@theme` and CSS custom properties
- **WCAG 2.2 relative luminance, contrast ratio & hue-preserving AA/AAA fixer**

## Live Interactive Web Tools

Prefer an interactive browser workflow? Try the live tools built on these functions:

- **OKLCH Converter & 50&ndash;950 Shade Scale Generator**: https://swatchatlas.com/oklch-converter/
- **WCAG 2.2 Contrast Checker & Accessible Color Fixer**: https://swatchatlas.com/contrast-checker/
- **W3C CSS Named Colors Reference (80 colors)**: https://swatchatlas.com/colors/

## Usage

Requires Node.js >= 18 or any modern browser / bundler (zero runtime dependencies).

```js
import {
  formatOklch,
  parseOklch,
  oklchToRgb,
  buildOklchScale,
  getContrastRatio,
  hexToRgb,
  findAccessibleColor,
} from './src/index.mjs';

// 1. Convert HEX -> CSS Color 4 oklch()
formatOklch('#FFD700');
// -> "oklch(0.869 0.179 91.9)"

// 2. Parse oklch() back to sRGB and check sRGB gamut bounds
const parsed = parseOklch('oklch(0.7 0.35 145)');
oklchToRgb(parsed.l, parsed.c, parsed.h);
// -> { r: ..., g: ..., b: ..., hex: "#...", inGamut: false }

// 3. Build an 11-step (50..950) gamut-safe Tailwind v4 shade scale with WCAG text ratings
const scale = buildOklchScale('#2563EB');

// 4. Check WCAG 2.2 contrast & compute the closest hue-preserving AA/AAA passing shade
getContrastRatio(hexToRgb('#777777'), hexToRgb('#FFFFFF')); // 4.48 (fails 4.5:1 AA)
findAccessibleColor('#777777', '#FFFFFF', 4.5);
// -> { hex: "#767676", ratio: 4.54 }
```

## Included W3C CSS Color 4 Dataset

[`data/css-color4-colors.json`](data/css-color4-colors.json) contains 80 named CSS colors verified against the [W3C CSS Color Module Level 4](https://www.w3.org/TR/css-color-4/#named-colors) specification and [WCAG 2.2 Relative Luminance](https://www.w3.org/TR/WCAG22/#dfn-relative-luminance), with precomputed `hex`, `rgb`, `hsl`, `oklch`, and `luminance` fields.

## API

- `parseHexColor(input)` &mdash; parses 3- or 6-digit hex strings (`#fff`, `#FFB6C1`) or returns `null`.
- `hexToRgb(hex)` / `rgbToHex(r, g, b)` / `rgbToHsl(r, g, b)` / `hslToRgb(h, s, l)`
- `getLuminance(r, g, b)` / `getContrastRatio(rgb1, rgb2)` / `checkWcag(ratio)`
- `findAccessibleColor(colorHex, againstHex, targetRatio)` &mdash; adjusts HSL lightness to reach `targetRatio` (`4.5` for AA, `7.0` for AAA) with minimal perceptual shift.
- `rgbToOklch(r, g, b)` / `formatOklch(hex)` / `parseOklch(input)` / `oklchToRgb(l, c, h)`
- `buildOklchScale(hex)` &mdash; returns 11 steps (`50`&ndash;`950`), gamut-clamped into sRGB via binary chroma reduction, paired with optimal `#000000` / `#FFFFFF` text contrast ratings.

## Tests

```bash
node --test test.mjs
```

## License

MIT
