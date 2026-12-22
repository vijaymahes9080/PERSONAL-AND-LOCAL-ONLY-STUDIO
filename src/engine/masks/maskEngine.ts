import type { SelectiveMask } from '../core/types';
import { angularDistanceDeg, clamp01, rec709Luma, rgbToHsl } from '../../utils/colorMath';

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (Math.abs(edge1 - edge0) < 1e-6) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Rasterize a single SelectiveMask onto a Float32Array [0..1] of size width * height.
 * For colour/luminance range masks, sourceRgba provides pixel values.
 */
export function buildMaskBuffer(
  mask: SelectiveMask,
  width: number,
  height: number,
  sourceRgba?: Uint8ClampedArray,
): Float32Array {
  const len = width * height;
  const out = new Float32Array(len);
  if (!mask.visible || mask.opacity <= 0) return out;

  if (mask.type === 'linear') {
    const { x0, y0, x1, y1 } = mask.linear;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const d2 = dx * dx + dy * dy;
    const feather = Math.max(0.01, mask.feather);
    for (let y = 0; y < height; y++) {
      const py = (y + 0.5) / height;
      for (let x = 0; x < width; x++) {
        const px = (x + 0.5) / width;
        const t = d2 < 1e-6 ? 0.5 : ((px - x0) * dx + (py - y0) * dy) / d2;
        const m = 1 - smoothstep(0.5 - feather * 0.5, 0.5 + feather * 0.5, t);
        out[y * width + x] = m;
      }
    }
  } else if (mask.type === 'radial') {
    const { cx, cy, rx, ry, rotation } = mask.radial;
    const cos = Math.cos((-rotation * Math.PI) / 180);
    const sin = Math.sin((-rotation * Math.PI) / 180);
    const irx = 1 / Math.max(0.01, rx);
    const iry = 1 / Math.max(0.01, ry);
    const feather = Math.max(0.01, mask.feather);
    for (let y = 0; y < height; y++) {
      const py = (y + 0.5) / height - cy;
      for (let x = 0; x < width; x++) {
        const px = (x + 0.5) / width - cx;
        const rpx = (px * cos - py * sin) * irx;
        const rpy = (px * sin + py * cos) * iry;
        const d = Math.hypot(rpx, rpy);
        out[y * width + x] = 1 - smoothstep(1 - feather, 1, d);
      }
    }
  } else if (mask.type === 'colourRange' && sourceRgba) {
    const { hue, range, softness, satMin } = mask.colourRange;
    const minSat = satMin / 100;
    for (let i = 0; i < len; i++) {
      const r = sourceRgba[i * 4]! / 255;
      const g = sourceRgba[i * 4 + 1]! / 255;
      const b = sourceRgba[i * 4 + 2]! / 255;
      const [h, s] = rgbToHsl(r, g, b);
      const dist = angularDistanceDeg(h, hue);
      const hueMatch = 1 - smoothstep(range, range + Math.max(1, softness), dist);
      const satMatch = smoothstep(Math.max(0, minSat - 0.1), minSat + 0.05, s);
      out[i] = hueMatch * satMatch;
    }
  } else if (mask.type === 'luminanceRange' && sourceRgba) {
    const { min, max, softness } = mask.luminanceRange;
    const soft = Math.max(0.01, softness);
    for (let i = 0; i < len; i++) {
      const l = rec709Luma(
        sourceRgba[i * 4]! / 255,
        sourceRgba[i * 4 + 1]! / 255,
        sourceRgba[i * 4 + 2]! / 255,
      );
      const low = smoothstep(min - soft, min + soft * 0.5, l);
      const high = 1 - smoothstep(max - soft * 0.5, max + soft, l);
      out[i] = low * high;
    }
  } else if (mask.type === 'brush') {
    const longEdge = Math.max(width, height);
    for (const stroke of mask.strokes) {
      const radiusPx = Math.max(1, stroke.size * longEdge);
      const r2 = radiusPx * radiusPx;
      const innerR = radiusPx * clamp01(stroke.hardness);
      const strength = clamp01(stroke.opacity) * clamp01(stroke.flow);
      const pts = stroke.points;
      if (pts.length === 0) continue;

      const stamp = (cx: number, cy: number) => {
        const minX = Math.max(0, Math.floor(cx - radiusPx));
        const maxX = Math.min(width - 1, Math.ceil(cx + radiusPx));
        const minY = Math.max(0, Math.floor(cy - radiusPx));
        const maxY = Math.min(height - 1, Math.ceil(cy + radiusPx));
        for (let y = minY; y <= maxY; y++) {
          const dy = y - cy;
          const dy2 = dy * dy;
          for (let x = minX; x <= maxX; x++) {
            const dx = x - cx;
            const d2 = dx * dx + dy2;
            if (d2 > r2) continue;
            const d = Math.sqrt(d2);
            const falloff =
              d <= innerR ? 1 : 1 - smoothstep(innerR, radiusPx, d);
            const delta = falloff * strength;
            const idx = y * width + x;
            if (stroke.erase) {
              out[idx] = Math.max(0, out[idx]! * (1 - delta));
            } else {
              out[idx] = clamp01(out[idx]! + delta * (1 - out[idx]!));
            }
          }
        }
      };

      const step = Math.max(1, radiusPx * 0.28);
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[i]!;
        const x0 = p0.x * width;
        const y0 = p0.y * height;
        if (i === 0) {
          stamp(x0, y0);
        } else {
          const prev = pts[i - 1]!;
          const px = prev.x * width;
          const py = prev.y * height;
          const dist = Math.hypot(x0 - px, y0 - py);
          const steps = Math.max(1, Math.ceil(dist / step));
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            stamp(px + (x0 - px) * t, py + (y0 - py) * t);
          }
        }
      }
    }
  }

  // Apply invert & opacity
  const op = clamp01(mask.opacity);
  for (let i = 0; i < len; i++) {
    const v = mask.inverted ? 1 - out[i]! : out[i]!;
    out[i] = v * op;
  }
  return out;
}

export function renderMaskOverlayRgba(
  maskBuffer: Float32Array,
  width: number,
  height: number,
  color: [number, number, number] = [239, 68, 108],
): ImageData {
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < maskBuffer.length; i++) {
    const a = clamp01(maskBuffer[i]!);
    rgba[i * 4] = color[0];
    rgba[i * 4 + 1] = color[1];
    rgba[i * 4 + 2] = color[2];
    rgba[i * 4 + 3] = Math.round(a * 140);
  }
  return new ImageData(rgba, width, height);
}

export function hasActiveMaskAdjustments(mask: SelectiveMask): boolean {
  const a = mask.adjustments;
  return (
    Math.abs(a.exposure) > 1e-4 ||
    Math.abs(a.contrast) > 1e-4 ||
    Math.abs(a.highlights) > 1e-4 ||
    Math.abs(a.shadows) > 1e-4 ||
    Math.abs(a.temperature) > 1e-4 ||
    Math.abs(a.tint) > 1e-4 ||
    Math.abs(a.saturation) > 1e-4 ||
    Math.abs(a.clarity) > 1e-4 ||
    Math.abs(a.sharpening) > 1e-4 ||
    Math.abs(a.blur) > 1e-4
  );
}
