import { describe, expect, it } from 'vitest';
import { blendAdjustments } from '../../src/engine/core/blend';
import type { PixelBuffer } from '../../src/engine/core/cpuPipeline';
import { createDefaultAdjustments, isEqualToBaseline } from '../../src/engine/core/defaults';
import {
  AI_STYLE_META,
  generateAiProEditPlan,
} from '../../src/features/enhancement/aiProEditor';
import { analyzeSceneFeatures } from '../../src/features/enhancement/sceneAnalyzer';
import { BUILT_IN_PRESETS } from '../../src/features/presets';

function makeBuffer(
  width: number,
  height: number,
  fn: (x: number, y: number) => [number, number, number],
): PixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = fn(x, y);
      const o = (y * width + x) * 4;
      data[o] = Math.max(0, Math.min(255, Math.round(r)));
      data[o + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[o + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[o + 3] = 255;
    }
  }
  return { width, height, data };
}

describe('sceneAnalyzer & aiProEditor', () => {
  it('classifies dark noisy image as night-low-light and raises exposure & denoise', () => {
    const img = makeBuffer(80, 60, (x, y) => {
      const jitter = ((x * 37 + y * 17) % 19) - 9;
      return [28 + jitter, 30 + jitter, 38 + jitter];
    });

    const features = analyzeSceneFeatures(img);
    expect(features.scene).toBe('night-low-light');
    expect(features.isLowLight).toBe(true);

    const base = createDefaultAdjustments();
    const plan = generateAiProEditPlan(img, base, 'natural-pro');
    expect(plan.targetAdjustments.light.exposure).toBeGreaterThan(0.5);
    expect(plan.targetAdjustments.detail.luminanceDenoise).toBeGreaterThanOrEqual(24);
    expect(plan.targetAdjustments.detail.colourDenoise).toBeGreaterThanOrEqual(34);
  });

  it('detects center skin-tone portrait and restrains clarity', () => {
    const img = makeBuffer(90, 90, (x, y) => {
      const dx = (x - 45) / 45;
      const dy = (y - 45) / 45;
      if (Math.hypot(dx, dy) < 0.35) {
        return [218, 168, 136]; // warm skin tone in center
      }
      return [62, 68, 78];
    });

    const features = analyzeSceneFeatures(img);
    expect(features.skinPixelRatio).toBeGreaterThan(0.12);
    expect(features.scene).toBe('portrait');

    const plan = generateAiProEditPlan(img, createDefaultAdjustments(), 'natural-pro');
    expect(plan.targetAdjustments.detail.clarity).toBeLessThanOrEqual(6);
    expect(plan.targetAdjustments.colour.hsl.orange.l).toBeGreaterThan(0);
  });

  it('classifies blue sky over green foliage as landscape and adjusts sky/foliage HSL', () => {
    const img = makeBuffer(80, 80, (_x, y) => {
      if (y < 36) return [105, 165, 232]; // sky
      return [56, 128, 52]; // foliage
    });

    const features = analyzeSceneFeatures(img);
    expect(features.scene).toBe('landscape');
    expect(features.skyPixelRatio).toBeGreaterThan(0.5);
    expect(features.foliagePixelRatio).toBeGreaterThan(0.4);

    const plan = generateAiProEditPlan(img, createDefaultAdjustments(), 'natural-pro');
    expect(plan.targetAdjustments.colour.hsl.blue.s).toBeGreaterThan(0);
    expect(plan.targetAdjustments.colour.hsl.green.s).toBeGreaterThan(0);
  });

  it('classifies grayscale buffer as monochrome without introducing color casts', () => {
    const img = makeBuffer(64, 64, (x, y) => {
      const v = Math.round(((x + y) / 126) * 200) + 20;
      return [v, v, v];
    });

    const features = analyzeSceneFeatures(img);
    expect(features.scene).toBe('monochrome');

    const plan = generateAiProEditPlan(img, createDefaultAdjustments(), 'natural-pro');
    expect(plan.targetAdjustments.colour.temperature).toBe(0);
    expect(plan.targetAdjustments.colour.tint).toBe(0);
    expect(plan.targetAdjustments.effects.monochrome).toBe(100);
  });

  it('produces distinct recipes across all 4 styles while preserving transform', () => {
    const img = makeBuffer(80, 60, (x, y) => [
      80 + (x / 80) * 120,
      90 + (y / 60) * 90,
      110 + ((x + y) / 140) * 90,
    ]);
    const base = createDefaultAdjustments();
    base.transform.rotate90 = 1;

    const plans = AI_STYLE_META.map((m) => generateAiProEditPlan(img, base, m.id));
    for (const plan of plans) {
      expect(plan.targetAdjustments.transform.rotate90).toBe(1);
      expect(plan.recommendedPresetIds.length).toBe(3);
      for (const id of plan.recommendedPresetIds) {
        expect(BUILT_IN_PRESETS.some((p) => p.id === id)).toBe(true);
      }
    }

    const cin = plans.find((p) => p.style === 'cinematic')!;
    const ed = plans.find((p) => p.style === 'editorial')!;
    expect(cin.targetAdjustments.grading.shadows.saturation).toBeGreaterThan(
      ed.targetAdjustments.grading.shadows.saturation,
    );
    expect(ed.targetAdjustments.effects.matte).toBeGreaterThan(0);
  });

  it('guarantees intensity 0% returns exact unmodified baseline', () => {
    const img = makeBuffer(64, 64, () => [45, 52, 65]);
    const base = createDefaultAdjustments();
    const plan = generateAiProEditPlan(img, base, 'cinematic');
    const atZero = blendAdjustments(base, plan.targetAdjustments, 0);
    expect(isEqualToBaseline(atZero)).toBe(true);
  });
});
