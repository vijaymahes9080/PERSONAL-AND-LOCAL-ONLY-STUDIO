import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { processImageCpu, deterministicGrainHash } from '../../src/engine/core/cpuPipeline';
import { applyPresetWithIntensity } from '../../src/engine/core/blend';
import { createDefaultAdjustments, createDefaultMask } from '../../src/engine/core/defaults';
import { computeHistogram } from '../../src/engine/core/histogram';
import { computeAutoColorAndLight, computeAutoEnhanceAndDenoise } from '../../src/features/enhancement/autoEnhance';
import { BUILT_IN_PRESETS } from '../../src/features/presets';

function makeTestGradient(w = 64, h = 48, alpha = 255): { data: Uint8ClampedArray; width: number; height: number } {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = Math.round((x / (w - 1)) * 230 + 12);
      data[i + 1] = Math.round((y / (h - 1)) * 210 + 20);
      data[i + 2] = Math.round((((w - 1 - x) + y) / (w + h - 2)) * 220 + 15);
      data[i + 3] = x < 8 && alpha < 255 ? alpha : 255;
    }
  }
  return { data, width: w, height: h };
}

function meanAbsDiff(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += Math.abs(a[i]! - b[i]!);
  return sum / a.length;
}

describe('15-stage pipeline integration', () => {
  it('baseline adjustments leave image pixels unchanged (identity)', () => {
    const src = makeTestGradient(32, 24);
    const out = processImageCpu(src, createDefaultAdjustments());
    expect(meanAbsDiff(src.data, out.data)).toBeLessThanOrEqual(0.5);
  });

  it('exposure +1 EV brightens image pixels mathematically', () => {
    const src = makeTestGradient(32, 24);
    const adj = createDefaultAdjustments();
    adj.light.exposure = 1;
    const out = processImageCpu(src, adj);
    const h0 = computeHistogram(src.data);
    const h1 = computeHistogram(out.data);
    const mean = (h: Uint32Array) => {
      let s = 0;
      let c = 0;
      for (let i = 0; i < 256; i++) {
        s += i * h[i]!;
        c += h[i]!;
      }
      return s / c;
    };
    expect(mean(h1.luma)).toBeGreaterThan(mean(h0.luma) + 30);
  });

  it('preserves alpha transparency on RGBA PNG buffers', () => {
    const src = makeTestGradient(32, 24, 0);
    const adj = createDefaultAdjustments();
    adj.colour.temperature = 35;
    adj.effects.sepia = 40;
    const out = processImageCpu(src, adj);
    expect(out.data[3]).toBe(0);
    expect(out.data[10 * 4 + 3]).toBe(255);
  });

  it('applies presets cleanly and matches identity at 0% intensity', () => {
    const src = makeTestGradient(32, 24);
    const preset = BUILT_IN_PRESETS.find((p) => p.id === 'bw-classic-silver')!;
    const p0 = applyPresetWithIntensity(createDefaultAdjustments(), preset.adjustments, 0);
    const p100 = applyPresetWithIntensity(createDefaultAdjustments(), preset.adjustments, 100);
    const out0 = processImageCpu(src, p0);
    const out100 = processImageCpu(src, p100);
    expect(meanAbsDiff(src.data, out0.data)).toBeLessThanOrEqual(0.5);
    expect(meanAbsDiff(src.data, out100.data)).toBeGreaterThan(5);
    // Monochrome check: R == G == B for interior pixel
    const mid = (12 * 32 + 16) * 4;
    expect(Math.abs(out100.data[mid]! - out100.data[mid + 1]!)).toBeLessThanOrEqual(1);
    expect(Math.abs(out100.data[mid + 1]! - out100.data[mid + 2]!)).toBeLessThanOrEqual(1);
  });

  it('generates deterministic seeded film grain across repeated renders', () => {
    expect(deterministicGrainHash(12, 34, 1337)).toBe(deterministicGrainHash(12, 34, 1337));
    const src = makeTestGradient(32, 24);
    const adj = createDefaultAdjustments();
    adj.effects.grainAmount = 35;
    const r1 = processImageCpu(src, adj);
    const r2 = processImageCpu(src, adj);
    expect(meanAbsDiff(r1.data, r2.data)).toBe(0);
  });

  it('applies selective radial masks strictly to targeted regions', () => {
    const src = makeTestGradient(40, 40);
    const mask = createDefaultMask('m1', 'radial', 'Center Lift');
    mask.radial = { cx: 0.5, cy: 0.5, rx: 0.25, ry: 0.25, rotation: 0 };
    mask.feather = 0.2;
    mask.adjustments.exposure = 2.0;
    const out = processImageCpu(src, createDefaultAdjustments(), { masks: [mask] });

    const centerIdx = (20 * 40 + 20) * 4;
    const cornerIdx = 0;
    expect(out.data[centerIdx]!).toBeGreaterThan(src.data[centerIdx]! + 30);
    expect(Math.abs(out.data[cornerIdx]! - src.data[cornerIdx]!)).toBeLessThanOrEqual(1);
  });

  it('runs algorithmic auto-enhance on dark & bright edge-case images safely', () => {
    const dark = { data: new Uint8ClampedArray(32 * 32 * 4), width: 32, height: 32 };
    for (let i = 0; i < 32 * 32; i++) {
      dark.data[i * 4] = 20 + (i % 5);
      dark.data[i * 4 + 1] = 22 + (i % 4);
      dark.data[i * 4 + 2] = 30 + (i % 6);
      dark.data[i * 4 + 3] = 255;
    }
    const { next, analysis } = computeAutoEnhanceAndDenoise(dark, createDefaultAdjustments());
    expect(analysis.isLowLight).toBe(true);
    expect(next.light.exposure).toBeGreaterThan(0.3);
    expect(next.detail.luminanceDenoise).toBeGreaterThan(0);

    const bright = { data: new Uint8ClampedArray(32 * 32 * 4).fill(248), width: 32, height: 32 };
    const brightRes = computeAutoColorAndLight(bright, createDefaultAdjustments());
    expect(brightRes.next.light.exposure).toBeLessThan(0);
  });

  it('builds valid readable ZIP archives via JSZip', async () => {
    const zip = new JSZip();
    zip.file('photo_1.png', new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    zip.file('photo_2.jpg', new Uint8Array([0xff, 0xd8, 0xff, 0xe0]));
    const buf = await zip.generateAsync({ type: 'uint8array', compression: 'STORE' });
    expect(buf[0]).toBe(0x50); // 'P'
    expect(buf[1]).toBe(0x4b); // 'K'
    const reopened = await JSZip.loadAsync(buf);
    expect(Object.keys(reopened.files).sort()).toEqual(['photo_1.png', 'photo_2.jpg']);
  });
});
