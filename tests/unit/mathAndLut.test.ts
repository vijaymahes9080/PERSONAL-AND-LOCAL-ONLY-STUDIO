import { describe, expect, it } from 'vitest';
import {
  computeWhiteBalanceGains,
  hslBandWeight,
  hslToRgb,
  linearToSrgb,
  rec709Luma,
  rgbToHsl,
  srgbToLinear,
  wbFromNeutralSample,
} from '../../src/utils/colorMath';
import { bakeCurveLut, evaluateCurve } from '../../src/utils/curveMath';
import { parseCubeLut, sampleLut } from '../../src/utils/lutParser';

describe('colorMath', () => {
  it('round-trips sRGB <-> linear accurately', () => {
    for (const v of [0, 0.02, 0.04, 0.18, 0.5, 0.82, 1]) {
      expect(linearToSrgb(srgbToLinear(v))).toBeCloseTo(v, 5);
    }
  });

  it('round-trips RGB <-> HSL across primaries and greys', () => {
    const samples: Array<[number, number, number]> = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [0.8, 0.4, 0.2],
      [0.2, 0.7, 0.9],
      [0.5, 0.5, 0.5],
    ];
    for (const [r, g, b] of samples) {
      const [h, s, l] = rgbToHsl(r, g, b);
      const [rr, gg, bb] = hslToRgb(h, s, l);
      expect(rr).toBeCloseTo(r, 4);
      expect(gg).toBeCloseTo(g, 4);
      expect(bb).toBeCloseTo(b, 4);
    }
  });

  it('computes neutral white balance gains at 0/0 and shifts warm/cool correctly', () => {
    const neutral = computeWhiteBalanceGains(0, 0);
    expect(neutral[0]).toBeCloseTo(1, 5);
    expect(neutral[1]).toBeCloseTo(1, 5);
    expect(neutral[2]).toBeCloseTo(1, 5);

    const warm = computeWhiteBalanceGains(50, 0);
    expect(warm[0]).toBeGreaterThan(warm[2]);
    expect(rec709Luma(warm[0], warm[1], warm[2])).toBeCloseTo(1, 5);

    const cool = computeWhiteBalanceGains(-50, 0);
    expect(cool[2]).toBeGreaterThan(cool[0]);

    const est = wbFromNeutralSample(0.9, 0.8, 0.6); // warm cast -> should cool (negative temp)
    expect(est.temperature).toBeLessThan(0);
  });

  it('computes smooth raised-cosine HSL channel weights with zero abrupt jumps', () => {
    expect(hslBandWeight(0, 0)).toBeCloseTo(1, 5);
    expect(hslBandWeight(180, 0)).toBe(0);
    expect(hslBandWeight(15, 0)).toBeGreaterThan(0);
    expect(hslBandWeight(15, 0)).toBeLessThan(1);
    expect(hslBandWeight(358, 0)).toBeCloseTo(hslBandWeight(2, 0), 5); // wrap-around continuity
  });
});

describe('curveMath', () => {
  it('evaluates identity curve identically across domain', () => {
    const pts = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ];
    for (let i = 0; i <= 10; i++) {
      expect(evaluateCurve(pts, i / 10)).toBeCloseTo(i / 10, 5);
    }
  });

  it('bakes monotone cubic S-curve without overshoot', () => {
    const sCurve = [
      { x: 0, y: 0 },
      { x: 0.25, y: 0.16 },
      { x: 0.75, y: 0.84 },
      { x: 1, y: 1 },
    ];
    const lut = bakeCurveLut(sCurve, 256);
    expect(lut[0]).toBeCloseTo(0, 4);
    expect(lut[255]).toBeCloseTo(1, 4);
    for (let i = 1; i < lut.length; i++) {
      expect(lut[i]!).toBeGreaterThanOrEqual(lut[i - 1]! - 1e-5);
      expect(lut[i]!).toBeLessThanOrEqual(1);
    }
  });
});

describe('lutParser', () => {
  it('parses and trilinearly interpolates a valid 3D .cube LUT', () => {
    const lines = ['TITLE "Identity 2x2x2"', 'LUT_3D_SIZE 2', 'DOMAIN_MIN 0 0 0', 'DOMAIN_MAX 1 1 1'];
    for (let b = 0; b <= 1; b++) {
      for (let g = 0; g <= 1; g++) {
        for (let r = 0; r <= 1; r++) {
          lines.push(`${r} ${g} ${b}`);
        }
      }
    }
    const res = parseCubeLut(lines.join('\n'), 'test.cube', 'lut-test');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.lut.type).toBe('3D');
    expect(res.lut.size).toBe(2);
    const [r, g, b] = sampleLut(res.lut, 0.3, 0.6, 0.8);
    expect(r).toBeCloseTo(0.3, 4);
    expect(g).toBeCloseTo(0.6, 4);
    expect(b).toBeCloseTo(0.8, 4);
  });

  it('parses a valid 1D .cube LUT', () => {
    const cube = 'LUT_1D_SIZE 2\n0 0 0\n1 0.5 0.25';
    const res = parseCubeLut(cube, 'warm1d.cube');
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    const [r, g, b] = sampleLut(res.lut, 0.5, 0.5, 0.5);
    expect(r).toBeCloseTo(0.5, 4);
    expect(g).toBeCloseTo(0.25, 4);
    expect(b).toBeCloseTo(0.125, 4);
  });

  it('rejects malformed, wrong-count, NaN, and oversized LUT headers', () => {
    expect(parseCubeLut('').ok).toBe(false);
    expect(parseCubeLut('LUT_3D_SIZE 128\n0 0 0').ok).toBe(false);
    expect(parseCubeLut('LUT_3D_SIZE 2\n0 0 0\n1 1 1').ok).toBe(false);
    expect(parseCubeLut('LUT_1D_SIZE 2\n0 NaN 0\n1 1 1').ok).toBe(false);
    expect(parseCubeLut('LUT_1D_SIZE 2\nDOMAIN_MIN 1 1 1\nDOMAIN_MAX 0 0 0\n0 0 0\n1 1 1').ok).toBe(false);
  });
});
