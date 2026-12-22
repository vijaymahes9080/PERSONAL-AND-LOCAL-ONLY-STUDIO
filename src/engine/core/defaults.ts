import type {
  AdjustmentParams,
  AdjustmentSection,
  CurvePoint,
  HslChannel,
  HslChannelValue,
  MaskAdjustments,
  PartialAdjustmentParams,
  SelectiveMask,
  TransformState,
} from './types';
import { HSL_CHANNELS } from './types';

export function identityCurve(): CurvePoint[] {
  return [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ];
}

export function createNeutralHsl(): Record<HslChannel, HslChannelValue> {
  const hsl = {} as Record<HslChannel, HslChannelValue>;
  for (const ch of HSL_CHANNELS) {
    hsl[ch] = { h: 0, s: 0, l: 0 };
  }
  return hsl;
}

export function createDefaultTransform(): TransformState {
  return {
    crop: { x: 0, y: 0, w: 1, h: 1 },
    aspectRatio: 'original',
    customAspectW: 4,
    customAspectH: 5,
    rotate90: 0,
    angle: 0,
    flipH: false,
    flipV: false,
    perspectiveV: 0,
    perspectiveH: 0,
  };
}

export function createDefaultMaskAdjustments(): MaskAdjustments {
  return {
    exposure: 0,
    contrast: 0,
    highlights: 0,
    shadows: 0,
    temperature: 0,
    tint: 0,
    saturation: 0,
    clarity: 0,
    sharpening: 0,
    blur: 0,
  };
}

export function createDefaultMask(
  id: string,
  type: SelectiveMask['type'],
  name: string,
): SelectiveMask {
  return {
    id,
    name,
    type,
    visible: true,
    inverted: false,
    opacity: 1,
    feather: 0.35,
    strokes: [],
    linear: { x0: 0.5, y0: 0.25, x1: 0.5, y1: 0.75 },
    radial: { cx: 0.5, cy: 0.5, rx: 0.32, ry: 0.32, rotation: 0 },
    colourRange: { hue: 200, range: 35, softness: 20, satMin: 15 },
    luminanceRange: { min: 0.3, max: 0.8, softness: 0.15 },
    adjustments: createDefaultMaskAdjustments(),
  };
}

export function createDefaultAdjustments(): AdjustmentParams {
  return {
    version: 1,
    lens: {
      distortion: 0,
      vignetteCorrection: 0,
      chromaticAberration: 0,
    },
    light: {
      exposure: 0,
      brightness: 0,
      contrast: 0,
      highlights: 0,
      shadows: 0,
      whites: 0,
      blacks: 0,
      gamma: 1,
      midtones: 0,
      fade: 0,
      dynamicRange: 0,
    },
    colour: {
      temperature: 0,
      tint: 0,
      saturation: 0,
      vibrance: 0,
      colourBalance: { r: 0, g: 0, b: 0 },
      rgbGain: { r: 0, g: 0, b: 0 },
      hsl: createNeutralHsl(),
    },
    curves: {
      master: identityCurve(),
      r: identityCurve(),
      g: identityCurve(),
      b: identityCurve(),
    },
    grading: {
      shadows: { hue: 0, saturation: 0, luminance: 0 },
      midtones: { hue: 0, saturation: 0, luminance: 0 },
      highlights: { hue: 0, saturation: 0, luminance: 0 },
      global: { hue: 0, saturation: 0, luminance: 0 },
      balance: 0,
      blending: 50,
      intensity: 100,
    },
    lut: {
      id: null,
      intensity: 100,
    },
    detail: {
      sharpening: 0,
      sharpeningRadius: 1.0,
      clarity: 0,
      texture: 0,
      dehaze: 0,
      luminanceDenoise: 0,
      colourDenoise: 0,
    },
    effects: {
      gaussianBlur: 0,
      backgroundBlur: 0,
      grainAmount: 0,
      grainSize: 1.2,
      grainSeed: 1337,
      vignetteAmount: 0,
      vignetteMidpoint: 55,
      vignetteFeather: 65,
      vignetteRoundness: 0,
      glow: 0,
      bloom: 0,
      matte: 0,
      sepia: 0,
      monochrome: 0,
      softFocus: 0,
      duotone: {
        enabled: false,
        shadowHex: '#152038',
        highlightHex: '#f5d4a1',
        mix: 0,
      },
      colourIsolation: {
        enabled: false,
        targetHue: 0,
        range: 25,
        softness: 15,
      },
      posterize: {
        enabled: false,
        levels: 8,
      },
    },
    transform: createDefaultTransform(),
    outputSharpening: 0,
  };
}

