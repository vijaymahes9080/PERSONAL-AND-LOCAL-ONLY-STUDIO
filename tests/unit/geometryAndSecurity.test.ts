import { describe, expect, it } from 'vitest';
import {
  computeCenteredCrop,
  computeCroppedDimensions,
  computeExportDimensions,
  mapDestToSourceUV,
} from '../../src/engine/transforms/geometry';
import { createDefaultTransform } from '../../src/engine/core/defaults';
import {
  ensureUniqueFilename,
  formatOutputFilename,
  sanitizeFilename,
} from '../../src/utils/filename';
import {
  probeHeaderDimensions,
  sniffImageSignature,
  validateDimensions,
} from '../../src/utils/fileSecurity';

describe('geometry & transforms', () => {
  it('computes centered aspect crops accurately', () => {
    const crop = computeCenteredCrop(1600, 900, 1);
    expect(crop.h).toBeCloseTo(1, 5);
    expect(crop.w).toBeCloseTo(900 / 1600, 4);
    expect(crop.x).toBeCloseTo((1 - crop.w) / 2, 4);
  });

  it('swaps dimensions on 90-degree rotations and maps corners accurately', () => {
    const t = createDefaultTransform();
    t.rotate90 = 1;
    expect(computeCroppedDimensions(1200, 800, t)).toEqual({ width: 800, height: 1200 });
    const [su, sv] = mapDestToSourceUV(0, 0, 1200, 800, t);
    expect(su).toBeCloseTo(0, 4);
    expect(sv).toBeCloseTo(1, 4);
  });

  it('computes social export sizes and aspect-locked custom sizes', () => {
    const t = createDefaultTransform();
    const ig = computeExportDimensions(4000, 3000, t, {
      mode: 'social',
      socialTemplate: 'ig-portrait',
      customWidth: null,
      customHeight: null,
      maintainAspect: true,
    });
    expect(ig).toEqual({ width: 1080, height: 1350, fitMode: 'crop' });

    const wa = computeExportDimensions(4000, 2000, t, {
      mode: 'social',
      socialTemplate: 'whatsapp',
      customWidth: null,
      customHeight: null,
      maintainAspect: true,
    });
    expect(wa).toEqual({ width: 1600, height: 800, fitMode: 'contain-max' });
  });
});

describe('filename safety', () => {
  it('strips traversal, control chars, illegal symbols, and Windows reserved names', () => {
    expect(sanitizeFilename('../../etc/passwd')).not.toContain('..');
    expect(sanitizeFilename('a<b>c:d/e\\f|g?h*i')).not.toMatch(/[<>:"/\\|?*]/);
    expect(sanitizeFilename('CON')).toBe('edited-photo');
    expect(sanitizeFilename('NUL.jpg')).toBe('edited-photo');
  });

  it('formats templates and guarantees unique batch filenames', () => {
    const name = formatOutputFilename('{name}_{preset}_{index}_{w}x{h}', {
      name: 'Sunset.JPG',
      preset: 'Amber Cinema',
      index: 0,
      width: 1920,
      height: 1080,
      format: 'image/webp',
    });
    expect(name).toBe('Sunset_amber-cinema_001_1920x1080.webp');

    const used = new Set<string>();
    expect(ensureUniqueFilename(name, used)).toBe(name);
    expect(ensureUniqueFilename(name, used)).toBe('Sunset_amber-cinema_001_1920x1080_2.webp');
  });
});

describe('fileSecurity', () => {
  it('detects genuine signatures and blocks empty/HTML/SVG/EXE files', () => {
    expect(sniffImageSignature(new Uint8Array([]), 'a.jpg').allowed).toBe(false);
    expect(
      sniffImageSignature(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), 'fake.txt'),
    ).toEqual({ format: 'jpeg', allowed: true });
    expect(
      sniffImageSignature(
        new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        'photo.png',
      ),
    ).toEqual({ format: 'png', allowed: true });
    expect(
      sniffImageSignature(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>'), 'x.png')
        .allowed,
    ).toBe(false);
    expect(
      sniffImageSignature(new TextEncoder().encode('<!DOCTYPE html><script>alert(1)</script>'), 'x.jpg')
        .allowed,
    ).toBe(false);
    expect(sniffImageSignature(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]), 'x.jpg').allowed).toBe(false);
  });

  it('probes PNG header dimensions and rejects decompression bombs', () => {
    const pngHead = new Uint8Array(24);
    pngHead.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const view = new DataView(pngHead.buffer);
    view.setUint32(16, 20000, false);
    view.setUint32(20, 20000, false);
    const dims = probeHeaderDimensions(pngHead, 'png');
    expect(dims).toEqual({ width: 20000, height: 20000 });
    expect(validateDimensions(dims!.width, dims!.height).ok).toBe(false);
    expect(validateDimensions(1920, 1080).ok).toBe(true);
  });
});
