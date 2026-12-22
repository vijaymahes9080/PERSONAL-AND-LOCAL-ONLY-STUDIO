import {
  angularDistanceDeg,
  clamp,
  clamp01,
  computeWhiteBalanceGains,
  hexToRgb01,
  hslBandWeight,
  hslToRgb,
  linearToSrgb,
  rec709Luma,
  rgbToHsl,
  rgbToYcbcr,
  srgbToLinear,
  ycbcrToRgb,
} from '../../utils/colorMath';
import { bakeCurveLut } from '../../utils/curveMath';
import { sampleLut } from '../../utils/lutParser';
import { buildMaskBuffer, hasActiveMaskAdjustments } from '../masks/maskEngine';
import {
  computeCroppedDimensions,
  isIdentityTransform,
  mapDestToSourceUV,
} from '../transforms/geometry';
import type { AdjustmentParams, ParsedLut, SelectiveMask } from './types';
import { HSL_CHANNELS } from './types';

export interface PixelBuffer {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface RenderOptions {
  masks?: SelectiveMask[];
  lut?: ParsedLut | null;
  outputWidth?: number;
  outputHeight?: number;
  skipTransform?: boolean;
  includeOutputSharpening?: boolean;
}

// Deterministic hash matching the GLSL shader for identical grain between preview & export
export function deterministicGrainHash(x: number, y: number, seed: number): number {
  let n = Math.imul(Math.floor(x), 374761393) + Math.imul(Math.floor(y), 668265263) + Math.imul(seed | 0, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  n = n ^ (n >>> 16);
  return ((n >>> 0) / 4294967295) * 2 - 1;
}

function sampleBilinear(
  src: Uint8ClampedArray,
  sw: number,
  sh: number,
  u: number,
  v: number,
): [number, number, number, number] {
  if (u < 0 || u > 1 || v < 0 || v > 1) return [0, 0, 0, 0];
  const fx = clamp(u * (sw - 1), 0, sw - 1);
  const fy = clamp(v * (sh - 1), 0, sh - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(sw - 1, x0 + 1);
  const y1 = Math.min(sh - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;

  const i00 = (y0 * sw + x0) * 4;
  const i10 = (y0 * sw + x1) * 4;
  const i01 = (y1 * sw + x0) * 4;
  const i11 = (y1 * sw + x1) * 4;

  const out: [number, number, number, number] = [0, 0, 0, 0];
  for (let c = 0; c < 4; c++) {
    const top = src[i00 + c]! + (src[i10 + c]! - src[i00 + c]!) * tx;
    const bot = src[i01 + c]! + (src[i11 + c]! - src[i01 + c]!) * tx;
    out[c] = (top + (bot - top) * ty) / 255;
  }
  return out;
}

function sampleCurveLut(lut: Float32Array, v: number): number {
  const n = lut.length - 1;
  const pos = clamp01(v) * n;
  const i0 = Math.floor(pos);
  const i1 = Math.min(n, i0 + 1);
  return lut[i0]! + (lut[i1]! - lut[i0]!) * (pos - i0);
}

function wheelVector(hue: number, sat: number): [number, number, number] {
  if (sat <= 0.01) return [0, 0, 0];
  const [r, g, b] = hslToRgb(hue, 1, 0.5);
  const m = (r + g + b) / 3;
  const s = sat / 100;
  return [(r - m) * s * 0.45, (g - m) * s * 0.45, (b - m) * s * 0.45];
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (Math.abs(edge1 - edge0) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Separable 1D Gaussian blur over an RGB float buffer (3 floats/pixel).
 */
function gaussianBlurRgb(
  src: Float32Array,
  width: number,
  height: number,
  sigma: number,
): Float32Array {
  if (sigma < 0.35) return src.slice();
  const radius = Math.min(24, Math.max(1, Math.ceil(sigma * 2.5)));
  const kernel = new Float32Array(radius * 2 + 1);
  let sum = 0;
  const twoS2 = 2 * sigma * sigma;
  for (let i = -radius; i <= radius; i++) {
    const w = Math.exp(-(i * i) / twoS2);
    kernel[i + radius] = w;
    sum += w;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] = kernel[i]! / sum;

  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);

  // Horizontal
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let k = -radius; k <= radius; k++) {
        const sx = clamp(x + k, 0, width - 1);
        const si = (rowOff + sx) * 3;
        const w = kernel[k + radius]!;
        r += src[si]! * w;
        g += src[si + 1]! * w;
        b += src[si + 2]! * w;
      }
      const di = (rowOff + x) * 3;
      tmp[di] = r;
      tmp[di + 1] = g;
      tmp[di + 2] = b;
    }
  }

  // Vertical
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let k = -radius; k <= radius; k++) {
        const sy = clamp(y + k, 0, height - 1);
        const si = (sy * width + x) * 3;
        const w = kernel[k + radius]!;
        r += tmp[si]! * w;
        g += tmp[si + 1]! * w;
        b += tmp[si + 2]! * w;
      }
      const di = (y * width + x) * 3;
      out[di] = r;
      out[di + 1] = g;
      out[di + 2] = b;
    }
  }
  return out;
}

