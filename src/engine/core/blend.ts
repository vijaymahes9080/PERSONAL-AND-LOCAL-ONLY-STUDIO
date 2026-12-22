import { evaluateCurve } from '../../utils/curveMath';
import { cloneAdjustments, createDefaultAdjustments, materializePartial } from './defaults';
import type {
  AdjustmentParams,
  AdjustmentSection,
  CurvePoint,
  GradeWheel,
  PartialAdjustmentParams,
} from './types';
import { HSL_CHANNELS } from './types';

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpHue(a: number, b: number, t: number): number {
  let diff = ((b - a + 540) % 360) - 180;
  if (Math.abs(diff) === 180 && a > b) diff = -180;
  return (a + diff * t + 360) % 360;
}

function blendWheel(base: GradeWheel, target: GradeWheel, t: number): GradeWheel {
  if (t <= 0) return { ...base };
  if (t >= 1) return { ...target };
  if (base.saturation < 0.01 && target.saturation > 0.01) {
    return {
      hue: target.hue,
      saturation: lerp(0, target.saturation, t),
      luminance: lerp(base.luminance, target.luminance, t),
    };
  }
  return {
    hue: lerpHue(base.hue, target.hue, t),
    saturation: lerp(base.saturation, target.saturation, t),
    luminance: lerp(base.luminance, target.luminance, t),
  };
}

function blendCurves(base: CurvePoint[], target: CurvePoint[], t: number): CurvePoint[] {
  if (t <= 0) return base.map((p) => ({ ...p }));
  if (t >= 1) return target.map((p) => ({ ...p }));
  // Check exact identity match so we don't inflate point count unnecessarily
  const xs = new Set<number>([0, 1]);
  for (const p of base) xs.add(Number(p.x.toFixed(4)));
  for (const p of target) xs.add(Number(p.x.toFixed(4)));
  const sortedX = Array.from(xs).sort((a, b) => a - b);
  return sortedX.map((x) => ({
    x,
    y: Math.max(0, Math.min(1, lerp(evaluateCurve(base, x), evaluateCurve(target, x), t))),
  }));
}

/**
 * Deterministic parameter blend between base and target.
 * Guarantees t === 0 returns an exact unmodified copy of base (preserving transforms).
 */
