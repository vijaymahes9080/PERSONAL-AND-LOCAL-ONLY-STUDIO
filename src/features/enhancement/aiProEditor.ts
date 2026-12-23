import { clamp } from '../../utils/colorMath';
import type { PixelBuffer } from '../../engine/core/cpuPipeline';
import { cloneAdjustments } from '../../engine/core/defaults';
import type { AdjustmentParams, PresetCategory } from '../../engine/core/types';
import { BUILT_IN_PRESETS } from '../presets';
import { computeAutoEnhanceAndDenoise } from './autoEnhance';
import { analyzeSceneFeatures, type SceneFeatures, type SceneIssue, type SceneType } from './sceneAnalyzer';

export type AiStyleId = 'natural-pro' | 'editorial' | 'cinematic' | 'vivid';

export interface AiStyleMeta {
  id: AiStyleId;
  label: string;
  subtitle: string;
  defaultIntensity: number; // 0..100
  swatch: string;
}

export const AI_STYLE_META: readonly AiStyleMeta[] = [
  {
    id: 'natural-pro',
    label: 'Natural Pro',
    subtitle: 'Clean & balanced',
    defaultIntensity: 85,
    swatch: 'linear-gradient(90deg, #4b6cb7 0%, #8ea4d2 50%, #e6d7c3 100%)',
  },
  {
    id: 'editorial',
    label: 'Editorial',
    subtitle: 'Soft matte film',
    defaultIntensity: 82,
    swatch: 'linear-gradient(90deg, #3c4858 0%, #98a2b3 52%, #e8dfd5 100%)',
  },
  {
    id: 'cinematic',
    label: 'Cinematic',
    subtitle: 'Teal & warm split',
    defaultIntensity: 88,
    swatch: 'linear-gradient(90deg, #1b4965 0%, #5c7c8a 46%, #e09f5a 100%)',
  },
  {
    id: 'vivid',
    label: 'Vivid',
    subtitle: 'Crisp & punchy',
    defaultIntensity: 80,
    swatch: 'linear-gradient(90deg, #2b59c3 0%, #20a39e 50%, #f4a261 100%)',
  },
] as const;

export function getAiStyleMeta(id: AiStyleId): AiStyleMeta {
  return AI_STYLE_META.find((s) => s.id === id) ?? AI_STYLE_META[0]!;
}

export interface AiProEditPlan {
  features: SceneFeatures;
  scene: SceneType;
  sceneLabel: string;
  matchScore: number;
  issues: SceneIssue[];
  deltaPills: string[];
  style: AiStyleId;
  targetAdjustments: AdjustmentParams;
  recommendedPresetIds: string[];
}

const SCENE_PRESET_CATEGORIES: Record<SceneType, readonly PresetCategory[]> = {
  portrait: ['Natural Portrait', 'Bright and Airy', 'Golden Hour'],
  'golden-hour': ['Golden Hour', 'Cinematic', 'Film Emulation'],
  landscape: ['Nature and Landscape', 'Travel Photography', 'HDR-Inspired'],
  'night-low-light': ['Dark and Moody', 'Cinematic', 'Urban and Street'],
  'bright-high-key': ['Bright and Airy', 'Natural Portrait', 'Product Photography'],
  monochrome: ['Black and White', 'Vintage and Retro', 'Cinematic'],
  general: ['Cinematic', 'Film Emulation', 'Social Media and Lifestyle'],
};

const STYLE_CATEGORY_BOOST: Record<AiStyleId, readonly PresetCategory[]> = {
  'natural-pro': ['Natural Portrait', 'Nature and Landscape', 'Bright and Airy'],
  editorial: ['Film Emulation', 'Vintage and Retro', 'Architecture and Interior'],
  cinematic: ['Cinematic', 'Teal and Orange', 'Dark and Moody'],
  vivid: ['Travel Photography', 'HDR-Inspired', 'Social Media and Lifestyle'],
};

function pickRecommendedPresets(scene: SceneType, style: AiStyleId): string[] {
  const preferred = SCENE_PRESET_CATEGORIES[scene];
  const styleBoost = STYLE_CATEGORY_BOOST[style];

  const scored = BUILT_IN_PRESETS.map((preset, idx) => {
    let score = 0;
    const prefIdx = preferred.indexOf(preset.category as PresetCategory);
    if (prefIdx !== -1) score += 10 - prefIdx * 2;
    const boostIdx = styleBoost.indexOf(preset.category as PresetCategory);
    if (boostIdx !== -1) score += 6 - boostIdx;
    // Slight deterministic diversity bump so top 3 come from distinct categories
    score += ((idx % 7) * 0.05);
    return { preset, score };
  }).sort((a, b) => b.score - a.score);

  const picked: string[] = [];
  const usedCategories = new Set<string>();
  for (const item of scored) {
    if (picked.length >= 3) break;
    if (!usedCategories.has(item.preset.category)) {
      picked.push(item.preset.id);
      usedCategories.add(item.preset.category);
    }
  }
  if (picked.length < 3) {
    for (const item of scored) {
      if (picked.length >= 3) break;
      if (!picked.includes(item.preset.id)) picked.push(item.preset.id);
    }
  }
  return picked;
}

