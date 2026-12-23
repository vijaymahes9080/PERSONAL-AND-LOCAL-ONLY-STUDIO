import { clamp, rec709Luma, rgbToHsl, rgbToYcbcr } from '../../utils/colorMath';
import type { PixelBuffer } from '../../engine/core/cpuPipeline';
import { analyzeImagePixels, type AutoEnhanceAnalysis } from './autoEnhance';

export type SceneType =
  | 'portrait'
  | 'golden-hour'
  | 'landscape'
  | 'night-low-light'
  | 'bright-high-key'
  | 'monochrome'
  | 'general';

export interface SceneIssue {
  id: string;
  label: string;
  tone: 'warning' | 'info' | 'success';
}

export interface SceneFeatures extends AutoEnhanceAnalysis {
  // Spatial luminance zones (0..1)
  topThirdLuma: number;
  midThirdLuma: number;
  bottomThirdLuma: number;
  centerLuma: number;
  edgeLuma: number;
  clippedHighlightsRatio: number;
  crushedShadowsRatio: number;

  // Semantic pixel ratios (0..1)
  skinPixelRatio: number;
  skyPixelRatio: number;
  foliagePixelRatio: number;
  warmRatio: number;
  hazeScore: number;
  monochromeScore: number;

  // Classification
  scene: SceneType;
  sceneLabel: string;
  matchScore: number; // 0..1 heuristic match score (not calibrated ML probability)
  issues: SceneIssue[];
}

const SCENE_LABELS: Record<SceneType, string> = {
  portrait: 'Portrait',
  'golden-hour': 'Golden Hour',
  landscape: 'Landscape',
  'night-low-light': 'Night · Low-Light',
  'bright-high-key': 'Bright · High-Key',
  monochrome: 'Monochrome',
  general: 'Balanced Scene',
};

export function getSceneLabel(scene: SceneType): string {
  return SCENE_LABELS[scene];
}

/**
 * Deterministic local computer-vision scene analyzer.
 * Reuses analyzeImagePixels() for core luminance, illuminant, and MAD noise stats,
 * adding a single strided spatial & chrominance pass.
 *
 * Explicitly NOT neural AI — runs 100% locally in browser memory with zero uploads.
 */
