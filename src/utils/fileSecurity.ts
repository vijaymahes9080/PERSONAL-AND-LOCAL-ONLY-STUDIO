import type { ImageFormat } from '../engine/core/types';

export const DEFAULT_MAX_FILE_BYTES = 150 * 1024 * 1024; // 150 MB
export const DEFAULT_MAX_PIXELS = 120_000_000; // 120 MP decompression bomb guard
export const WARN_PIXELS = 50_000_000; // 50 MP advisory warning

export interface SignatureResult {
  format: ImageFormat;
  allowed: boolean;
  reason?: string;
}

function readAscii(bytes: Uint8Array, offset: number, len: number): string {
  if (offset + len > bytes.length) return '';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += String.fromCharCode(bytes[offset + i]!);
  }
  return out;
}

function startsWith(bytes: Uint8Array, sig: number[]): boolean {
  if (bytes.length < sig.length) return false;
  for (let i = 0; i < sig.length; i++) {
    if (bytes[i] !== sig[i]) return false;
  }
  return true;
}

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf('.');
  return dot >= 0 ? filename.slice(dot + 1).toLowerCase() : '';
}

/**
 * Inspect file magic bytes to validate genuine image payloads and block active/executable files.
 */
export function sniffImageSignature(bytes: Uint8Array, filename = ''): SignatureResult {
  if (bytes.length === 0) {
    return { format: 'unknown', allowed: false, reason: 'File is empty (0 bytes).' };
  }

  // Explicitly block active web/script/executable payloads regardless of file extension
  if (
    startsWith(bytes, [0x4d, 0x5a]) || // PE/EXE
    startsWith(bytes, [0x7f, 0x45, 0x4c, 0x46]) || // ELF
    startsWith(bytes, [0x25, 0x50, 0x44, 0x46]) // PDF
  ) {
    return {
      format: 'unknown',
      allowed: false,
      reason: 'Executable or document payload rejected for security.',
    };
  }

  const headText = readAscii(bytes, 0, Math.min(256, bytes.length)).trimStart().toLowerCase();
  if (
    headText.startsWith('<!doctype html') ||
    headText.startsWith('<html') ||
    headText.startsWith('<script') ||
    headText.startsWith('<svg') ||
    (headText.startsWith('<?xml') && headText.includes('<svg'))
  ) {
    return {
      format: 'unknown',
      allowed: false,
      reason: 'Active HTML/SVG document rejected; import raster photograph formats only.',
    };
  }

  const ext = getExtension(filename);

  // JPEG: FF D8 FF
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return { format: 'jpeg', allowed: true };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { format: 'png', allowed: true };
  }

  // GIF87a / GIF89a
  if (readAscii(bytes, 0, 6) === 'GIF87a' || readAscii(bytes, 0, 6) === 'GIF89a') {
    return { format: 'gif', allowed: true };
  }

  // WebP: RIFF....WEBP
  if (readAscii(bytes, 0, 4) === 'RIFF' && readAscii(bytes, 8, 4) === 'WEBP') {
    return { format: 'webp', allowed: true };
  }

  // BMP: BM
  if (startsWith(bytes, [0x42, 0x4d]) && bytes.length >= 26) {
    return { format: 'bmp', allowed: true };
  }

  // ICO: 00 00 01 00
  if (startsWith(bytes, [0x00, 0x00, 0x01, 0x00]) && bytes.length >= 22) {
    return { format: 'ico', allowed: true };
  }

  // Netpbm binary raster (PGM P5 / PPM P6)
  if (bytes.length >= 12 && bytes[0] === 0x50 && (bytes[1] === 0x35 || bytes[1] === 0x36)) {
    const nextB = bytes[2]!;
    if (nextB === 0x0a || nextB === 0x0d || nextB === 0x20 || nextB === 0x09) {
      return { format: bytes[1] === 0x35 ? 'pgm' : 'ppm', allowed: true };
    }
  }

  // Fujifilm RAF: FUJIFILMCCD-RAW
  if (readAscii(bytes, 0, 15) === 'FUJIFILMCCD-RAW') {
    return { format: 'raf', allowed: true };
  }

  // ISO BMFF (AVIF / HEIC / HEIF / Canon CR3): bytes 4..8 === 'ftyp'
  if (bytes.length >= 16 && readAscii(bytes, 4, 4) === 'ftyp') {
    const brand = readAscii(bytes, 8, 4).toLowerCase();
    const compatible = readAscii(bytes, 16, Math.min(48, bytes.length - 16)).toLowerCase();
    if (brand === 'avif' || brand === 'avis' || compatible.includes('avif')) {
      return { format: 'avif', allowed: true };
    }
    if (brand === 'crx ' || ext === 'cr3') {
      return { format: 'cr3', allowed: true };
    }
    if (
      brand === 'heic' ||
      brand === 'heix' ||
      brand === 'hevc' ||
      brand === 'hevx' ||
      compatible.includes('heic') ||
      compatible.includes('heix')
    ) {
      return { format: 'heic', allowed: true };
    }
    if (
      brand === 'mif1' ||
      brand === 'msf1' ||
      brand === 'heif' ||
      brand === 'heis' ||
      compatible.includes('heif') ||
      compatible.includes('mif1')
    ) {
      return { format: 'heif', allowed: true };
    }
  }

  // TIFF-based formats (TIFF + DNG, CR2, NEF, ARW, ORF, RW2)
  const isLeTiff = startsWith(bytes, [0x49, 0x49, 0x2a, 0x00]);
  const isBeTiff = startsWith(bytes, [0x4d, 0x4d, 0x00, 0x2a]);
  const isOrf = startsWith(bytes, [0x49, 0x49, 0x52, 0x4f]) || startsWith(bytes, [0x49, 0x49, 0x52, 0x53]);
  const isRw2 = startsWith(bytes, [0x49, 0x49, 0x55, 0x00]);

  if (isOrf) return { format: 'orf', allowed: true };
  if (isRw2) return { format: 'rw2', allowed: true };

  if (isLeTiff || isBeTiff) {
    // Canon CR2 marker at bytes 8..10 === 'CR'
    if (readAscii(bytes, 8, 2) === 'CR' || ext === 'cr2') return { format: 'cr2', allowed: true };
    if (ext === 'dng') return { format: 'dng', allowed: true };
    if (ext === 'nef' || ext === 'nrw') return { format: 'nef', allowed: true };
    if (ext === 'arw' || ext === 'srf' || ext === 'sr2') return { format: 'arw', allowed: true };
    if (ext === 'orf') return { format: 'orf', allowed: true };
    if (ext === 'rw2') return { format: 'rw2', allowed: true };
    if (ext === 'pef') return { format: 'pef', allowed: true };
    if (ext === 'srw') return { format: 'srw', allowed: true };
    return { format: 'tiff', allowed: true };
  }

  return {
    format: 'unknown',
    allowed: false,
    reason: 'Unrecognized or unsupported image file signature.',
  };
}