/**
 * Generates a full non-destructive multi-stage pro edit recipe strictly in browser memory.
 * Seeds core Light/WB/Denoise/Sharpen from computeAutoEnhanceAndDenoise(), then applies
 * scene-aware curves, 8-channel HSL, 4-wheel colour grading, detail, and framing effects.
 */
export function generateAiProEditPlan(
  img: PixelBuffer,
  current: AdjustmentParams,
  style: AiStyleId = 'natural-pro',
): AiProEditPlan {
  const features = analyzeSceneFeatures(img);
  const { scene, sceneLabel, matchScore, issues } = features;

  // Preserve active transform & LUT cleanly by seeding from a full clone of current
  const baseClone = cloneAdjustments(current);
  const { next } = computeAutoEnhanceAndDenoise(img, baseClone);
  const deltaPills: string[] = [];

  // 1. Scene-aware Light & White Balance refinement
  if (scene === 'golden-hour') {
    // Preserve intentional warm sunset glow instead of neutralizing it to cold gray
    next.colour.temperature = Math.round(clamp(next.colour.temperature * 0.3 + 8, -12, 24));
    next.colour.tint = Math.round(clamp(next.colour.tint * 0.4 + 3, -10, 14));
    next.light.highlights = Math.min(next.light.highlights, -22);
    next.colour.vibrance = Math.max(next.colour.vibrance, 16);
  } else if (scene === 'monochrome') {
    // Avoid introducing false color casts on grayscale frames
    next.colour.temperature = 0;
    next.colour.tint = 0;
    next.colour.vibrance = 0;
    next.light.contrast = Math.round(clamp(next.light.contrast + 12, 10, 42));
    next.effects.monochrome = Math.max(next.effects.monochrome, 100);
  } else if (scene === 'portrait') {
    // Gentle flattering WB & restrained highlight roll-off for skin
    next.colour.temperature = Math.round(clamp(next.colour.temperature * 0.55 + 2, -18, 20));
    next.light.contrast = Math.round(clamp(next.light.contrast * 0.72, 4, 22));
    next.light.shadows = Math.round(clamp(next.light.shadows + 8, 12, 52));
    next.detail.clarity = Math.round(clamp(next.detail.clarity - 12, -10, 6));
    next.detail.texture = -4;
    next.colour.hsl.orange.l = 8;
    next.colour.hsl.orange.s = -6;
    next.colour.hsl.red.s = -5;
    deltaPills.push('Skin HSL');
  } else if (scene === 'landscape') {
    next.detail.clarity = Math.round(clamp(next.detail.clarity + 10, 10, 28));
    if (features.hazeScore > 0.32) {
      next.detail.dehaze = Math.round(clamp((features.hazeScore - 0.25) * 48, 8, 30));
      deltaPills.push(`Dehaze +${next.detail.dehaze}`);
    }
    if (features.skyPixelRatio > 0.18) {
      next.colour.hsl.blue.s = 16;
      next.colour.hsl.blue.l = -10;
      next.colour.hsl.aqua.s = 10;
      deltaPills.push('Sky HSL');
    }
    if (features.foliagePixelRatio > 0.18) {
      next.colour.hsl.green.h = -6;
      next.colour.hsl.green.s = 8;
      next.colour.hsl.green.l = -4;
      next.colour.hsl.yellow.h = 6;
      deltaPills.push('Foliage HSL');
    }
  } else if (scene === 'night-low-light') {
    next.light.exposure = Number(clamp(next.light.exposure + 0.15, -1.0, 2.0).toFixed(2));
    next.light.blacks = Math.min(next.light.blacks, -6);
    next.light.dynamicRange = Math.max(next.light.dynamicRange, 32);
    next.detail.luminanceDenoise = Math.max(next.detail.luminanceDenoise, 24);
    next.detail.colourDenoise = Math.max(next.detail.colourDenoise, 34);
    next.effects.bloom = Math.max(next.effects.bloom, 6);
  } else if (scene === 'bright-high-key') {
    next.light.highlights = Math.min(next.light.highlights, -18);
    next.light.exposure = Number(clamp(next.light.exposure - 0.15, -1.6, 0.8).toFixed(2));
    next.light.blacks = Math.round(clamp(next.light.blacks - 8, -28, 0));
  }

  // Subtle global dehaze if haze detected outside landscape
  if (scene !== 'landscape' && features.hazeScore > 0.42) {
    next.detail.dehaze = Math.max(next.detail.dehaze, Math.round(clamp((features.hazeScore - 0.3) * 38, 6, 22)));
    deltaPills.push(`Dehaze +${next.detail.dehaze}`);
  }

  // 2. Adaptive Style Layer (Curves, Colour Grading, Finishing)
  const isMono = scene === 'monochrome';
  if (style === 'natural-pro') {
    next.curves.master = [
      { x: 0, y: 0 },
      { x: 0.25, y: 0.235 },
      { x: 0.75, y: 0.768 },
      { x: 1, y: 1 },
    ];
    if (!isMono) {
      next.grading.shadows = { hue: 215, saturation: 4, luminance: -2 };
      next.grading.highlights = { hue: 40, saturation: 4, luminance: 2 };
      next.grading.intensity = 70;
    }
    deltaPills.push('S-Curve');
  } else if (style === 'editorial') {
    next.curves.master = [
      { x: 0, y: 0.04 },
      { x: 0.25, y: 0.24 },
      { x: 0.75, y: 0.76 },
      { x: 1, y: 0.96 },
    ];
    next.effects.matte = Math.max(next.effects.matte, 10);
    next.light.fade = Math.max(next.light.fade, 6);
    next.colour.saturation = isMono ? 0 : Math.round(clamp(next.colour.saturation - 8, -24, 10));
    next.colour.vibrance = isMono ? 0 : Math.round(clamp(next.colour.vibrance - 4, -10, 18));
    if (!isMono) {
      next.grading.shadows = { hue: 222, saturation: 8, luminance: -2 };
      next.grading.highlights = { hue: 36, saturation: 7, luminance: 2 };
      next.grading.intensity = 80;
    }
    deltaPills.push('Matte Curve');
  } else if (style === 'cinematic') {
    next.curves.master = [
      { x: 0, y: 0.02 },
      { x: 0.22, y: 0.195 },
      { x: 0.78, y: 0.805 },
      { x: 1, y: 0.985 },
    ];
    next.light.contrast = Math.round(clamp(next.light.contrast + 8, 8, 46));
    next.effects.vignetteAmount = Math.min(next.effects.vignetteAmount, -18);
    next.effects.vignetteFeather = 72;
    next.effects.grainAmount = Math.max(next.effects.grainAmount, 6);
    if (!isMono) {
      next.colour.saturation = Math.round(clamp(next.colour.saturation - 4, -20, 12));
      next.grading.shadows = { hue: 198, saturation: 18, luminance: -4 };
      next.grading.highlights = { hue: 34, saturation: 15, luminance: 3 };
      next.grading.balance = -6;
      next.grading.intensity = 85;
      deltaPills.push('Teal/Warm Split');
    } else {
      deltaPills.push('Cinema Curve');
    }
  } else if (style === 'vivid') {
    next.curves.master = [
      { x: 0, y: 0 },
      { x: 0.22, y: 0.19 },
      { x: 0.78, y: 0.82 },
      { x: 1, y: 1 },
    ];
    next.light.contrast = Math.round(clamp(next.light.contrast + 10, 10, 48));
    next.detail.clarity = Math.round(clamp(next.detail.clarity + (scene === 'portrait' ? 2 : 8), -4, 32));
    if (!isMono) {
      next.colour.vibrance = Math.round(clamp(next.colour.vibrance + 14, 12, 46));
      next.colour.saturation = Math.round(clamp(next.colour.saturation + 6, 0, 22));
    }
    deltaPills.push('Vivid Punch');
  }

  // Subtle subject-framing vignette when edges are brighter than center
  if (features.edgeLuma > features.centerLuma + 0.04 && next.effects.vignetteAmount === 0) {
    next.effects.vignetteAmount = -12;
    next.effects.vignetteFeather = 78;
    deltaPills.push('Vignette -12');
  }

  // Build concise, readable top-line delta pills
  const summaryPills: string[] = [];
  if (Math.abs(next.light.exposure) >= 0.08) {
    const sign = next.light.exposure > 0 ? '+' : '';
    summaryPills.push(`${sign}${next.light.exposure.toFixed(2)} EV`);
  }
  if (Math.abs(next.colour.temperature) >= 4) {
    const sign = next.colour.temperature > 0 ? '+' : '';
    summaryPills.push(`WB ${sign}${next.colour.temperature}`);
  }
  if (Math.abs(next.light.shadows) >= 12) {
    summaryPills.push(`Shadows ${next.light.shadows > 0 ? '+' : ''}${next.light.shadows}`);
  }
  if (next.light.highlights <= -12) {
    summaryPills.push(`Highlights ${next.light.highlights}`);
  }
  if (next.detail.luminanceDenoise >= 12) {
    summaryPills.push(`Denoise ${next.detail.luminanceDenoise}`);
  }

  // Merge unique pills, cap cleanly at 6 for compact UI
  const allPills = Array.from(new Set([...summaryPills, ...deltaPills])).slice(0, 6);

  return {
    features,
    scene,
    sceneLabel,
    matchScore,
    issues,
    deltaPills: allPills,
    style,
    targetAdjustments: next,
    recommendedPresetIds: pickRecommendedPresets(scene, style),
  };
}
