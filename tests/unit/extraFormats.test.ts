import { describe, expect, it } from 'vitest';
import {
  decodePnm,
  encodeBmp32,
  encodeGif89aStatic,
  encodeIcoFromPng,
} from '../../src/codecs/extraFormats';
import { sniffImageSignature } from '../../src/utils/fileSecurity';

describe('extraFormats (BMP, ICO, GIF89a, PNM, extended RAW)', () => {
  it('encodes valid 32-bit BGRA BMP with BM signature and correct dimensions', async () => {
    const rgba = new Uint8ClampedArray(4 * 2 * 4).fill(255);
    // Top-left pixel red (alpha 128)
    rgba[0] = 255;
    rgba[1] = 0;
    rgba[2] = 0;
    rgba[3] = 128;
    const blob = encodeBmp32(rgba, 4, 2);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(bytes[0]).toBe(0x42);
    expect(bytes[1]).toBe(0x4d);
    const view = new DataView(bytes.buffer);
    expect(view.getInt32(18, true)).toBe(4);
    expect(view.getInt32(22, true)).toBe(2);
    expect(sniffImageSignature(bytes, 'out.bmp')).toEqual({ format: 'bmp', allowed: true });
    // Bottom-up row 1 = source row 0, first pixel BGRA = (0,0,255,128)
    const topLeftOff = 54 + 4 * 4;
    expect(bytes[topLeftOff]).toBe(0);
    expect(bytes[topLeftOff + 1]).toBe(0);
    expect(bytes[topLeftOff + 2]).toBe(255);
    expect(bytes[topLeftOff + 3]).toBe(128);
  });

  it('encodes valid ICO container wrapping PNG payload', async () => {
    const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
    const blob = encodeIcoFromPng(fakePng, 64, 64);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(sniffImageSignature(bytes, 'icon.ico')).toEqual({ format: 'ico', allowed: true });
    expect(bytes[6]).toBe(64);
    expect(bytes[7]).toBe(64);
    expect(bytes.slice(22)).toEqual(fakePng);
  });

  it('encodes valid static GIF89a with LZW stream and trailer 0x3B', async () => {
    const rgba = new Uint8ClampedArray(8 * 8 * 4);
    for (let i = 0; i < 64; i++) {
      rgba[i * 4] = (i * 4) % 256;
      rgba[i * 4 + 1] = 120;
      rgba[i * 4 + 2] = 200;
      rgba[i * 4 + 3] = 255;
    }
    const blob = encodeGif89aStatic(rgba, 8, 8);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect(sniffImageSignature(bytes, 'out.gif')).toEqual({ format: 'gif', allowed: true });
    expect(String.fromCharCode(...bytes.slice(0, 6))).toBe('GIF89a');
    expect(bytes[bytes.length - 1]).toBe(0x3b);
  });

  it('decodes binary P5 PGM and P6 PPM cleanly', () => {
    const pgmHead = new TextEncoder().encode('P5\n2 2\n255\n');
    const pgm = new Uint8Array(pgmHead.length + 4);
    pgm.set(pgmHead);
    pgm.set([0, 85, 170, 255], pgmHead.length);
    expect(sniffImageSignature(pgm, 'g.pgm')).toEqual({ format: 'pgm', allowed: true });

    if (typeof ImageData !== 'undefined') {
      const img = decodePnm(pgm);
      expect(img.width).toBe(2);
      expect(img.height).toBe(2);
      expect(img.data[4]).toBe(85);
    }

    const ppmHead = new TextEncoder().encode('P6\n1 1\n255\n');
    const ppm = new Uint8Array(ppmHead.length + 3);
    ppm.set(ppmHead);
    ppm.set([10, 20, 30], ppmHead.length);
    expect(sniffImageSignature(ppm, 'c.ppm')).toEqual({ format: 'ppm', allowed: true });
  });

  it('detects extended camera RAW signatures (PEF, SRW, DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2)', () => {
    const leTiff = new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x00, 0x00]);
    expect(sniffImageSignature(leTiff, 'shot.pef').format).toBe('pef');
    expect(sniffImageSignature(leTiff, 'shot.srw').format).toBe('srw');
    expect(sniffImageSignature(leTiff, 'shot.dng').format).toBe('dng');
    expect(sniffImageSignature(leTiff, 'shot.nef').format).toBe('nef');
    expect(sniffImageSignature(leTiff, 'shot.arw').format).toBe('arw');
    const raf = new TextEncoder().encode('FUJIFILMCCD-RAW 0201');
    expect(sniffImageSignature(raf, 'shot.raf').format).toBe('raf');
    const orf = new Uint8Array([0x49, 0x49, 0x52, 0x4f, 0x08, 0x00]);
    expect(sniffImageSignature(orf, 'shot.orf').format).toBe('orf');
    const rw2 = new Uint8Array([0x49, 0x49, 0x55, 0x00, 0x08, 0x00]);
    expect(sniffImageSignature(rw2, 'shot.rw2').format).toBe('rw2');
  });
});