/**
 * Fast edge-aware YCbCr noise reduction separating luminance & chroma channels.
 */
function applyDenoiseYcbcr(
  rgb: Float32Array,
  width: number,
  height: number,
  lumaStrength: number,
  chromaStrength: number,
): void {
  if (lumaStrength <= 0.1 && chromaStrength <= 0.1) return;
  const copy = rgb.slice();
  const radius = lumaStrength > 45 || chromaStrength > 45 ? 2 : 1;
  const lumaMix = clamp01(lumaStrength / 100) * 0.88;
  const chromaMix = clamp01(chromaStrength / 100) * 0.94;
  const lumaSigma = 0.04 + (lumaStrength / 100) * 0.18;
  const chromaSigma = 0.08 + (chromaStrength / 100) * 0.25;
  const invLS2 = 1 / (2 * lumaSigma * lumaSigma);
  const invCS2 = 1 / (2 * chromaSigma * chromaSigma);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const ci = (y * width + x) * 3;
      const [cy, ccb, ccr] = rgbToYcbcr(copy[ci]!, copy[ci + 1]!, copy[ci + 2]!);
      let ySum = 0;
      let yW = 0;
      let cbSum = 0;
      let crSum = 0;
      let cW = 0;

      for (let dy = -radius; dy <= radius; dy++) {
        const sy = clamp(y + dy, 0, height - 1);
        for (let dx = -radius; dx <= radius; dx++) {
          const sx = clamp(x + dx, 0, width - 1);
          const si = (sy * width + sx) * 3;
          const [ny, ncb, ncr] = rgbToYcbcr(copy[si]!, copy[si + 1]!, copy[si + 2]!);
          const sp = Math.exp(-(dx * dx + dy * dy) / (radius * radius + 1));
          const dyv = ny - cy;
          const wy = sp * Math.exp(-(dyv * dyv) * invLS2);
          ySum += ny * wy;
          yW += wy;

          const dc2 = (ncb - ccb) * (ncb - ccb) + (ncr - ccr) * (ncr - ccr);
          const wc = sp * Math.exp(-dc2 * invCS2);
          cbSum += ncb * wc;
          crSum += ncr * wc;
          cW += wc;
        }
      }

      const fy = lumaMix > 0 ? cy + (ySum / yW - cy) * lumaMix : cy;
      const fcb = chromaMix > 0 ? ccb + (cbSum / cW - ccb) * chromaMix : ccb;
      const fcr = chromaMix > 0 ? ccr + (crSum / cW - ccr) * chromaMix : ccr;
      const [rr, gg, bb] = ycbcrToRgb(fy, fcb, fcr);
      rgb[ci] = clamp01(rr);
      rgb[ci + 1] = clamp01(gg);
      rgb[ci + 2] = clamp01(bb);
    }
  }
}

/**
 * Pure Float32 reference implementation of the complete 15-stage deterministic pipeline.
 * Runs cleanly in Node/Vitest, Web Workers, and as automatic browser fallback when WebGL2 is unavailable.
 */
