import type { ParsedLut } from '../engine/core/types';
import { clamp, clamp01 } from './colorMath';

const MAX_LUT_BYTES = 16 * 1024 * 1024; // 16 MB safeguard
const MAX_3D_SIZE = 65;
const MAX_1D_SIZE = 4096;

export interface LutParseResult {
  ok: true;
  lut: ParsedLut;
}

export interface LutParseError {
  ok: false;
  error: string;
}

export function parseCubeLut(
  text: string,
  fallbackName = 'Imported LUT',
  id = `lut-${Date.now()}`,
): LutParseResult | LutParseError {
  if (!text || typeof text !== 'string') {
    return { ok: false, error: 'LUT file is empty.' };
  }
  if (text.length > MAX_LUT_BYTES) {
    return { ok: false, error: 'LUT file exceeds maximum allowed size (16 MB).' };
  }

  let title = fallbackName.replace(/\.cube$/i, '').slice(0, 80);
  let lut1DSize: number | null = null;
  let lut3DSize: number | null = null;
  let domainMin: [number, number, number] = [0, 0, 0];
  let domainMax: [number, number, number] = [1, 1, 1];
  const values: number[] = [];

  const lines = text.split(/\r?\n/);
  for (let lineNo = 0; lineNo < lines.length; lineNo++) {
    const raw = lines[lineNo]!.trim();
    if (!raw || raw.startsWith('#')) continue;

    // Strip inline comments
    const line = raw.split('#')[0]!.trim();
    if (!line) continue;

    const upper = line.toUpperCase();
    if (upper.startsWith('TITLE')) {
      const m = line.match(/^TITLE\s+"?([^"]*)"?$/i);
      if (m && m[1]?.trim()) {
        title = m[1].trim().slice(0, 80);
      }
      continue;
    }

    if (upper.startsWith('LUT_3D_SIZE')) {
      const parts = line.split(/\s+/);
      const n = Number(parts[1]);
      if (!Number.isInteger(n) || n < 2 || n > MAX_3D_SIZE) {
        return {
          ok: false,
          error: `Invalid LUT_3D_SIZE (${parts[1] ?? ''}). Must be an integer between 2 and ${MAX_3D_SIZE}.`,
        };
      }
      if (lut1DSize !== null) {
        return { ok: false, error: 'LUT cannot define both LUT_1D_SIZE and LUT_3D_SIZE.' };
      }
      lut3DSize = n;
      continue;
    }

    if (upper.startsWith('LUT_1D_SIZE')) {
      const parts = line.split(/\s+/);
      const n = Number(parts[1]);
      if (!Number.isInteger(n) || n < 2 || n > MAX_1D_SIZE) {
        return {
          ok: false,
          error: `Invalid LUT_1D_SIZE (${parts[1] ?? ''}). Must be an integer between 2 and ${MAX_1D_SIZE}.`,
        };
      }
      if (lut3DSize !== null) {
        return { ok: false, error: 'LUT cannot define both LUT_1D_SIZE and LUT_3D_SIZE.' };
      }
      lut1DSize = n;
      continue;
    }

    if (upper.startsWith('DOMAIN_MIN')) {
      const parts = line.split(/\s+/).slice(1).map(Number);
      if (parts.length !== 3 || parts.some((v) => !Number.isFinite(v))) {
        return { ok: false, error: `Invalid DOMAIN_MIN at line ${lineNo + 1}.` };
      }
      domainMin = [parts[0]!, parts[1]!, parts[2]!];
      continue;
    }

    if (upper.startsWith('DOMAIN_MAX')) {
      const parts = line.split(/\s+/).slice(1).map(Number);
      if (parts.length !== 3 || parts.some((v) => !Number.isFinite(v))) {
        return { ok: false, error: `Invalid DOMAIN_MAX at line ${lineNo + 1}.` };
      }
      domainMax = [parts[0]!, parts[1]!, parts[2]!];
      continue;
    }

    if (upper.startsWith('LUT_1D_INPUT_RANGE') || upper.startsWith('LUT_3D_INPUT_RANGE')) {
      return { ok: false, error: 'Unsupported legacy input range directive; use DOMAIN_MIN/DOMAIN_MAX.' };
    }

    // Reject unknown directives instead of silently skipping garbage
    const parts = line.split(/\s+/);
    if (parts.length !== 3) {
      return { ok: false, error: `Malformed LUT entry at line ${lineNo + 1}. Expected 3 RGB numbers.` };
    }
    const r = Number(parts[0]);
    const g = Number(parts[1]);
    const b = Number(parts[2]);
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
      return { ok: false, error: `Non-finite numeric value at line ${lineNo + 1}.` };
    }
    if (Math.abs(r) > 100 || Math.abs(g) > 100 || Math.abs(b) > 100) {
      return { ok: false, error: `Out-of-range LUT value at line ${lineNo + 1}.` };
    }
    values.push(r, g, b);
  }

  for (let i = 0; i < 3; i++) {
    if (domainMax[i]! <= domainMin[i]!) {
      return { ok: false, error: 'Invalid LUT domain: DOMAIN_MAX must be greater than DOMAIN_MIN.' };
    }
  }

  if (lut3DSize !== null) {
    const expected = lut3DSize * lut3DSize * lut3DSize * 3;
    if (values.length !== expected) {
      return {
        ok: false,
        error: `LUT_3D_SIZE ${lut3DSize} expects ${expected / 3} RGB triplets, found ${values.length / 3}.`,
      };
    }
    return {
      ok: true,
      lut: {
        id,
        name: title,
        type: '3D',
        size: lut3DSize,
        domainMin,
        domainMax,
        data: new Float32Array(values),
      },
    };
  }

  if (lut1DSize !== null) {
    const expected = lut1DSize * 3;
    if (values.length !== expected) {
      return {
        ok: false,
        error: `LUT_1D_SIZE ${lut1DSize} expects ${lut1DSize} RGB triplets, found ${values.length / 3}.`,
      };
    }
    return {
      ok: true,
      lut: {
        id,
        name: title,
        type: '1D',
        size: lut1DSize,
        domainMin,
        domainMax,
        data: new Float32Array(values),
      },
    };
  }

  return { ok: false, error: 'Missing LUT_3D_SIZE or LUT_1D_SIZE header.' };
}

