import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseHexColor,
  hexToRgb,
  rgbToHex,
  rgbToHsl,
  hslToRgb,
  getLuminance,
  getContrastRatio,
  checkWcag,
  findAccessibleColor,
  rgbToOklch,
  oklchToRgb,
  formatOklch,
  parseOklch,
  buildOklchScale,
} from './src/index.mjs';

test('parseHexColor handles 3-digit, 6-digit, and invalid strings', () => {
  assert.deepEqual(parseHexColor('#ff0'), { r: 255, g: 255, b: 0, hex: '#FFFF00' });
  assert.deepEqual(parseHexColor('ffb6c1'), { r: 255, g: 182, b: 193, hex: '#FFB6C1' });
  assert.equal(parseHexColor('not-a-color'), null);
});

test('WCAG 2.2 contrast ratios and ratings match standard reference values', () => {
  const white = hexToRgb('#FFFFFF');
  const black = hexToRgb('#000000');
  const gray777 = hexToRgb('#777777');
  const gray767 = hexToRgb('#767676');

  assert.equal(getLuminance(255, 255, 255), 1);
  assert.equal(getLuminance(0, 0, 0), 0);
  assert.equal(getContrastRatio(black, white), 21);
  assert.equal(checkWcag(getContrastRatio(gray777, white)).normalAa, false);
  assert.equal(checkWcag(getContrastRatio(gray767, white)).normalAa, true);
});

test('findAccessibleColor finds closest hue-preserving AA/AAA fix', () => {
  const aa = findAccessibleColor('#777777', '#FFFFFF', 4.5);
  assert.ok(aa);
  assert.equal(aa.hex, '#767676');
  assert.ok(aa.ratio >= 4.5);

  const aaa = findAccessibleColor('#999999', '#FFFFFF', 7.0);
  assert.ok(aaa);
  assert.ok(aaa.ratio >= 7.0);
});

test('OKLCH conversion roundtrips sRGB and flags Display P3 out-of-gamut colors', () => {
  assert.equal(formatOklch('#FF0000'), 'oklch(0.628 0.258 29.2)');
  const parsed = parseOklch('oklch(0.628 0.258 29.2)');
  assert.ok(parsed);
  const back = oklchToRgb(parsed.l, parsed.c, parsed.h);
  assert.equal(back.inGamut, true);
  assert.equal(back.hex, '#FF0000');

  const p3 = oklchToRgb(0.7, 0.35, 145);
  assert.equal(p3.inGamut, false);

  const hsl = rgbToHsl(255, 255, 0);
  assert.deepEqual(hsl, { h: 60, s: 100, l: 50 });
  assert.equal(rgbToHex(...Object.values(hslToRgb(hsl.h, hsl.s, hsl.l))), '#FFFF00');
  assert.ok(rgbToOklch(255, 215, 0).l > 0.8);
});

test('buildOklchScale generates 11 gamut-safe steps with WCAG contrast labels', () => {
  const scale = buildOklchScale('#2563EB');
  assert.equal(scale.length, 11);
  assert.deepEqual(
    scale.map((s) => s.step),
    [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950],
  );
  for (const step of scale) {
    assert.match(step.hex, /^#[0-9A-F]{6}$/);
    assert.match(step.oklch, /^oklch\(/);
    assert.ok(step.ratio >= 3.0);
  }
});

test('css-color4-colors.json contains 80 verified W3C CSS Color 4 entries', () => {
  const datasetPath = path.resolve('data/css-color4-colors.json');
  const rows = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
  assert.equal(rows.length, 80);
  for (const row of rows) {
    assert.match(row.hex, /^#[0-9A-F]{6}$/);
    assert.equal(row.oklch, formatOklch(row.hex));
  }
});
