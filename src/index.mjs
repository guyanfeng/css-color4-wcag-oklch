/**
 * Zero-dependency W3C CSS Color 4 OKLCH converter, 50-950 scale generator,
 * and WCAG 2.2 relative luminance & accessible contrast fixer.
 *
 * Interactive browser tools powered by this math:
 * - OKLCH Converter & Scale Builder: https://swatchatlas.com/oklch-converter/
 * - WCAG 2.2 Contrast Checker & Fixer: https://swatchatlas.com/contrast-checker/
 * - CSS Named Color Reference: https://swatchatlas.com/colors/
 */

export function parseHexColor(input) {
  if (!input || typeof input !== 'string') return null;
  const clean = input.trim().replace(/^#/, '');
  if (!/^[0-9A-Fa-f]{3}$/.test(clean) && !/^[0-9A-Fa-f]{6}$/.test(clean)) {
    return null;
  }
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, hex: `#${full.toUpperCase()}` };
}

export function hexToRgb(hex) {
  const parsed = parseHexColor(hex);
  if (!parsed) throw new TypeError(`Invalid hex color: ${hex}`);
  return { r: parsed.r, g: parsed.g, b: parsed.b };
}

export function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function rgbToHslPrecise(r, g, b) {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;
  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rNorm:
        h = ((gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0)) * 60;
        break;
      case gNorm:
        h = ((bNorm - rNorm) / d + 2) * 60;
        break;
      case bNorm:
        h = ((rNorm - gNorm) / d + 4) * 60;
        break;
    }
  }
  return { h, s: s * 100, l: l * 100 };
}

export function rgbToHsl(r, g, b) {
  const p = rgbToHslPrecise(r, g, b);
  return { h: Math.round(p.h), s: Math.round(p.s), l: Math.round(p.l) };
}

export function hslToRgb(h, s, l) {
  const hNorm = (((h % 360) + 360) % 360) / 360;
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const lNorm = Math.max(0, Math.min(100, l)) / 100;

  if (sNorm === 0) {
    const val = Math.round(lNorm * 255);
    return { r: val, g: val, b: val };
  }

  const hue2rgb = (p, q, t) => {
    let tAdj = t;
    if (tAdj < 0) tAdj += 1;
    if (tAdj > 1) tAdj -= 1;
    if (tAdj < 1 / 6) return p + (q - p) * 6 * tAdj;
    if (tAdj < 1 / 2) return q;
    if (tAdj < 2 / 3) return p + (q - p) * (2 / 3 - tAdj) * 6;
    return p;
  };

  const q = lNorm < 0.5 ? lNorm * (1 + sNorm) : lNorm + sNorm - lNorm * sNorm;
  const p = 2 * lNorm - q;
  return {
    r: Math.round(hue2rgb(p, q, hNorm + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hNorm) * 255),
    b: Math.round(hue2rgb(p, q, hNorm - 1 / 3) * 255),
  };
}

/**
 * WCAG 2.2 relative luminance: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance
 */