export function processImageCpu(
  source: PixelBuffer,
  params: AdjustmentParams,
  options: RenderOptions = {},
): PixelBuffer {
  const skipTransform = options.skipTransform ?? false;
  const croppedDims = skipTransform
    ? { width: source.width, height: source.height }
    : computeCroppedDimensions(source.width, source.height, params.transform);

  const outW = Math.max(1, Math.round(options.outputWidth ?? croppedDims.width));
  const outH = Math.max(1, Math.round(options.outputHeight ?? croppedDims.height));
  const total = outW * outH;

  // Stage 1-3: Geometric transform + lens distortion + chromatic aberration -> linear float32 working RGB
  const rgb = new Float32Array(total * 3);
  const alpha = new Float32Array(total);
  const identityT = skipTransform || isIdentityTransform(params.transform);
  const distK = (params.lens.distortion / 100) * 0.45;
  const caShift = (params.lens.chromaticAberration / 100) * 0.008;
  const vigCorr = params.lens.vignetteCorrection / 100;

  const sampleWithLens = (su: number, sv: number): [number, number, number, number] => {
    let lx = su;
    let ly = sv;
    if (Math.abs(distK) > 1e-5) {
      const cx = su - 0.5;
      const cy = sv - 0.5;
      const r2 = cx * cx + cy * cy;
      const factor = 1 + distK * r2;
      lx = 0.5 + cx * factor;
      ly = 0.5 + cy * factor;
    }
    if (Math.abs(caShift) > 1e-6) {
      const cx = lx - 0.5;
      const cy = ly - 0.5;
      const rSample = sampleBilinear(source.data, source.width, source.height, 0.5 + cx * (1 + caShift), 0.5 + cy * (1 + caShift));
      const gSample = sampleBilinear(source.data, source.width, source.height, lx, ly);
      const bSample = sampleBilinear(source.data, source.width, source.height, 0.5 + cx * (1 - caShift), 0.5 + cy * (1 - caShift));
      return [rSample[0], gSample[1], bSample[2], gSample[3]];
    }
    return sampleBilinear(source.data, source.width, source.height, lx, ly);
  };

  for (let y = 0; y < outH; y++) {
    const v = outH === 1 ? 0.5 : y / (outH - 1);
    for (let x = 0; x < outW; x++) {
      const u = outW === 1 ? 0.5 : x / (outW - 1);
      const [su, sv] = identityT
        ? [u, v]
        : mapDestToSourceUV(u, v, source.width, source.height, params.transform);

      const [sr, sg, sb, sa] =
        identityT && outW === source.width && outH === source.height && Math.abs(distK) < 1e-5 && Math.abs(caShift) < 1e-6
          ? [
              source.data[(y * outW + x) * 4]! / 255,
              source.data[(y * outW + x) * 4 + 1]! / 255,
              source.data[(y * outW + x) * 4 + 2]! / 255,
              source.data[(y * outW + x) * 4 + 3]! / 255,
            ]
          : sampleWithLens(su, sv);

      let lr = srgbToLinear(sr);
      let lg = srgbToLinear(sg);
      let lb = srgbToLinear(sb);

      // Stage 4: Lens vignette correction
      if (Math.abs(vigCorr) > 1e-4) {
        const dx = su - 0.5;
        const dy = sv - 0.5;
        const r2 = dx * dx + dy * dy;
        const mult = Math.max(0.2, 1 + vigCorr * r2 * 2.1);
        lr *= mult;
        lg *= mult;
        lb *= mult;
      }

      const i = y * outW + x;
      rgb[i * 3] = lr;
      rgb[i * 3 + 1] = lg;
      rgb[i * 3 + 2] = lb;
      alpha[i] = sa;
    }
  }

  // Precompute per-frame parameters
  const expGain = Math.pow(2, clamp(params.light.exposure, -5, 5));
  const [wbR, wbG, wbB] = computeWhiteBalanceGains(params.colour.temperature, params.colour.tint);
  const gainR = Math.pow(2, params.colour.rgbGain.r / 100);
  const gainG = Math.pow(2, params.colour.rgbGain.g / 100);
  const gainB = Math.pow(2, params.colour.rgbGain.b / 100);
  const balR = params.colour.colourBalance.r / 200;
  const balG = params.colour.colourBalance.g / 200;
  const balB = params.colour.colourBalance.b / 200;

  const brightness = params.light.brightness / 100;
  const contrast = params.light.contrast / 100;
  const highlights = params.light.highlights / 100;
  const shadows = params.light.shadows / 100;
  const whites = params.light.whites / 100;
  const blacks = params.light.blacks / 100;
  const gammaInv = 1 / clamp(params.light.gamma, 0.2, 3.0);
  const midtones = params.light.midtones / 100;
  const fade = clamp01(params.light.fade / 100);
  const dynComp = clamp01(params.light.dynamicRange / 100);

  const satMult = 1 + params.colour.saturation / 100;
  const vibrance = params.colour.vibrance / 100;

  const masterLut = bakeCurveLut(params.curves.master, 256);
  const rLut = bakeCurveLut(params.curves.r, 256);
  const gLut = bakeCurveLut(params.curves.g, 256);
  const bLut = bakeCurveLut(params.curves.b, 256);
  const hasMasterCurve = params.curves.master.length !== 2 || params.curves.master[0]!.x !== 0 || params.curves.master[0]!.y !== 0 || params.curves.master[1]!.x !== 1 || params.curves.master[1]!.y !== 1;
  const hasRCurve = params.curves.r.length !== 2 || params.curves.r[0]!.x !== 0 || params.curves.r[0]!.y !== 0 || params.curves.r[1]!.x !== 1 || params.curves.r[1]!.y !== 1;
  const hasGCurve = params.curves.g.length !== 2 || params.curves.g[0]!.x !== 0 || params.curves.g[0]!.y !== 0 || params.curves.g[1]!.x !== 1 || params.curves.g[1]!.y !== 1;
  const hasBCurve = params.curves.b.length !== 2 || params.curves.b[0]!.x !== 0 || params.curves.b[0]!.y !== 0 || params.curves.b[1]!.x !== 1 || params.curves.b[1]!.y !== 1;

  const hslActive = HSL_CHANNELS.some((ch) => {
    const v = params.colour.hsl[ch];
    return Math.abs(v.h) > 1e-3 || Math.abs(v.s) > 1e-3 || Math.abs(v.l) > 1e-3;
  });

  const gradeIntensity = clamp01(params.grading.intensity / 100);
  const gradeBlend = clamp(params.grading.blending / 100, 0.05, 1);
  const gradeBal = params.grading.balance / 100;
  const shVec = wheelVector(params.grading.shadows.hue, params.grading.shadows.saturation);
  const midVec = wheelVector(params.grading.midtones.hue, params.grading.midtones.saturation);
  const hiVec = wheelVector(params.grading.highlights.hue, params.grading.highlights.saturation);
  const glVec = wheelVector(params.grading.global.hue, params.grading.global.saturation);
  const shLum = (params.grading.shadows.luminance / 100) * 0.22;
  const midLum = (params.grading.midtones.luminance / 100) * 0.22;
  const hiLum = (params.grading.highlights.luminance / 100) * 0.22;
  const glLum = (params.grading.global.luminance / 100) * 0.22;
  const hasGrading =
    gradeIntensity > 1e-4 &&
    (params.grading.shadows.saturation > 0.1 ||
      params.grading.midtones.saturation > 0.1 ||
      params.grading.highlights.saturation > 0.1 ||
      params.grading.global.saturation > 0.1 ||
      Math.abs(shLum) > 1e-4 ||
      Math.abs(midLum) > 1e-4 ||
      Math.abs(hiLum) > 1e-4 ||
      Math.abs(glLum) > 1e-4);

  const dehaze = params.detail.dehaze / 100;
  const lut = options.lut && params.lut.id === options.lut.id ? options.lut : null;
  const lutMix = lut ? clamp01(params.lut.intensity / 100) : 0;

  // Stage 5-9: Per-pixel tone, curve, HSL, grading, LUT in consistent order
  for (let i = 0; i < total; i++) {
    let r = rgb[i * 3]! * expGain * wbR * gainR;
    let g = rgb[i * 3 + 1]! * expGain * wbG * gainG;
    let b = rgb[i * 3 + 2]! * expGain * wbB * gainB;

    // Dynamic range compression (soft filmic shoulder in linear space)
    if (dynComp > 1e-4) {
      const k = dynComp * 1.45;
      const scaleNorm = 1 + k * 0.55;
      r = (r / (1 + k * r)) * scaleNorm;
      g = (g / (1 + k * g)) * scaleNorm;
      b = (b / (1 + k * b)) * scaleNorm;
      // Lift deep shadow slightly to reveal detail
      const lift = dynComp * 0.08;
      r = Math.pow(Math.max(0, r), 1 - dynComp * 0.22) + lift * (1 - clamp01(r));
      g = Math.pow(Math.max(0, g), 1 - dynComp * 0.22) + lift * (1 - clamp01(g));
      b = Math.pow(Math.max(0, b), 1 - dynComp * 0.22) + lift * (1 - clamp01(b));
    }

    // Dehaze (simplified atmospheric black-point subtraction + micro-contrast push in linear space)
    if (Math.abs(dehaze) > 1e-4) {
      if (dehaze > 0) {
        const hazeFloor = dehaze * 0.14;
        const trans = Math.max(0.35, 1 - dehaze * 0.42);
        r = Math.max(0, (r - hazeFloor) / trans);
        g = Math.max(0, (g - hazeFloor) / trans);
        b = Math.max(0, (b - hazeFloor) / trans);
      } else {
        const fog = -dehaze * 0.35;
        r = r + (0.68 - r) * fog;
        g = g + (0.7 - g) * fog;
        b = b + (0.74 - b) * fog;
      }
    }

    // Convert linear -> display sRGB perceptual domain for tone/curves/HSL/grading
    r = linearToSrgb(r);
    g = linearToSrgb(g);
    b = linearToSrgb(b);

    // Brightness
    if (Math.abs(brightness) > 1e-4) {
      const add = brightness * 0.34;
      r = clamp01(r + add);
      g = clamp01(g + add);
      b = clamp01(b + add);
    }

    // Highlights / Shadows / Midtones / Whites / Blacks
    const luma = rec709Luma(r, g, b);
    if (Math.abs(highlights) > 1e-4) {
      const hiW = smoothstep(0.35, 1.0, luma);
      const delta = highlights * 0.34 * hiW;
      r = clamp01(r + delta);
      g = clamp01(g + delta);
      b = clamp01(b + delta);
    }
    if (Math.abs(shadows) > 1e-4) {
      const shW = 1 - smoothstep(0.0, 0.65, luma);
      const delta = shadows * 0.36 * shW;
      r = clamp01(r + delta);
      g = clamp01(g + delta);
      b = clamp01(b + delta);
    }
    if (Math.abs(midtones) > 1e-4) {
      const midW = Math.exp(-((luma - 0.5) * (luma - 0.5)) / 0.12);
      const delta = midtones * 0.25 * midW;
      r = clamp01(r + delta);
      g = clamp01(g + delta);
      b = clamp01(b + delta);
    }
    if (Math.abs(whites) > 1e-4 || Math.abs(blacks) > 1e-4) {
      const bp = -blacks * 0.14;
      const wp = 1 - whites * 0.16;
      const span = Math.max(0.15, wp - bp);
      r = clamp01((r - bp) / span);
      g = clamp01((g - bp) / span);
      b = clamp01((b - bp) / span);
    }

    // Gamma
    if (Math.abs(gammaInv - 1) > 1e-4) {
      r = Math.pow(clamp01(r), gammaInv);
      g = Math.pow(clamp01(g), gammaInv);
      b = Math.pow(clamp01(b), gammaInv);
    }

    // Contrast S-curve
    if (Math.abs(contrast) > 1e-4) {
      const factor = 1 + contrast * 0.9;
      r = clamp01((r - 0.5) * factor + 0.5);
      g = clamp01((g - 0.5) * factor + 0.5);
      b = clamp01((b - 0.5) * factor + 0.5);
    }

    // Colour Balance additive mid-weighted shift
    if (Math.abs(balR) > 1e-4 || Math.abs(balG) > 1e-4 || Math.abs(balB) > 1e-4) {
      const mw = 1 - Math.abs(rec709Luma(r, g, b) * 2 - 1) * 0.55;
      r = clamp01(r + balR * mw);
      g = clamp01(g + balG * mw);
      b = clamp01(b + balB * mw);
    }

    // Fade (matte black point lift)
    if (fade > 1e-4) {
      const lift = fade * 0.16;
      r = clamp01(lift + r * (1 - lift * 0.92));
      g = clamp01(lift + g * (1 - lift * 0.92));
      b = clamp01(lift + b * (1 - lift * 0.92));
    }

    // Stage 7: Tone Curves (Master + R/G/B)
    if (hasMasterCurve) {
      r = sampleCurveLut(masterLut, r);
      g = sampleCurveLut(masterLut, g);
      b = sampleCurveLut(masterLut, b);
    }
    if (hasRCurve) r = sampleCurveLut(rLut, r);
    if (hasGCurve) g = sampleCurveLut(gLut, g);
    if (hasBCurve) b = sampleCurveLut(bLut, b);

    // Saturation & Vibrance (protect already-saturated tones & warm skin-like hues slightly)
    if (Math.abs(satMult - 1) > 1e-4 || Math.abs(vibrance) > 1e-4) {
      const lum = rec709Luma(r, g, b);
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const currSat = maxC - minC;
      const vibBoost = vibrance * (1 - currSat) * 0.85;
      const effSat = Math.max(0, satMult + vibBoost);
      r = clamp01(lum + (r - lum) * effSat);
      g = clamp01(lum + (g - lum) * effSat);
      b = clamp01(lum + (b - lum) * effSat);
    }

    // Stage 8: 8-channel smooth HSL
    if (hslActive) {
      const [h, s, l] = rgbToHsl(r, g, b);
      let dH = 0;
      let dS = 0;
      let dL = 0;
      for (let cIdx = 0; cIdx < HSL_CHANNELS.length; cIdx++) {
        const ch = HSL_CHANNELS[cIdx]!;
        const cv = params.colour.hsl[ch];
        if (Math.abs(cv.h) < 1e-3 && Math.abs(cv.s) < 1e-3 && Math.abs(cv.l) < 1e-3) continue;
        const w = hslBandWeight(h, cIdx);
        if (w > 0) {
          dH += (cv.h / 100) * 30 * w;
          dS += (cv.s / 100) * w;
          dL += (cv.l / 100) * 0.35 * w;
        }
      }
      if (Math.abs(dH) > 1e-4 || Math.abs(dS) > 1e-4 || Math.abs(dL) > 1e-4) {
        const nh = (h + dH + 360) % 360;
        const ns = clamp01(s * (1 + dS));
        const nl = clamp01(l + dL * (0.35 + s * 0.65));
        [r, g, b] = hslToRgb(nh, ns, nl);
      }
    }

    // Stage 9: Colour Grading Wheels
    if (hasGrading) {
      const lum = rec709Luma(r, g, b);
      const pivot = clamp(0.5 - gradeBal * 0.25, 0.2, 0.8);
      const feather = 0.2 + gradeBlend * 0.35;
      const wSh = 1 - smoothstep(pivot - feather, pivot + feather * 0.35, lum);
      const wHi = smoothstep(pivot - feather * 0.35, pivot + feather, lum);
      const wMid = Math.max(0, 1 - wSh - wHi);
      const addR = (shVec[0] + shLum) * wSh + (midVec[0] + midLum) * wMid + (hiVec[0] + hiLum) * wHi + glVec[0] + glLum;
      const addG = (shVec[1] + shLum) * wSh + (midVec[1] + midLum) * wMid + (hiVec[1] + hiLum) * wHi + glVec[1] + glLum;
      const addB = (shVec[2] + shLum) * wSh + (midVec[2] + midLum) * wMid + (hiVec[2] + hiLum) * wHi + glVec[2] + glLum;
      r = clamp01(r + addR * gradeIntensity);
      g = clamp01(g + addG * gradeIntensity);
      b = clamp01(b + addB * gradeIntensity);
    }

    // 3D / 1D .cube LUT
    if (lut && lutMix > 1e-4) {
      const [lr, lg, lb] = sampleLut(lut, r, g, b);
      r = r + (lr - r) * lutMix;
      g = g + (lg - g) * lutMix;
      b = b + (lb - b) * lutMix;
    }

    rgb[i * 3] = r;
    rgb[i * 3 + 1] = g;
    rgb[i * 3 + 2] = b;
  }

  // Stage 10: Selective Masks
  const masks = (options.masks ?? []).filter((m) => m.visible && m.opacity > 0 && hasActiveMaskAdjustments(m));
  if (masks.length > 0) {
    // Snapshot RGBA for colour/luminance range evaluation
    const snapRgba = new Uint8ClampedArray(total * 4);
    for (let i = 0; i < total; i++) {
      snapRgba[i * 4] = Math.round(clamp01(rgb[i * 3]!) * 255);
      snapRgba[i * 4 + 1] = Math.round(clamp01(rgb[i * 3 + 1]!) * 255);
      snapRgba[i * 4 + 2] = Math.round(clamp01(rgb[i * 3 + 2]!) * 255);
      snapRgba[i * 4 + 3] = Math.round(clamp01(alpha[i]!) * 255);
    }

    for (const mask of masks) {
      const buf = buildMaskBuffer(mask, outW, outH, snapRgba);
      const ma = mask.adjustments;
      const mExp = Math.pow(2, ma.exposure / 2);
      const mCon = 1 + (ma.contrast / 100) * 0.85;
      const [mWbR, mWbG, mWbB] = computeWhiteBalanceGains(ma.temperature, ma.tint);
      const mSat = 1 + ma.saturation / 100;
      const mBlurred = ma.blur > 0.1 || Math.abs(ma.clarity) > 0.1 || ma.sharpening > 0.1
        ? gaussianBlurRgb(rgb, outW, outH, Math.max(1.2, (ma.blur / 100) * 8))
        : null;

      for (let i = 0; i < total; i++) {
        const w = buf[i]!;
        if (w <= 1e-4) continue;
        let r = rgb[i * 3]!;
        let g = rgb[i * 3 + 1]!;
        let b = rgb[i * 3 + 2]!;
        const br = r;
        const bg = g;
        const bb = b;

        if (Math.abs(ma.exposure) > 1e-4) {
          r = clamp01(r * mExp);
          g = clamp01(g * mExp);
          b = clamp01(b * mExp);
        }
        if (Math.abs(ma.temperature) > 1e-4 || Math.abs(ma.tint) > 1e-4) {
          r = clamp01(r * mWbR);
          g = clamp01(g * mWbG);
          b = clamp01(b * mWbB);
        }
        const lm = rec709Luma(r, g, b);
        if (Math.abs(ma.highlights) > 1e-4) {
          const d = (ma.highlights / 100) * 0.3 * smoothstep(0.35, 1, lm);
          r = clamp01(r + d);
          g = clamp01(g + d);
          b = clamp01(b + d);
        }
        if (Math.abs(ma.shadows) > 1e-4) {
          const d = (ma.shadows / 100) * 0.32 * (1 - smoothstep(0, 0.65, lm));
          r = clamp01(r + d);
          g = clamp01(g + d);
          b = clamp01(b + d);
        }
        if (Math.abs(ma.contrast) > 1e-4) {
          r = clamp01((r - 0.5) * mCon + 0.5);
          g = clamp01((g - 0.5) * mCon + 0.5);
          b = clamp01((b - 0.5) * mCon + 0.5);
        }
        if (Math.abs(ma.saturation) > 1e-4) {
          const l2 = rec709Luma(r, g, b);
          r = clamp01(l2 + (r - l2) * mSat);
          g = clamp01(l2 + (g - l2) * mSat);
          b = clamp01(l2 + (b - l2) * mSat);
        }
        if (mBlurred) {
          const blurR = mBlurred[i * 3]!;
          const blurG = mBlurred[i * 3 + 1]!;
          const blurB = mBlurred[i * 3 + 2]!;
          if (Math.abs(ma.clarity) > 0.1 || ma.sharpening > 0.1) {
            const detailAmt = (ma.clarity / 100) * 0.6 + (ma.sharpening / 100) * 0.85;
            r = clamp01(r + (br - blurR) * detailAmt);
            g = clamp01(g + (bg - blurG) * detailAmt);
            b = clamp01(b + (bb - blurB) * detailAmt);
          }
          if (ma.blur > 0.1) {
            const bm = clamp01(ma.blur / 100);
            r = r + (blurR - r) * bm;
            g = g + (blurG - g) * bm;
            b = b + (blurB - b) * bm;
          }
        }

        rgb[i * 3] = br + (r - br) * w;
        rgb[i * 3 + 1] = bg + (g - bg) * w;
        rgb[i * 3 + 2] = bb + (b - bb) * w;
      }
    }
  }

  // Stage 11: Denoising & Detail Enhancement
  applyDenoiseYcbcr(rgb, outW, outH, params.detail.luminanceDenoise, params.detail.colourDenoise);

  if (Math.abs(params.detail.clarity) > 0.1 || Math.abs(params.detail.texture) > 0.1) {
    const midBlur = Math.abs(params.detail.clarity) > 0.1 ? gaussianBlurRgb(rgb, outW, outH, 4.0) : null;
    const fineBlur = Math.abs(params.detail.texture) > 0.1 ? gaussianBlurRgb(rgb, outW, outH, 1.3) : null;
    const cAmt = (params.detail.clarity / 100) * 0.55;
    const tAmt = (params.detail.texture / 100) * 0.45;
    for (let i = 0; i < total; i++) {
      const i3 = i * 3;
      let r = rgb[i3]!;
      let g = rgb[i3 + 1]!;
      let b = rgb[i3 + 2]!;
      const luma = rec709Luma(r, g, b);
      const midWeight = 4 * luma * (1 - luma);
      if (midBlur) {
        r += (r - midBlur[i3]!) * cAmt * midWeight;
        g += (g - midBlur[i3 + 1]!) * cAmt * midWeight;
        b += (b - midBlur[i3 + 2]!) * cAmt * midWeight;
      }
      if (fineBlur) {
        r += (r - fineBlur[i3]!) * tAmt;
        g += (g - fineBlur[i3 + 1]!) * tAmt;
        b += (b - fineBlur[i3 + 2]!) * tAmt;
      }
      rgb[i3] = clamp01(r);
      rgb[i3 + 1] = clamp01(g);
      rgb[i3 + 2] = clamp01(b);
    }
  }

  const sharpAmt =
    (params.detail.sharpening / 100) * 1.15 +
    (options.includeOutputSharpening ? (params.outputSharpening / 100) * 0.65 : 0);
  if (sharpAmt > 0.005) {
    const blur = gaussianBlurRgb(rgb, outW, outH, clamp(params.detail.sharpeningRadius, 0.5, 3.0));
    for (let i = 0; i < total * 3; i++) {
      rgb[i] = clamp01(rgb[i]! + (rgb[i]! - blur[i]!) * sharpAmt);
    }
  }

  // Stage 12: Creative Effects
  const fx = params.effects;
  if (fx.gaussianBlur > 0.2) {
    const blurred = gaussianBlurRgb(rgb, outW, outH, (fx.gaussianBlur / 100) * 12);
    rgb.set(blurred);
  }

  if (fx.backgroundBlur > 0.2) {
    const blurred = gaussianBlurRgb(rgb, outW, outH, (fx.backgroundBlur / 100) * 14);
    const activeMask = options.masks?.find((m) => m.visible);
    const focusBuf = activeMask ? buildMaskBuffer(activeMask, outW, outH) : null;
    for (let y = 0; y < outH; y++) {
      for (let x = 0; x < outW; x++) {
        const i = y * outW + x;
        let bgW = 0;
        if (focusBuf) {
          bgW = 1 - focusBuf[i]!;
        } else {
          // Default smooth center subject radial depth falloff when no mask selected
          const dx = ((x + 0.5) / outW - 0.5) / 0.34;
          const dy = ((y + 0.5) / outH - 0.48) / 0.38;
          bgW = smoothstep(0.65, 1.35, Math.hypot(dx, dy));
        }
        const i3 = i * 3;
        rgb[i3] = rgb[i3]! + (blurred[i3]! - rgb[i3]!) * bgW;
        rgb[i3 + 1] = rgb[i3 + 1]! + (blurred[i3 + 1]! - rgb[i3 + 1]!) * bgW;
        rgb[i3 + 2] = rgb[i3 + 2]! + (blurred[i3 + 2]! - rgb[i3 + 2]!) * bgW;
      }
    }
  }

  if (fx.glow > 0.2 || fx.softFocus > 0.2) {
    const soft = gaussianBlurRgb(rgb, outW, outH, 4.5 + (fx.softFocus / 100) * 5);
    const gMix = (fx.glow / 100) * 0.48;
    const sfMix = (fx.softFocus / 100) * 0.55;
    for (let i = 0; i < total * 3; i++) {
      let v = rgb[i]!;
      const s = soft[i]!;
      if (gMix > 0) v = 1 - (1 - v) * (1 - s * gMix); // screen blend
      if (sfMix > 0) v = v + (s - v) * sfMix;
      rgb[i] = clamp01(v);
    }
  }

  if (fx.bloom > 0.2) {
    const hiPass = new Float32Array(rgb.length);
    for (let i = 0; i < total; i++) {
      const i3 = i * 3;
      const lum = rec709Luma(rgb[i3]!, rgb[i3 + 1]!, rgb[i3 + 2]!);
      const w = smoothstep(0.58, 0.96, lum);
      hiPass[i3] = rgb[i3]! * w;
      hiPass[i3 + 1] = rgb[i3 + 1]! * w;
      hiPass[i3 + 2] = rgb[i3 + 2]! * w;
    }
    const bloomGlow = gaussianBlurRgb(hiPass, outW, outH, 7.5);
    const bAmt = (fx.bloom / 100) * 0.85;
    for (let i = 0; i < total * 3; i++) {
      rgb[i] = clamp01(rgb[i]! + bloomGlow[i]! * bAmt);
    }
  }

  const duoShadow = hexToRgb01(fx.duotone.shadowHex);
  const duoHighlight = hexToRgb01(fx.duotone.highlightHex);
  const duoMix = fx.duotone.enabled ? clamp01(fx.duotone.mix / 100) : 0;
  const sepiaMix = clamp01(fx.sepia / 100);
  const monoMix = clamp01(fx.monochrome / 100);
  const matteAmt = clamp01(fx.matte / 100);
  const vigAmt = fx.vignetteAmount / 100;
  const vigMid = clamp(fx.vignetteMidpoint / 100, 0.05, 1.0);
  const vigFeather = Math.max(0.05, fx.vignetteFeather / 100);
  const vigRound = fx.vignetteRoundness / 100;
  const grainAmt = clamp01(fx.grainAmount / 100) * 0.22;
  const grainScale = Math.max(0.5, fx.grainSize);
  const aspect = outW / Math.max(1, outH);

  const outRgba = new Uint8ClampedArray(total * 4);
  for (let y = 0; y < outH; y++) {
    const ny = (y + 0.5) / outH - 0.5;
    for (let x = 0; x < outW; x++) {
      const nx = (x + 0.5) / outW - 0.5;
      const i = y * outW + x;
      const i3 = i * 3;
      let r = rgb[i3]!;
      let g = rgb[i3 + 1]!;
      let b = rgb[i3 + 2]!;

      // Monochrome
      if (monoMix > 1e-4) {
        const lum = rec709Luma(r, g, b);
        r = r + (lum - r) * monoMix;
        g = g + (lum - g) * monoMix;
        b = b + (lum - b) * monoMix;
      }

      // Sepia
      if (sepiaMix > 1e-4) {
        const sr = clamp01(0.393 * r + 0.769 * g + 0.189 * b);
        const sg = clamp01(0.349 * r + 0.686 * g + 0.168 * b);
        const sb = clamp01(0.272 * r + 0.534 * g + 0.131 * b);
        r = r + (sr - r) * sepiaMix;
        g = g + (sg - g) * sepiaMix;
        b = b + (sb - b) * sepiaMix;
      }

      // Duotone
      if (duoMix > 1e-4) {
        const lum = rec709Luma(r, g, b);
        const dr = duoShadow[0] + (duoHighlight[0] - duoShadow[0]) * lum;
        const dg = duoShadow[1] + (duoHighlight[1] - duoShadow[1]) * lum;
        const db = duoShadow[2] + (duoHighlight[2] - duoShadow[2]) * lum;
        r = r + (dr - r) * duoMix;
        g = g + (dg - g) * duoMix;
        b = b + (db - b) * duoMix;
      }

      // Colour isolation
      if (fx.colourIsolation.enabled) {
        const [h] = rgbToHsl(r, g, b);
        const dist = angularDistanceDeg(h, fx.colourIsolation.targetHue);
        const keep = 1 - smoothstep(fx.colourIsolation.range, fx.colourIsolation.range + Math.max(1, fx.colourIsolation.softness), dist);
        const lum = rec709Luma(r, g, b);
        r = lum + (r - lum) * keep;
        g = lum + (g - lum) * keep;
        b = lum + (b - lum) * keep;
      }

      // Artistic posterization
      if (fx.posterize.enabled) {
        const lv = Math.max(2, Math.round(fx.posterize.levels)) - 1;
        r = Math.round(r * lv) / lv;
        g = Math.round(g * lv) / lv;
        b = Math.round(b * lv) / lv;
      }

      // Matte fade
      if (matteAmt > 1e-4) {
        const lo = matteAmt * 0.13;
        const hi = 1 - matteAmt * 0.08;
        r = lo + r * (hi - lo);
        g = lo + g * (hi - lo);
        b = lo + b * (hi - lo);
      }

      // Vignette
      if (Math.abs(vigAmt) > 1e-4) {
        const rx = nx * (vigRound >= 0 ? 1 + vigRound * (aspect - 1) : 1);
        const ry = ny * (vigRound < 0 ? 1 - vigRound * (1 / aspect - 1) : 1);
        const d = Math.hypot(rx, ry) * 1.4142;
        const mask = smoothstep(vigMid - vigFeather * 0.5, vigMid + vigFeather * 0.6, d);
        if (vigAmt < 0) {
          const mult = Math.max(0, 1 + vigAmt * mask * 0.92);
          r *= mult;
          g *= mult;
          b *= mult;
        } else {
          r = r + (1 - r) * vigAmt * mask * 0.85;
          g = g + (1 - g) * vigAmt * mask * 0.85;
          b = b + (1 - b) * vigAmt * mask * 0.85;
        }
      }

      // Deterministic Film Grain (matches WebGL2 preview & full-res export)
      if (grainAmt > 1e-5) {
        const g1 = deterministicGrainHash(x / grainScale, y / grainScale, fx.grainSeed);
        const lum = rec709Luma(r, g, b);
        const lumMask = 1 - Math.abs(lum - 0.5) * 1.2;
        const delta = g1 * grainAmt * Math.max(0.2, lumMask);
        r = clamp01(r + delta);
        g = clamp01(g + delta);
        b = clamp01(b + delta);
      }

      const o4 = i * 4;
      outRgba[o4] = Math.round(clamp01(r) * 255);
      outRgba[o4 + 1] = Math.round(clamp01(g) * 255);
      outRgba[o4 + 2] = Math.round(clamp01(b) * 255);
      outRgba[o4 + 3] = Math.round(clamp01(alpha[i]!) * 255);
    }
  }

  return { data: outRgba, width: outW, height: outH };
}