/**
 * Sample a parsed 1D or 3D .cube LUT using trilinear (3D) or linear (1D) interpolation.
 * Note: .cube 3D layout iterates R fastest, then G, then B.
 */
export function sampleLut(
  lut: ParsedLut,
  rIn: number,
  gIn: number,
  bIn: number,
): [number, number, number] {
  const n = lut.size;
  const d = lut.data;
  const [minR, minG, minB] = lut.domainMin;
  const [maxR, maxG, maxB] = lut.domainMax;
  const nr = clamp01((rIn - minR) / (maxR - minR));
  const ng = clamp01((gIn - minG) / (maxG - minG));
  const nb = clamp01((bIn - minB) / (maxB - minB));

  if (lut.type === '1D') {
    const sample1 = (u: number, ch: number): number => {
      const pos = u * (n - 1);
      const i0 = Math.floor(pos);
      const i1 = Math.min(n - 1, i0 + 1);
      const f = pos - i0;
      const v0 = d[i0 * 3 + ch]!;
      const v1 = d[i1 * 3 + ch]!;
      return clamp01(v0 + (v1 - v0) * f);
    };
    return [sample1(nr, 0), sample1(ng, 1), sample1(nb, 2)];
  }

  const x = clamp(nr * (n - 1), 0, n - 1);
  const y = clamp(ng * (n - 1), 0, n - 1);
  const z = clamp(nb * (n - 1), 0, n - 1);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const x1 = Math.min(n - 1, x0 + 1);
  const y1 = Math.min(n - 1, y0 + 1);
  const z1 = Math.min(n - 1, z0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const fz = z - z0;

  const idx = (ri: number, gi: number, bi: number) => ((bi * n + gi) * n + ri) * 3;
  const i000 = idx(x0, y0, z0);
  const i100 = idx(x1, y0, z0);
  const i010 = idx(x0, y1, z0);
  const i110 = idx(x1, y1, z0);
  const i001 = idx(x0, y0, z1);
  const i101 = idx(x1, y0, z1);
  const i011 = idx(x0, y1, z1);
  const i111 = idx(x1, y1, z1);

  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const c00 = d[i000 + c]! + (d[i100 + c]! - d[i000 + c]!) * fx;
    const c10 = d[i010 + c]! + (d[i110 + c]! - d[i010 + c]!) * fx;
    const c01 = d[i001 + c]! + (d[i101 + c]! - d[i001 + c]!) * fx;
    const c11 = d[i011 + c]! + (d[i111 + c]! - d[i011 + c]!) * fx;
    const c0 = c00 + (c10 - c00) * fy;
    const c1 = c01 + (c11 - c01) * fy;
    out[c] = clamp01(c0 + (c1 - c0) * fz);
  }
  return out;
}
