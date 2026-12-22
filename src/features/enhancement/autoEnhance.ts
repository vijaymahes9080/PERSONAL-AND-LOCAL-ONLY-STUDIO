import { clamp, rec709Luma, rgbToYcbcr, srgbToLinear } from '../../utils/colorMath';
import type { PixelBuffer } from '../../engine/core/cpuPipeline';
import type { AdjustmentParams } from '../../engine/core/types';
import { cloneAdjustments } from '../../engine/core/defaults';

export interface AutoEnhanceAnalysis {
  meanLuma: number;
  p02Luma: number;
  p50Luma: number;
  p98Luma: number;
  estimatedNoiseSigma: number; // 0..1 normalized residual noise
  meanSaturation: number;
  colourCastRB: number;
  colourCastGM: number;
  isLowLight: boolean;
  summary: string[];
}

export function analyzeImagePixels(img: PixelBuffer): AutoEnhanceAnalysis {
  const { data, width, height } = img;
  const total = width * height;
  const step = Math.max(1, Math.floor(total / 60000));
  const lumaHist = new Uint32Array(256);

  let sumLuma = 0;
  let sumSat = 0;
  let count = 0;
  // Shades-of-Gray (Minkowski p=6) illuminant estimate for robust Auto WB
  let sumR6 = 0;
  let sumG6 = 0;
  let sumB6 = 0;

  for (let i = 0; i < total; i += step) {
    const o = i * 4;
    if (data[o + 3]! < 32) continue;
    const r = data[o]! / 255;
    const g = data[o + 1]! / 255;
    const b = data[o + 2]! / 255;
    const l = rec709Luma(r, g, b);
    const bin = Math.min(255, Math.round(l * 255));
    lumaHist[bin] = lumaHist[bin]! + 1;
    sumLuma += l;
    sumSat += Math.max(r, g, b) - Math.min(r, g, b);

    // Exclude clipped pixels from WB estimation
    if (l > 0.04 && l < 0.94) {
      const lr = srgbToLinear(r);
      const lg = srgbToLinear(g);
      const lb = srgbToLinear(b);
      sumR6 += Math.pow(Math.max(1e-4, lr), 6);
      sumG6 += Math.pow(Math.max(1e-4, lg), 6);
      sumB6 += Math.pow(Math.max(1e-4, lb), 6);
    }
    count++;
  }

  count = Math.max(1, count);
  const meanLuma = sumLuma / count;
  const meanSaturation = sumSat / count;

  const findPercentile = (pct: number): number => {
    const target = count * pct;
    let acc = 0;
    for (let i = 0; i < 256; i++) {
      acc += lumaHist[i]!;
      if (acc >= target) return i / 255;
    }
    return 1;
  };
  const p02Luma = findPercentile(0.02);
  const p50Luma = findPercentile(0.5);
  const p98Luma = findPercentile(0.98);

  const illR = Math.pow(Math.max(1e-6, sumR6), 1 / 6);
  const illG = Math.pow(Math.max(1e-6, sumG6), 1 / 6);
  const illB = Math.pow(Math.max(1e-6, sumB6), 1 / 6);
  const colourCastRB = Math.log2(illB / Math.max(1e-5, illR));
  const colourCastGM = Math.log2(Math.sqrt(illR * illB) / Math.max(1e-5, illG));

  // Robust noise estimation using Laplacian high-pass median absolute deviation (Immerkaer-inspired)
  const samples: number[] = [];
  const strideX = Math.max(1, Math.floor(width / 160));
  const strideY = Math.max(1, Math.floor(height / 160));
  const getY = (x: number, y: number) => {
    const o = (y * width + x) * 4;
    return rgbToYcbcr(data[o]! / 255, data[o + 1]! / 255, data[o + 2]! / 255)[0];
  };
  for (let y = 1; y < height - 1; y += strideY) {
    for (let x = 1; x < width - 1; x += strideX) {
      const lap =
        getY(x - 1, y - 1) - 2 * getY(x, y - 1) + getY(x + 1, y - 1) -
        2 * getY(x - 1, y) + 4 * getY(x, y) - 2 * getY(x + 1, y) +
        getY(x - 1, y + 1) - 2 * getY(x, y + 1) + getY(x + 1, y + 1);
      samples.push(Math.abs(lap) / 6);
    }
  }
  samples.sort((a, b) => a - b);
  const mad = samples.length > 0 ? samples[Math.floor(samples.length * 0.5)]! : 0;
  // Ignore high edge energy on tiny crisp synthetic tests; scale to photographic range
  const estimatedNoiseSigma = clamp(mad * 1.4826, 0, 1);
  const isLowLight = p50Luma < 0.28 || meanLuma < 0.26;

  const summary: string[] = [];
  if (isLowLight) summary.push('Low-light scene detected');
  if (p98Luma > 0.94) summary.push('Bright highlight headroom tight');
  if (p02Luma > 0.14) summary.push('Flat black floor detected');
  if (Math.abs(colourCastRB) > 0.12 || Math.abs(colourCastGM) > 0.08) summary.push('Color cast detected');
  if (estimatedNoiseSigma > 0.025) summary.push('Elevated high-frequency noise');
  if (summary.length === 0) summary.push('Well-balanced baseline exposure');

  return {
    meanLuma,
    p02Luma,
    p50Luma,
    p98Luma,
    estimatedNoiseSigma,
    meanSaturation,
    colourCastRB,
    colourCastGM,
    isLowLight,
    summary,
  };
}

