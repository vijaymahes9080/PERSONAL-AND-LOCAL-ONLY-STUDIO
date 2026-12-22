export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function srgbToLinear(c: number): number {
  const v = clamp01(c);
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

export function linearToSrgb(c: number): number {
  const v = Math.max(0, c);
  const out = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return clamp01(out);
}

export function rec709Luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) {
    h = (g - b) / d + (g < b ? 6 : 0);
  } else if (max === g) {
    h = (b - r) / d + 2;
  } else {
    h = (r - g) / d + 4;
  }
  return [(h / 6) * 360, s, l];
}

function hue2rgb(p: number, q: number, tInput: number): number {
  let t = tInput;
  if (t < 0) t += 1;
  if (t > 1) t -= 1;
  if (t < 1 / 6) return p + (q - p) * 6 * t;
  if (t < 1 / 2) return q;
  if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
  return p;
}

export function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  const h = (((hDeg % 360) + 360) % 360) / 360;
  const sc = clamp01(s);
  const lc = clamp01(l);
  if (sc === 0) return [lc, lc, lc];
  const q = lc < 0.5 ? lc * (1 + sc) : lc + sc - lc * sc;
  const p = 2 * lc - q;
  return [hue2rgb(p, q, h + 1 / 3), hue2rgb(p, q, h), hue2rgb(p, q, h - 1 / 3)];
}

export function rgbToYcbcr(r: number, g: number, b: number): [number, number, number] {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = -0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cb, cr];
}

export function ycbcrToRgb(y: number, cb: number, cr: number): [number, number, number] {
  const r = y + 1.402 * cr;
  const g = y - 0.344136 * cb - 0.714136 * cr;
  const b = y + 1.772 * cb;
  return [r, g, b];
}

/**
 * Smooth white-balance RGB multipliers in linear space.
 * temperature: -100 (cool blue) .. +100 (warm amber)
 * tint: -100 (green) .. +100 (magenta)
 * Normalized so luminance stays balanced at neutral white.
 */
export function computeWhiteBalanceGains(
  temperature: number,
  tint: number,
): [number, number, number] {
  const temp = clamp(temperature, -100, 100) / 100;
  const t = clamp(tint, -100, 100) / 100;
  let r = Math.pow(2, temp * 0.42 + t * 0.18);
  let g = Math.pow(2, -t * 0.28);
  let b = Math.pow(2, -temp * 0.42 + t * 0.18);
  const norm = rec709Luma(r, g, b);
  r /= norm;
  g /= norm;
  b /= norm;
  return [r, g, b];
}

/**
 * Compute temperature/tint estimate that neutralizes an RGB sample (eyedropper).
 */
export function wbFromNeutralSample(r: number, g: number, b: number): {
  temperature: number;
  tint: number;
} {
  const lr = Math.max(0.005, srgbToLinear(r));
  const lg = Math.max(0.005, srgbToLinear(g));
  const lb = Math.max(0.005, srgbToLinear(b));
  const rbRatio = Math.log2(lb / lr);
  const gRatio = Math.log2(Math.sqrt(lr * lb) / lg);
  return {
    temperature: Math.round(clamp((rbRatio / 0.84) * 100, -100, 100)),
    tint: Math.round(clamp((gRatio / 0.46) * 100, -100, 100)),
  };
}

export function hexToRgb01(hex: string): [number, number, number] {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [0, 0, 0];
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function angularDistanceDeg(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return d;
}

// 8-channel HSL hue centers (degrees) and half-widths matching professional raw editors
export const HSL_CENTERS: readonly number[] = [0, 30, 58, 122, 180, 222, 272, 316] as const;
export const HSL_WIDTHS: readonly number[] = [34, 28, 34, 52, 42, 46, 44, 42] as const;

export function hslBandWeight(hueDeg: number, channelIdx: number): number {
  const center = HSL_CENTERS[channelIdx] ?? 0;
  const width = HSL_WIDTHS[channelIdx] ?? 35;
  const d = angularDistanceDeg(hueDeg, center);
  if (d >= width) return 0;
  // Raised cosine falloff for completely smooth hue transitions
  return 0.5 * (1 + Math.cos((Math.PI * d) / width));
}
