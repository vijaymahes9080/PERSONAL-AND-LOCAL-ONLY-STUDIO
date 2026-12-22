import type { HistogramData } from './types';

export function computeHistogram(
  rgba: Uint8ClampedArray,
  sampleStep = 1,
): HistogramData {
  const r = new Uint32Array(256);
  const g = new Uint32Array(256);
  const b = new Uint32Array(256);
  const luma = new Uint32Array(256);
  const step = Math.max(1, Math.floor(sampleStep));
  const pixelCount = rgba.length / 4;

  for (let i = 0; i < pixelCount; i += step) {
    const idx = i * 4;
    if (rgba[idx + 3]! === 0) continue;
    const rv = rgba[idx]!;
    const gv = rgba[idx + 1]!;
    const bv = rgba[idx + 2]!;
    r[rv] = r[rv]! + 1;
    g[gv] = g[gv]! + 1;
    b[bv] = b[bv]! + 1;
    const lv = Math.min(255, Math.round(0.2126 * rv + 0.7152 * gv + 0.0722 * bv));
    luma[lv] = luma[lv]! + 1;
  }

  let maxCount = 1;
  // Ignore extreme 0 and 255 spikes only slightly less? Keep true max so clipping is visible!
  for (let i = 0; i < 256; i++) {
    if (r[i]! > maxCount) maxCount = r[i]!;
    if (g[i]! > maxCount) maxCount = g[i]!;
    if (b[i]! > maxCount) maxCount = b[i]!;
    if (luma[i]! > maxCount) maxCount = luma[i]!;
  }

  return { r, g, b, luma, maxCount };
}