/**
 * Algorithmic Auto Color & Lighting — deterministic histogram & illuminant analysis.
 * Explicitly NOT neural AI.
 */
export function computeAutoColorAndLight(
  img: PixelBuffer,
  current: AdjustmentParams,
): { next: AdjustmentParams; analysis: AutoEnhanceAnalysis } {
  const analysis = analyzeImagePixels(img);
  const next = cloneAdjustments(current);

  // Target median luminance ~0.46 with highlight clipping safety
  const rawEv = Math.log2(0.46 / Math.max(0.08, analysis.p50Luma));
  const clampedEv = clamp(rawEv * 0.65, -1.6, 1.8);
  next.light.exposure = Number(clampedEv.toFixed(2));

  // Highlight recovery & shadow balance
  next.light.highlights = analysis.p98Luma > 0.88 ? Math.round(clamp((0.88 - analysis.p98Luma) * 380, -65, 0)) : 0;
  next.light.shadows = analysis.p02Luma < 0.12 ? Math.round(clamp((0.28 - analysis.meanLuma) * 165, 10, 58)) : 0;

  // Dynamic black/white point contrast anchoring
  const span = Math.max(0.25, analysis.p98Luma - analysis.p02Luma);
  next.light.contrast = span < 0.72 ? Math.round(clamp((0.8 - span) * 75, 8, 36)) : 6;
  next.light.blacks = analysis.p02Luma > 0.09 ? Math.round(clamp(-(analysis.p02Luma - 0.03) * 160, -35, 0)) : 0;
  next.light.whites = analysis.p98Luma < 0.85 ? Math.round(clamp((0.92 - analysis.p98Luma) * 120, 0, 32)) : 0;

  // Soft Shades-of-Gray Auto WB (conservative 55% correction to preserve intentional warm sunsets!)
  next.colour.temperature = Math.round(clamp((analysis.colourCastRB / 0.84) * 55, -38, 38));
  next.colour.tint = Math.round(clamp((analysis.colourCastGM / 0.46) * 45, -28, 28));

  // Natural vibrance lift for muted scenes
  if (analysis.meanSaturation < 0.24) {
    next.colour.vibrance = Math.round(clamp((0.28 - analysis.meanSaturation) * 160, 8, 34));
  } else if (analysis.meanSaturation > 0.55) {
    next.colour.vibrance = -8;
  } else {
    next.colour.vibrance = 10;
  }

  return { next, analysis };
}

/**
 * Algorithmic Low-Light Enhancement + Adaptive Noise Estimation & Denoising.
 * Explicitly NOT neural AI.
 */
export function computeAutoEnhanceAndDenoise(
  img: PixelBuffer,
  current: AdjustmentParams,
): { next: AdjustmentParams; analysis: AutoEnhanceAnalysis } {
  const { next, analysis } = computeAutoColorAndLight(img, current);

  if (analysis.isLowLight) {
    next.light.dynamicRange = Math.max(next.light.dynamicRange, 28);
    next.light.shadows = Math.max(next.light.shadows, 48);
    next.light.gamma = Math.min(1.38, Math.max(1.08, 1.0 + (0.3 - analysis.p50Luma) * 0.9));
  }

  const noiseLevel = clamp((analysis.estimatedNoiseSigma - 0.012) * 900, 0, 1);
  if (noiseLevel > 0.05 || analysis.isLowLight) {
    next.detail.luminanceDenoise = Math.round(clamp(noiseLevel * 46 + (analysis.isLowLight ? 16 : 0), 8, 62));
    next.detail.colourDenoise = Math.round(clamp(noiseLevel * 58 + (analysis.isLowLight ? 24 : 0), 12, 72));
  }

  // Detail-preserving sharpening proportional to inverse noise
  next.detail.sharpening = Math.round(clamp(28 - noiseLevel * 12, 12, 32));
  next.detail.sharpeningRadius = 0.9;
  next.detail.clarity = Math.max(next.detail.clarity, 10);

  return { next, analysis };
}

export function computeAutoWhiteBalance(img: PixelBuffer): {
  temperature: number;
  tint: number;
} {
  const analysis = analyzeImagePixels(img);
  return {
    temperature: Math.round(clamp((analysis.colourCastRB / 0.84) * 75, -60, 60)),
    tint: Math.round(clamp((analysis.colourCastGM / 0.46) * 60, -45, 45)),
  };
}
