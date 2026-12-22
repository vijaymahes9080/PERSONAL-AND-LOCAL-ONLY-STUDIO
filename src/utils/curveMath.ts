import type { CurvePoint } from '../engine/core/types';
import { clamp01 } from './colorMath';

export function normalizeCurvePoints(points: CurvePoint[]): CurvePoint[] {
  if (!points || points.length === 0) {
    return [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ];
  }
  const cleaned = points
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({ x: clamp01(p.x), y: clamp01(p.y) }))
    .sort((a, b) => a.x - b.x);

  if (cleaned.length === 0) {
    return [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
    ];
  }

  // Deduplicate nearly identical X coordinates by keeping average Y
  const deduped: CurvePoint[] = [];
  for (const pt of cleaned) {
    const prev = deduped[deduped.length - 1];
    if (prev && Math.abs(pt.x - prev.x) < 1e-4) {
      prev.y = pt.y;
    } else {
      deduped.push({ ...pt });
    }
  }

  if (deduped.length === 1) {
    const only = deduped[0]!;
    return [
      { x: 0, y: only.y },
      { x: 1, y: only.y },
    ];
  }
  return deduped;
}

/**
 * Compute Fritsch-Carlson monotone cubic Hermite tangents to prevent curve overshoot/ringing.
 */
export function buildMonotoneSpline(rawPoints: CurvePoint[]): {
  xs: number[];
  ys: number[];
  ms: number[];
} {
  const pts = normalizeCurvePoints(rawPoints);
  const n = pts.length;
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const ds: number[] = [];
  const ms: number[] = new Array<number>(n).fill(0);

  for (let i = 0; i < n - 1; i++) {
    const dx = xs[i + 1]! - xs[i]!;
    ds.push(dx === 0 ? 0 : (ys[i + 1]! - ys[i]!) / dx);
  }

  ms[0] = ds[0] ?? 0;
  ms[n - 1] = ds[n - 2] ?? 0;
  for (let i = 1; i < n - 1; i++) {
    const d0 = ds[i - 1]!;
    const d1 = ds[i]!;
    if (d0 * d1 <= 0) {
      ms[i] = 0;
    } else {
      ms[i] = (d0 + d1) * 0.5;
    }
  }

  for (let i = 0; i < n - 1; i++) {
    const d = ds[i]!;
    if (Math.abs(d) < 1e-8) {
      ms[i] = 0;
      ms[i + 1] = 0;
    } else {
      const a = ms[i]! / d;
      const b = ms[i + 1]! / d;
      const s = a * a + b * b;
      if (s > 9) {
        const t = 3 / Math.sqrt(s);
        ms[i] = t * a * d;
        ms[i + 1] = t * b * d;
      }
    }
  }

  return { xs, ys, ms };
}

export function evaluateSpline(
  spline: { xs: number[]; ys: number[]; ms: number[] },
  rawX: number,
): number {
  const { xs, ys, ms } = spline;
  const n = xs.length;
  const x = clamp01(rawX);
  if (x <= xs[0]!) return clamp01(ys[0]!);
  if (x >= xs[n - 1]!) return clamp01(ys[n - 1]!);

  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (xs[mid]! <= x) lo = mid;
    else hi = mid;
  }

  const h = xs[hi]! - xs[lo]!;
  if (h <= 1e-8) return clamp01(ys[lo]!);
  const t = (x - xs[lo]!) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  const h00 = 2 * t3 - 3 * t2 + 1;
  const h10 = t3 - 2 * t2 + t;
  const h01 = -2 * t3 + 3 * t2;
  const h11 = t3 - t2;

  return clamp01(h00 * ys[lo]! + h10 * h * ms[lo]! + h01 * ys[hi]! + h11 * h * ms[hi]!);
}

export function evaluateCurve(points: CurvePoint[], x: number): number {
  const spline = buildMonotoneSpline(points);
  return evaluateSpline(spline, x);
}

export function bakeCurveLut(points: CurvePoint[], size = 256): Float32Array {
  const lut = new Float32Array(size);
  const spline = buildMonotoneSpline(points);
  for (let i = 0; i < size; i++) {
    lut[i] = evaluateSpline(spline, i / (size - 1));
  }
  return lut;
}