export const DEFAULT_ADJUSTMENTS: AdjustmentParams = createDefaultAdjustments();

export function cloneAdjustments(src: AdjustmentParams): AdjustmentParams {
  return structuredClone(src);
}

export function cloneMasks(masks: SelectiveMask[]): SelectiveMask[] {
  return structuredClone(masks);
}

export function materializePartial(partial: PartialAdjustmentParams): AdjustmentParams {
  const out = createDefaultAdjustments();
  if (partial.lens) Object.assign(out.lens, partial.lens);
  if (partial.light) Object.assign(out.light, partial.light);
  if (partial.colour) {
    const { colourBalance, rgbGain, hsl, ...rest } = partial.colour;
    Object.assign(out.colour, rest);
    if (colourBalance) Object.assign(out.colour.colourBalance, colourBalance);
    if (rgbGain) Object.assign(out.colour.rgbGain, rgbGain);
    if (hsl) {
      for (const ch of HSL_CHANNELS) {
        const entry = hsl[ch];
        if (entry) Object.assign(out.colour.hsl[ch], entry);
      }
    }
  }
  if (partial.curves) {
    if (partial.curves.master) out.curves.master = partial.curves.master.map((p) => ({ ...p }));
    if (partial.curves.r) out.curves.r = partial.curves.r.map((p) => ({ ...p }));
    if (partial.curves.g) out.curves.g = partial.curves.g.map((p) => ({ ...p }));
    if (partial.curves.b) out.curves.b = partial.curves.b.map((p) => ({ ...p }));
  }
  if (partial.grading) {
    const { shadows, midtones, highlights, global, ...rest } = partial.grading;
    Object.assign(out.grading, rest);
    if (shadows) Object.assign(out.grading.shadows, shadows);
    if (midtones) Object.assign(out.grading.midtones, midtones);
    if (highlights) Object.assign(out.grading.highlights, highlights);
    if (global) Object.assign(out.grading.global, global);
  }
  if (partial.lut) Object.assign(out.lut, partial.lut);
  if (partial.detail) Object.assign(out.detail, partial.detail);
  if (partial.effects) {
    const { duotone, colourIsolation, posterize, ...rest } = partial.effects;
    Object.assign(out.effects, rest);
    if (duotone) Object.assign(out.effects.duotone, duotone);
    if (colourIsolation) Object.assign(out.effects.colourIsolation, colourIsolation);
    if (posterize) Object.assign(out.effects.posterize, posterize);
  }
  if (partial.outputSharpening !== undefined) {
    out.outputSharpening = partial.outputSharpening;
  }
  return out;
}

export function resetAdjustmentSection(
  current: AdjustmentParams,
  section: AdjustmentSection,
): AdjustmentParams {
  const next = cloneAdjustments(current);
  const fresh = createDefaultAdjustments();
  if (section === 'outputSharpening') {
    next.outputSharpening = fresh.outputSharpening;
  } else {
    (next as unknown as Record<string, unknown>)[section] = fresh[section];
  }
  return next;
}

export function isEqualToBaseline(params: AdjustmentParams, eps = 1e-4): boolean {
  const base = DEFAULT_ADJUSTMENTS;
  const checkObj = (a: unknown, b: unknown): boolean => {
    if (typeof a === 'number' && typeof b === 'number') {
      return Math.abs(a - b) <= eps;
    }
    if (typeof a === 'boolean' || typeof a === 'string' || a === null) {
      return a === b;
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      if (a.length !== b.length) return false;
      return a.every((v, i) => checkObj(v, b[i]));
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      const ka = Object.keys(a);
      const kb = Object.keys(b);
      if (ka.length !== kb.length) return false;
      return ka.every((k) =>
        checkObj((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]),
      );
    }
    return false;
  };
  return checkObj(params, base);
}