export function getLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((val) => {
    const s = val / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function getContrastRatio(rgb1, rgb2) {
  const lum1 = getLuminance(rgb1.r, rgb1.g, rgb1.b);
  const lum2 = getLuminance(rgb2.r, rgb2.g, rgb2.b);
  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function checkWcag(ratio) {
  return {
    ratio,
    normalAa: ratio >= 4.5,
    normalAaa: ratio >= 7.0,
    largeAa: ratio >= 3.0,
    largeAaa: ratio >= 4.5,
  };
}

export function findAccessibleColor(colorHex, againstHex, targetRatio) {
  const base = parseHexColor(colorHex);
  const against = parseHexColor(againstHex);
  if (!base || !against) return null;

  const initialRatio = getContrastRatio(base, against);
  if (initialRatio >= targetRatio) {
    return { hex: base.hex, ratio: initialRatio };
  }

  const { h, s, l: l0 } = rgbToHslPrecise(base.r, base.g, base.b);
  let bestHex = null;
  let bestRatio = 0;
  let bestDist = Infinity;

  for (let l = 0; l <= 100; l += 0.25) {
    const candidateRgb = hslToRgb(h, s, l);
    const ratio = getContrastRatio(candidateRgb, against);
    if (ratio >= targetRatio) {
      const dist = Math.abs(l - l0);
      if (dist < bestDist) {
        bestDist = dist;
        bestHex = rgbToHex(candidateRgb.r, candidateRgb.g, candidateRgb.b);
        bestRatio = ratio;
      }
    }
  }

  if (bestHex) return { hex: bestHex, ratio: bestRatio };

  const baseLum = getLuminance(base.r, base.g, base.b);
  const endpoints = [
    { hex: '#000000', lum: 0, rgb: { r: 0, g: 0, b: 0 } },
    { hex: '#FFFFFF', lum: 1, rgb: { r: 255, g: 255, b: 255 } },
  ];
  const passing = endpoints
    .map((e) => ({ ...e, ratio: getContrastRatio(e.rgb, against) }))
    .filter((e) => e.ratio >= targetRatio)
    .sort((a, b) => Math.abs(a.lum - baseLum) - Math.abs(b.lum - baseLum));

  return passing.length > 0 ? { hex: passing[0].hex, ratio: passing[0].ratio } : null;
}

/**
 * Convert sRGB to OKLCH (CSS Color 4 / Björn Ottosson OKLab).
 */
export function rgbToOklch(r, g, b) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const [lr, lg, lb] = [lin(r), lin(g), lin(b)];
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.sqrt(A * A + B * B), h: h < 0 ? h + 360 : h };
}

export function formatOklch(hex) {
  const { r, g, b } = hexToRgb(hex);
  const { l, c, h } = rgbToOklch(r, g, b);
  return `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${c < 0.0005 ? '0.0' : h.toFixed(1)})`;
}

export function oklchToRgb(l, c, h) {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.2914855480 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const lr = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const lg = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const lb = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;

  const inGamut =
    lr >= -0.005 && lr <= 1.005 &&
    lg >= -0.005 && lg <= 1.005 &&
    lb >= -0.005 && lb <= 1.005;

  const gamma = (v) => {
    const clamped = Math.max(0, Math.min(1, v));
    return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  };

  const r = Math.round(gamma(lr) * 255);
  const g = Math.round(gamma(lg) * 255);
  const bl = Math.round(gamma(lb) * 255);
  return { r, g, b: bl, hex: rgbToHex(r, g, bl), inGamut };
}

export function parseOklch(input) {
  if (!input || typeof input !== 'string') return null;
  let body = input.trim();
  const wrapper = body.match(/^oklch\(\s*(.+?)\s*\)$/i);
  if (wrapper) {
    body = wrapper[1];
  } else if (/oklch/i.test(body)) {
    return null;
  }

  const noAlpha = body.split('/')[0].trim();
  const parts = noAlpha.split(/[\s,]+/).filter(Boolean);
  if (parts.length !== 3) return null;

  const lMatch = parts[0].match(/^([+-]?(?:\d+\.?\d*|\.\d+))(%?)$/);
  const cMatch = parts[1].match(/^([+-]?(?:\d+\.?\d*|\.\d+))$/);
  const hMatch = parts[2].match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:deg)?$/i);
  if (!lMatch || !cMatch || !hMatch) return null;

  const lRaw = parseFloat(lMatch[1]);
  const l = lMatch[2] === '%' ? lRaw / 100 : lRaw;
  const c = parseFloat(cMatch[1]);
  const hRaw = parseFloat(hMatch[1]);

  if (!Number.isFinite(l) || !Number.isFinite(c) || !Number.isFinite(hRaw)) return null;
  if (l < 0 || l > 1 || c < 0 || c > 0.5) return null;

  const h = hRaw >= 0 && hRaw < 360 ? hRaw : ((hRaw % 360) + 360) % 360;
  return { l, c, h };
}

const SCALE_SPEC = [
  { step: 50, targetL: 0.97, chromaFactor: 0.18 },
  { step: 100, targetL: 0.93, chromaFactor: 0.34 },
  { step: 200, targetL: 0.86, chromaFactor: 0.54 },
  { step: 300, targetL: 0.77, chromaFactor: 0.76 },
  { step: 400, targetL: 0.67, chromaFactor: 0.92 },
  { step: 500, targetL: 0.58, chromaFactor: 1.0 },
  { step: 600, targetL: 0.49, chromaFactor: 0.96 },
  { step: 700, targetL: 0.41, chromaFactor: 0.86 },
  { step: 800, targetL: 0.34, chromaFactor: 0.74 },
  { step: 900, targetL: 0.27, chromaFactor: 0.60 },
  { step: 950, targetL: 0.20, chromaFactor: 0.46 },
];

export function buildOklchScale(hex) {
  const parsed = parseHexColor(hex);
  const safe = parsed ?? { r: 37, g: 99, b: 235, hex: '#2563EB' };
  const base = rgbToOklch(safe.r, safe.g, safe.b);
  const achromatic = base.c < 0.002;
  const white = { r: 255, g: 255, b: 255 };
  const black = { r: 0, g: 0, b: 0 };

  return SCALE_SPEC.map(({ step, targetL, chromaFactor }) => {
    let c = achromatic ? 0 : base.c * chromaFactor;
    if (!achromatic && !oklchToRgb(targetL, c, base.h).inGamut) {
      let lo = 0;
      let hi = c;
      for (let i = 0; i < 16; i++) {
        const mid = (lo + hi) / 2;
        if (oklchToRgb(targetL, mid, base.h).inGamut) lo = mid;
        else hi = mid;
      }
      c = lo;
    }

    const rgb = oklchToRgb(targetL, c, achromatic ? 0 : base.h);
    const onBlack = getContrastRatio(rgb, black);
    const onWhite = getContrastRatio(rgb, white);
    const bestText = onBlack >= onWhite ? '#000000' : '#FFFFFF';
    const ratio = bestText === '#000000' ? onBlack : onWhite;
    const level = ratio >= 7.0 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Large AA';

    return {
      step,
      hex: rgb.hex,
      oklch: formatOklch(rgb.hex),
      bestText,
      ratio,
      level,
    };
  });
}
