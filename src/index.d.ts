export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface ParsedHexColor extends RgbColor {
  hex: string;
}

export interface WcagRating {
  ratio: number;
  normalAa: boolean;
  normalAaa: boolean;
  largeAa: boolean;
  largeAaa: boolean;
}

export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface OklchScaleStep {
  step: number;
  hex: string;
  oklch: string;
  bestText: '#000000' | '#FFFFFF';
  ratio: number;
  level: 'AAA' | 'AA' | 'Large AA';
}

export function parseHexColor(input: string): ParsedHexColor | null;
export function hexToRgb(hex: string): RgbColor;
export function rgbToHex(r: number, g: number, b: number): string;
export function rgbToHsl(r: number, g: number, b: number): HslColor;
export function hslToRgb(h: number, s: number, l: number): RgbColor;
export function getLuminance(r: number, g: number, b: number): number;
export function getContrastRatio(rgb1: RgbColor, rgb2: RgbColor): number;
export function checkWcag(ratio: number): WcagRating;
export function findAccessibleColor(
  colorHex: string,
  againstHex: string,
  targetRatio: number,
): { hex: string; ratio: number } | null;
export function rgbToOklch(r: number, g: number, b: number): OklchColor;
export function formatOklch(hex: string): string;
export function oklchToRgb(
  l: number,
  c: number,
  h: number,
): { r: number; g: number; b: number; hex: string; inGamut: boolean };
export function parseOklch(input: string): OklchColor | null;
export function buildOklchScale(hex: string): OklchScaleStep[];
