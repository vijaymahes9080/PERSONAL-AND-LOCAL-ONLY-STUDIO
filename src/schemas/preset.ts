import { z } from 'zod';
import { HSL_CHANNELS, PRESET_CATEGORIES } from '../engine/core/types';

const finiteNum = (min: number, max: number) => z.number().finite().min(min).max(max);

const hexColor = z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);

const CurvePointSchema = z.object({
  x: finiteNum(0, 1),
  y: finiteNum(0, 1),
});

const GradeWheelSchema = z.object({
  hue: finiteNum(0, 360),
  saturation: finiteNum(0, 100),
  luminance: finiteNum(-100, 100),
});

const HslChannelValueSchema = z.object({
  h: finiteNum(-100, 100),
  s: finiteNum(-100, 100),
  l: finiteNum(-100, 100),
});

const AdjustmentSectionSchema = z.enum([
  'lens',
  'light',
  'colour',
  'curves',
  'grading',
  'lut',
  'detail',
  'effects',
  'transform',
  'outputSharpening',
]);

export const PartialAdjustmentSchema = z
  .object({
    lens: z
      .object({
        distortion: finiteNum(-50, 50).optional(),
        vignetteCorrection: finiteNum(-100, 100).optional(),
        chromaticAberration: finiteNum(-50, 50).optional(),
      })
      .strict()
      .optional(),
    light: z
      .object({
        exposure: finiteNum(-5, 5).optional(),
        brightness: finiteNum(-100, 100).optional(),
        contrast: finiteNum(-100, 100).optional(),
        highlights: finiteNum(-100, 100).optional(),
        shadows: finiteNum(-100, 100).optional(),
        whites: finiteNum(-100, 100).optional(),
        blacks: finiteNum(-100, 100).optional(),
        gamma: finiteNum(0.2, 3.0).optional(),
        midtones: finiteNum(-100, 100).optional(),
        fade: finiteNum(0, 100).optional(),
        dynamicRange: finiteNum(0, 100).optional(),
      })
      .strict()
      .optional(),
    colour: z
      .object({
        temperature: finiteNum(-100, 100).optional(),
        tint: finiteNum(-100, 100).optional(),
        saturation: finiteNum(-100, 100).optional(),
        vibrance: finiteNum(-100, 100).optional(),
        colourBalance: z
          .object({
            r: finiteNum(-100, 100).optional(),
            g: finiteNum(-100, 100).optional(),
            b: finiteNum(-100, 100).optional(),
          })
          .strict()
          .optional(),
        rgbGain: z
          .object({
            r: finiteNum(-100, 100).optional(),
            g: finiteNum(-100, 100).optional(),
            b: finiteNum(-100, 100).optional(),
          })
          .strict()
          .optional(),
        hsl: z.partialRecord(z.enum(HSL_CHANNELS), HslChannelValueSchema.partial()).optional(),
      })
      .strict()
      .optional(),
    curves: z
      .object({
        master: z.array(CurvePointSchema).min(2).max(16).optional(),
        r: z.array(CurvePointSchema).min(2).max(16).optional(),
        g: z.array(CurvePointSchema).min(2).max(16).optional(),
        b: z.array(CurvePointSchema).min(2).max(16).optional(),
      })
      .strict()
      .optional(),
    grading: z
      .object({
        shadows: GradeWheelSchema.partial().optional(),
        midtones: GradeWheelSchema.partial().optional(),
        highlights: GradeWheelSchema.partial().optional(),
        global: GradeWheelSchema.partial().optional(),
        balance: finiteNum(-100, 100).optional(),
        blending: finiteNum(0, 100).optional(),
        intensity: finiteNum(0, 100).optional(),
      })
      .strict()
      .optional(),
    lut: z
      .object({
        id: z.string().max(120).nullable().optional(),
        intensity: finiteNum(0, 100).optional(),
      })
      .strict()
      .optional(),
    detail: z
      .object({
        sharpening: finiteNum(0, 100).optional(),
        sharpeningRadius: finiteNum(0.5, 3.0).optional(),
        clarity: finiteNum(-100, 100).optional(),
        texture: finiteNum(-100, 100).optional(),
        dehaze: finiteNum(-100, 100).optional(),
        luminanceDenoise: finiteNum(0, 100).optional(),
        colourDenoise: finiteNum(0, 100).optional(),
      })
      .strict()
      .optional(),
    effects: z
      .object({
        gaussianBlur: finiteNum(0, 100).optional(),
        backgroundBlur: finiteNum(0, 100).optional(),
        grainAmount: finiteNum(0, 100).optional(),
        grainSize: finiteNum(0.5, 3.0).optional(),
        grainSeed: z.number().int().min(0).max(2147483647).optional(),
        vignetteAmount: finiteNum(-100, 100).optional(),
        vignetteMidpoint: finiteNum(0, 100).optional(),
        vignetteFeather: finiteNum(0, 100).optional(),
        vignetteRoundness: finiteNum(-100, 100).optional(),
        glow: finiteNum(0, 100).optional(),
        bloom: finiteNum(0, 100).optional(),
        matte: finiteNum(0, 100).optional(),
        sepia: finiteNum(0, 100).optional(),
        monochrome: finiteNum(0, 100).optional(),
        softFocus: finiteNum(0, 100).optional(),
        duotone: z
          .object({
            enabled: z.boolean().optional(),
            shadowHex: hexColor.optional(),
            highlightHex: hexColor.optional(),
            mix: finiteNum(0, 100).optional(),
          })
          .strict()
          .optional(),
        colourIsolation: z
          .object({
            enabled: z.boolean().optional(),
            targetHue: finiteNum(0, 360).optional(),
            range: finiteNum(5, 90).optional(),
            softness: finiteNum(1, 60).optional(),
          })
          .strict()
          .optional(),
        posterize: z
          .object({
            enabled: z.boolean().optional(),
            levels: z.number().int().min(2).max(24).optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .optional(),
    outputSharpening: finiteNum(0, 100).optional(),
  })
  .strict();

export const PresetSchema = z
  .object({
    id: z.string().min(1).max(100).regex(/^[a-zA-Z0-9._-]+$/),
    name: z.string().min(1).max(80),
    category: z.union([z.enum(PRESET_CATEGORIES), z.literal('Custom')]),
    description: z.string().max(240).default(''),
    version: z.literal('1.0.0'),
    defaultIntensity: finiteNum(0, 100).default(100),
    supportedAdjustments: z.array(AdjustmentSectionSchema).min(1).max(10),
    adjustments: PartialAdjustmentSchema,
    isCustom: z.boolean().optional(),
  })
  .strict();

export const PresetFileSchema = z
  .object({
    schema: z.literal('personal-local-only-studio/preset'),
    version: z.literal('1.0.0'),
    preset: PresetSchema,
  })
  .strict();

export const PresetCollectionFileSchema = z
  .object({
    schema: z.literal('personal-local-only-studio/preset-collection'),
    version: z.literal('1.0.0'),
    name: z.string().min(1).max(100),
    presets: z.array(PresetSchema).min(1).max(500),
  })
  .strict();

export function parseImportedPresetJson(rawText: string) {
  if (rawText.length > 5 * 1024 * 1024) {
    return { ok: false as const, error: 'Preset file exceeds maximum allowed size (5 MB).' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false as const, error: 'Invalid JSON syntax.' };
  }

  // Try collection envelope first
  const colRes = PresetCollectionFileSchema.safeParse(parsed);
  if (colRes.success) {
    return { ok: true as const, presets: colRes.data.presets };
  }

  // Try single preset envelope
  const singleEnv = PresetFileSchema.safeParse(parsed);
  if (singleEnv.success) {
    return { ok: true as const, presets: [singleEnv.data.preset] };
  }

  // Try bare preset object
  const bare = PresetSchema.safeParse(parsed);
  if (bare.success) {
    return { ok: true as const, presets: [bare.data] };
  }

  const issue = bare.error.issues[0];
  return {
    ok: false as const,
    error: `Invalid preset schema${issue ? ` (${issue.path.join('.')}: ${issue.message})` : ''}.`,
  };
}