export function blendAdjustments(
  base: AdjustmentParams,
  target: AdjustmentParams,
  rawT: number,
): AdjustmentParams {
  const t = Math.max(0, Math.min(1, rawT));
  if (t === 0) return cloneAdjustments(base);
  if (t === 1) {
    const out = cloneAdjustments(target);
    // Presets never overwrite non-destructive geometry/transform
    out.transform = structuredClone(base.transform);
    return out;
  }

  const out = createDefaultAdjustments();
  out.transform = structuredClone(base.transform);

  out.lens = {
    distortion: lerp(base.lens.distortion, target.lens.distortion, t),
    vignetteCorrection: lerp(base.lens.vignetteCorrection, target.lens.vignetteCorrection, t),
    chromaticAberration: lerp(base.lens.chromaticAberration, target.lens.chromaticAberration, t),
  };

  out.light = {
    exposure: lerp(base.light.exposure, target.light.exposure, t),
    brightness: lerp(base.light.brightness, target.light.brightness, t),
    contrast: lerp(base.light.contrast, target.light.contrast, t),
    highlights: lerp(base.light.highlights, target.light.highlights, t),
    shadows: lerp(base.light.shadows, target.light.shadows, t),
    whites: lerp(base.light.whites, target.light.whites, t),
    blacks: lerp(base.light.blacks, target.light.blacks, t),
    gamma: lerp(base.light.gamma, target.light.gamma, t),
    midtones: lerp(base.light.midtones, target.light.midtones, t),
    fade: lerp(base.light.fade, target.light.fade, t),
    dynamicRange: lerp(base.light.dynamicRange, target.light.dynamicRange, t),
  };

  out.colour.temperature = lerp(base.colour.temperature, target.colour.temperature, t);
  out.colour.tint = lerp(base.colour.tint, target.colour.tint, t);
  out.colour.saturation = lerp(base.colour.saturation, target.colour.saturation, t);
  out.colour.vibrance = lerp(base.colour.vibrance, target.colour.vibrance, t);
  out.colour.colourBalance = {
    r: lerp(base.colour.colourBalance.r, target.colour.colourBalance.r, t),
    g: lerp(base.colour.colourBalance.g, target.colour.colourBalance.g, t),
    b: lerp(base.colour.colourBalance.b, target.colour.colourBalance.b, t),
  };
  out.colour.rgbGain = {
    r: lerp(base.colour.rgbGain.r, target.colour.rgbGain.r, t),
    g: lerp(base.colour.rgbGain.g, target.colour.rgbGain.g, t),
    b: lerp(base.colour.rgbGain.b, target.colour.rgbGain.b, t),
  };
  for (const ch of HSL_CHANNELS) {
    out.colour.hsl[ch] = {
      h: lerp(base.colour.hsl[ch].h, target.colour.hsl[ch].h, t),
      s: lerp(base.colour.hsl[ch].s, target.colour.hsl[ch].s, t),
      l: lerp(base.colour.hsl[ch].l, target.colour.hsl[ch].l, t),
    };
  }

  out.curves = {
    master: blendCurves(base.curves.master, target.curves.master, t),
    r: blendCurves(base.curves.r, target.curves.r, t),
    g: blendCurves(base.curves.g, target.curves.g, t),
    b: blendCurves(base.curves.b, target.curves.b, t),
  };

  out.grading = {
    shadows: blendWheel(base.grading.shadows, target.grading.shadows, t),
    midtones: blendWheel(base.grading.midtones, target.grading.midtones, t),
    highlights: blendWheel(base.grading.highlights, target.grading.highlights, t),
    global: blendWheel(base.grading.global, target.grading.global, t),
    balance: lerp(base.grading.balance, target.grading.balance, t),
    blending: lerp(base.grading.blending, target.grading.blending, t),
    intensity: lerp(base.grading.intensity, target.grading.intensity, t),
  };

  out.lut = {
    id: target.lut.id ?? base.lut.id,
    intensity: target.lut.id ? lerp(0, target.lut.intensity, t) : lerp(base.lut.intensity, 0, t),
  };

  out.detail = {
    sharpening: lerp(base.detail.sharpening, target.detail.sharpening, t),
    sharpeningRadius: lerp(base.detail.sharpeningRadius, target.detail.sharpeningRadius, t),
    clarity: lerp(base.detail.clarity, target.detail.clarity, t),
    texture: lerp(base.detail.texture, target.detail.texture, t),
    dehaze: lerp(base.detail.dehaze, target.detail.dehaze, t),
    luminanceDenoise: lerp(base.detail.luminanceDenoise, target.detail.luminanceDenoise, t),
    colourDenoise: lerp(base.detail.colourDenoise, target.detail.colourDenoise, t),
  };

  out.effects = {
    gaussianBlur: lerp(base.effects.gaussianBlur, target.effects.gaussianBlur, t),
    backgroundBlur: lerp(base.effects.backgroundBlur, target.effects.backgroundBlur, t),
    grainAmount: lerp(base.effects.grainAmount, target.effects.grainAmount, t),
    grainSize: lerp(base.effects.grainSize, target.effects.grainSize, t),
    grainSeed: target.effects.grainSeed,
    vignetteAmount: lerp(base.effects.vignetteAmount, target.effects.vignetteAmount, t),
    vignetteMidpoint: lerp(base.effects.vignetteMidpoint, target.effects.vignetteMidpoint, t),
    vignetteFeather: lerp(base.effects.vignetteFeather, target.effects.vignetteFeather, t),
    vignetteRoundness: lerp(base.effects.vignetteRoundness, target.effects.vignetteRoundness, t),
    glow: lerp(base.effects.glow, target.effects.glow, t),
    bloom: lerp(base.effects.bloom, target.effects.bloom, t),
    matte: lerp(base.effects.matte, target.effects.matte, t),
    sepia: lerp(base.effects.sepia, target.effects.sepia, t),
    monochrome: lerp(base.effects.monochrome, target.effects.monochrome, t),
    softFocus: lerp(base.effects.softFocus, target.effects.softFocus, t),
    duotone: {
      enabled: t > 0 && target.effects.duotone.enabled ? true : base.effects.duotone.enabled,
      shadowHex: target.effects.duotone.enabled
        ? target.effects.duotone.shadowHex
        : base.effects.duotone.shadowHex,
      highlightHex: target.effects.duotone.enabled
        ? target.effects.duotone.highlightHex
        : base.effects.duotone.highlightHex,
      mix: lerp(
        base.effects.duotone.enabled ? base.effects.duotone.mix : 0,
        target.effects.duotone.enabled ? target.effects.duotone.mix : 0,
        t,
      ),
    },
    colourIsolation: {
      enabled: target.effects.colourIsolation.enabled || base.effects.colourIsolation.enabled,
      targetHue: target.effects.colourIsolation.enabled
        ? target.effects.colourIsolation.targetHue
        : base.effects.colourIsolation.targetHue,
      range: lerp(
        base.effects.colourIsolation.range,
        target.effects.colourIsolation.range,
        t,
      ),
      softness: lerp(
        base.effects.colourIsolation.softness,
        target.effects.colourIsolation.softness,
        t,
      ),
    },
    posterize: {
      enabled: t >= 0.5 ? target.effects.posterize.enabled : base.effects.posterize.enabled,
      levels: Math.round(lerp(base.effects.posterize.levels, target.effects.posterize.levels, t)),
    },
  };

  out.outputSharpening = lerp(base.outputSharpening, target.outputSharpening, t);
  return out;
}

export function applyPresetWithIntensity(
  current: AdjustmentParams,
  presetPartial: PartialAdjustmentParams,
  intensityPercent: number,
): AdjustmentParams {
  const base = createDefaultAdjustments();
  base.transform = structuredClone(current.transform);
  const full = materializePartial(presetPartial);
  full.transform = structuredClone(current.transform);
  return blendAdjustments(base, full, intensityPercent / 100);
}

export function syncAdjustmentSections(
  source: AdjustmentParams,
  target: AdjustmentParams,
  sections: AdjustmentSection[],
): AdjustmentParams {
  const out = cloneAdjustments(target);
  for (const s of sections) {
    if (s === 'outputSharpening') {
      out.outputSharpening = source.outputSharpening;
    } else {
      (out as unknown as Record<string, unknown>)[s] = structuredClone(source[s]);
    }
  }
  return out;
}