export function analyzeSceneFeatures(img: PixelBuffer): SceneFeatures {
  const base = analyzeImagePixels(img);
  const { data, width, height } = img;
  const total = width * height;
  const step = Math.max(1, Math.floor(total / 48000));

  let count = 0;
  let topSum = 0;
  let topCount = 0;
  let midSum = 0;
  let midCount = 0;
  let botSum = 0;
  let botCount = 0;
  let centerSum = 0;
  let centerCount = 0;
  let edgeSum = 0;
  let edgeCount = 0;

  let clippedHigh = 0;
  let crushedLow = 0;
  let skinCount = 0;
  let skinWeightSum = 0;
  let skyCount = 0;
  let skyWeightSum = 0;
  let foliageCount = 0;
  let warmCount = 0;
  let nearGrayCount = 0;
  let hazyPixelCount = 0;

  for (let i = 0; i < total; i += step) {
    const o = i * 4;
    if (data[o + 3]! < 32) continue;

    const r = data[o]! / 255;
    const g = data[o + 1]! / 255;
    const b = data[o + 2]! / 255;
    const l = rec709Luma(r, g, b);
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const chroma = maxC - minC;

    const px = i % width;
    const py = Math.floor(i / width);
    const nx = width > 1 ? px / (width - 1) : 0.5;
    const ny = height > 1 ? py / (height - 1) : 0.5;

    if (ny < 0.333) {
      topSum += l;
      topCount++;
    } else if (ny < 0.667) {
      midSum += l;
      midCount++;
    } else {
      botSum += l;
      botCount++;
    }

    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.3) {
      centerSum += l;
      centerCount++;
    } else if (dist > 0.48) {
      edgeSum += l;
      edgeCount++;
    }

    if (l >= 0.985) clippedHigh++;
    if (l <= 0.015) crushedLow++;
    if (chroma < 0.06) nearGrayCount++;
    if (l > 0.52 && l < 0.88 && chroma < 0.16) hazyPixelCount++;

    const [, cb, cr] = rgbToYcbcr(r, g, b);
    const [hDeg, s, lHsl] = rgbToHsl(r, g, b);

    // Center-weighted YCbCr skin-tone chrominance envelope
    const inCenter = dist < 0.42;
    const isSkin =
      l > 0.18 &&
      l < 0.92 &&
      chroma > 0.08 &&
      cb >= -0.22 &&
      cb <= -0.025 &&
      cr >= 0.025 &&
      cr <= 0.22;
    if (inCenter) {
      skinWeightSum++;
      if (isSkin) skinCount++;
    }

    // Upper-frame sky blue / cyan envelope
    if (ny < 0.48) {
      skyWeightSum++;
      if (lHsl > 0.32 && ((hDeg >= 182 && hDeg <= 245 && s > 0.14) || (lHsl > 0.72 && s < 0.2))) {
        skyCount++;
      }
    }

    // Natural foliage green / yellow-green band
    if (hDeg >= 68 && hDeg <= 165 && s > 0.16 && lHsl > 0.1 && lHsl < 0.78) {
      foliageCount++;
    }

    // Warm golden-hour / sunset hue band (red-orange-amber)
    if ((hDeg <= 50 || hDeg >= 335) && s > 0.24 && lHsl > 0.18 && lHsl < 0.88) {
      warmCount++;
    }

    count++;
  }

  count = Math.max(1, count);
  const topThirdLuma = topCount > 0 ? topSum / topCount : base.meanLuma;
  const midThirdLuma = midCount > 0 ? midSum / midCount : base.meanLuma;
  const bottomThirdLuma = botCount > 0 ? botSum / botCount : base.meanLuma;
  const centerLuma = centerCount > 0 ? centerSum / centerCount : base.meanLuma;
  const edgeLuma = edgeCount > 0 ? edgeSum / edgeCount : base.meanLuma;

  const clippedHighlightsRatio = clippedHigh / count;
  const crushedShadowsRatio = crushedLow / count;
  const skinPixelRatio = skinWeightSum > 0 ? skinCount / skinWeightSum : 0;
  const skyPixelRatio = skyWeightSum > 0 ? skyCount / skyWeightSum : 0;
  const foliagePixelRatio = foliageCount / count;
  const warmRatio = warmCount / count;
  const monochromeScore = nearGrayCount / count;

  // Dark-channel inspired haze score: raised black floor + low-saturation bright veil
  const floorLift = clamp((base.p02Luma - 0.05) / 0.28, 0, 1);
  const veil = clamp(hazyPixelCount / count, 0, 1);
  const hazeScore = clamp(floorLift * 0.65 + veil * 0.35, 0, 1);

  // Focus-trimmed heuristic scene scoring
  const scores: Record<SceneType, number> = {
    monochrome:
      !base.isLowLight && monochromeScore > 0.86
        ? clamp((monochromeScore - 0.78) * 4.5, 0, 0.99)
        : 0.05,
    'night-low-light': base.isLowLight
      ? clamp(
          0.62 + (0.28 - base.p50Luma) * 1.4 + (base.estimatedNoiseSigma > 0.02 ? 0.12 : 0),
          0,
          0.98,
        )
      : 0.1,
    'bright-high-key':
      base.p50Luma > 0.68 && base.meanLuma > 0.66
        ? clamp(0.6 + (base.p50Luma - 0.66) * 1.2, 0, 0.96)
        : 0.08,
    'golden-hour':
      warmRatio > 0.28 && base.colourCastRB < -0.06 && monochromeScore < 0.7
        ? clamp(0.54 + warmRatio * 0.75 + Math.abs(base.colourCastRB) * 0.22, 0, 0.96)
        : 0.1,
    portrait:
      skinPixelRatio > 0.14 && skyPixelRatio < 0.25 && monochromeScore < 0.78
        ? clamp(0.54 + skinPixelRatio * 1.05 + (centerLuma >= edgeLuma - 0.05 ? 0.06 : 0), 0, 0.96)
        : 0.12,
    landscape:
      (skyPixelRatio > 0.22 || foliagePixelRatio > 0.22) && monochromeScore < 0.8
        ? clamp(0.5 + skyPixelRatio * 0.55 + foliagePixelRatio * 0.65, 0, 0.96)
        : 0.12,
    general: 0.42,
  };

  let scene: SceneType = 'general';
  let bestScore = scores.general;
  for (const key of Object.keys(scores) as SceneType[]) {
    if (key !== 'general' && scores[key] > bestScore) {
      bestScore = scores[key];
      scene = key;
    }
  }

  const issues: SceneIssue[] = [];
  if (base.isLowLight) issues.push({ id: 'low-light', label: 'Underexposed', tone: 'warning' });
  else if (base.p50Luma > 0.72) issues.push({ id: 'bright', label: 'High exposure', tone: 'info' });

  if (clippedHighlightsRatio > 0.04 || base.p98Luma > 0.96) {
    issues.push({ id: 'highlights', label: 'Tight highlights', tone: 'warning' });
  }
  if (crushedShadowsRatio > 0.08) {
    issues.push({ id: 'shadows', label: 'Crushed shadows', tone: 'warning' });
  }
  if (hazeScore > 0.38) {
    issues.push({ id: 'haze', label: 'Flat contrast / haze', tone: 'info' });
  }
  if (
    scene !== 'monochrome' &&
    scene !== 'golden-hour' &&
    (Math.abs(base.colourCastRB) > 0.14 || Math.abs(base.colourCastGM) > 0.09)
  ) {
    issues.push({ id: 'cast', label: 'Color cast', tone: 'warning' });
  }
  if (base.estimatedNoiseSigma > 0.024) {
    issues.push({ id: 'noise', label: 'Visible noise', tone: 'warning' });
  }
  if (issues.length === 0) {
    issues.push({ id: 'balanced', label: 'Well balanced', tone: 'success' });
  }

  return {
    ...base,
    topThirdLuma,
    midThirdLuma,
    bottomThirdLuma,
    centerLuma,
    edgeLuma,
    clippedHighlightsRatio,
    crushedShadowsRatio,
    skinPixelRatio,
    skyPixelRatio,
    foliagePixelRatio,
    warmRatio,
    hazeScore,
    monochromeScore,
    scene,
    sceneLabel: getSceneLabel(scene),
    matchScore: clamp(bestScore, 0.4, 0.99),
    issues,
  };
}