export function isRawFormat(format: ImageFormat): boolean {
  return (
    format === 'dng' ||
    format === 'cr2' ||
    format === 'cr3' ||
    format === 'nef' ||
    format === 'arw' ||
    format === 'raf' ||
    format === 'orf' ||
    format === 'rw2' ||
    format === 'pef' ||
    format === 'srw'
  );
}

/**
 * Lightweight header dimension probe for bomb protection prior to full decode.
 */
export function probeHeaderDimensions(
  bytes: Uint8Array,
  format: ImageFormat,
): { width: number; height: number } | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    if (format === 'png' && bytes.length >= 24) {
      return { width: view.getUint32(16, false), height: view.getUint32(20, false) };
    }
    if (format === 'gif' && bytes.length >= 10) {
      return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
    }
    if (format === 'bmp' && bytes.length >= 26) {
      return { width: Math.abs(view.getInt32(18, true)), height: Math.abs(view.getInt32(22, true)) };
    }
    if (format === 'jpeg' && bytes.length >= 4) {
      let off = 2;
      while (off + 4 < bytes.length) {
        if (bytes[off] !== 0xff) break;
        const marker = bytes[off + 1]!;
        if (marker === 0xd8 || marker === 0xd9) {
          off += 2;
          continue;
        }
        const segLen = view.getUint16(off + 2, false);
        if (segLen < 2) break;
        if (
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        ) {
          if (off + 9 <= bytes.length) {
            return {
              height: view.getUint16(off + 5, false),
              width: view.getUint16(off + 7, false),
            };
          }
        }
        off += 2 + segLen;
      }
    }
    if (format === 'webp' && bytes.length >= 30) {
      const chunk = readAscii(bytes, 12, 4);
      if (chunk === 'VP8X' && bytes.length >= 30) {
        const w = 1 + (bytes[24]! | (bytes[25]! << 8) | (bytes[26]! << 16));
        const h = 1 + (bytes[27]! | (bytes[28]! << 8) | (bytes[29]! << 16));
        return { width: w, height: h };
      }
      if (chunk === 'VP8 ' && bytes.length >= 30) {
        return {
          width: view.getUint16(26, true) & 0x3fff,
          height: view.getUint16(28, true) & 0x3fff,
        };
      }
      if (chunk === 'VP8L' && bytes.length >= 25) {
        const b0 = bytes[21]!;
        const b1 = bytes[22]!;
        const b2 = bytes[23]!;
        const b3 = bytes[24]!;
        const w = 1 + (((b1 & 0x3f) << 8) | b0);
        const h = 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6));
        return { width: w, height: h };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function validateDimensions(
  width: number,
  height: number,
  maxPixels = DEFAULT_MAX_PIXELS,
): { ok: true; warning?: string } | { ok: false; error: string } {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return { ok: false, error: 'Image has invalid or zero dimensions.' };
  }
  const pixels = width * height;
  if (pixels > maxPixels) {
    const mp = (pixels / 1e6).toFixed(1);
    return {
      ok: false,
      error: `Image resolution (${mp} MP) exceeds safety limit (${(maxPixels / 1e6).toFixed(0)} MP) to protect browser memory.`,
    };
  }
  if (pixels > WARN_PIXELS) {
    return {
      ok: true,
      warning: `Large image (${(pixels / 1e6).toFixed(1)} MP) — full-res export may use tiled processing and extra memory.`,
    };
  }
  return { ok: true };
}

export async function hashBytesSha256(bytes: Uint8Array): Promise<string> {
  if (typeof globalThis.crypto?.subtle?.digest === 'function') {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes as BufferSource);
    const arr = new Uint8Array(digest);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback FNV-1a 64-bit hex for rare environments without WebCrypto
  let h1 = 0xdeadbeef ^ bytes.length;
  let h2 = 0x41c6ce57 ^ bytes.length;
  for (let i = 0; i < bytes.length; i++) {
    const ch = bytes[i]!;
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}
