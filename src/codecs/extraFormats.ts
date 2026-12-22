import { validateDimensions } from '../utils/fileSecurity';

/**
 * Pure-TS uncompressed 32-bit BGRA BMP encoder (standard BITMAPINFOHEADER).
 * Opens cleanly in Windows, macOS, Linux, browsers, Photoshop, and GIMP.
 */
export function encodeBmp32(rgba: Uint8ClampedArray, width: number, height: number): Blob {
  const rowSize = width * 4;
  const pixelBytes = rowSize * height;
  const headerSize = 14 + 40;
  const buf = new ArrayBuffer(headerSize + pixelBytes);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);

  // BITMAPFILEHEADER (14 bytes)
  out[0] = 0x42; // 'B'
  out[1] = 0x4d; // 'M'
  view.setUint32(2, headerSize + pixelBytes, true);
  view.setUint32(6, 0, true);
  view.setUint32(10, headerSize, true);

  // BITMAPINFOHEADER (40 bytes)
  view.setUint32(14, 40, true);
  view.setInt32(18, width, true);
  view.setInt32(22, height, true); // bottom-up
  view.setUint16(26, 1, true); // planes
  view.setUint16(28, 32, true); // 32 bpp BGRA
  view.setUint32(30, 0, true); // BI_RGB
  view.setUint32(34, pixelBytes, true);
  view.setInt32(38, 2835, true); // ~72 DPI
  view.setInt32(42, 2835, true);
  view.setUint32(46, 0, true);
  view.setUint32(50, 0, true);

  // Write bottom-up BGRA scanlines
  let dstOff = headerSize;
  for (let y = height - 1; y >= 0; y--) {
    let srcOff = y * rowSize;
    for (let x = 0; x < width; x++) {
      out[dstOff++] = rgba[srcOff + 2]!; // B
      out[dstOff++] = rgba[srcOff + 1]!; // G
      out[dstOff++] = rgba[srcOff]!; // R
      out[dstOff++] = rgba[srcOff + 3]!; // A
      srcOff += 4;
    }
  }
  return new Blob([buf], { type: 'image/bmp' });
}

/**
 * Wraps a PNG payload (max 256×256) in a valid Windows ICO container.
 */
export function encodeIcoFromPng(pngBytes: Uint8Array, width: number, height: number): Blob {
  const headerSize = 6 + 16;
  const buf = new ArrayBuffer(headerSize + pngBytes.byteLength);
  const view = new DataView(buf);
  const out = new Uint8Array(buf);

  // ICONDIR (6 bytes)
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // type: 1 = icon
  view.setUint16(4, 1, true); // image count

  // ICONDIRENTRY (16 bytes)
  out[6] = width >= 256 ? 0 : width;
  out[7] = height >= 256 ? 0 : height;
  out[8] = 0; // palette count
  out[9] = 0; // reserved
  view.setUint16(10, 1, true); // color planes
  view.setUint16(12, 32, true); // bits per pixel
  view.setUint32(14, pngBytes.byteLength, true);
  view.setUint32(18, headerSize, true);

  out.set(pngBytes, headerSize);
  return new Blob([buf], { type: 'image/x-icon' });
}

/**
 * Pure-TS single-frame GIF89a encoder with a 256-entry perceptually spaced palette
 * (6×7×6 RGB cube = 252 colors + 4 neutral greys) and genuine variable-width LZW compression.
 */
export function encodeGif89aStatic(rgba: Uint8ClampedArray, width: number, height: number): Blob {
  const total = width * height;
  // Build 256-color Global Color Table: 6 R x 7 G x 6 B = 252 + 4 grey levels
  const palette = new Uint8Array(256 * 3);
  let p = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 7; g++) {
      for (let b = 0; b < 6; b++) {
        palette[p++] = Math.round((r * 255) / 5);
        palette[p++] = Math.round((g * 255) / 6);
        palette[p++] = Math.round((b * 255) / 5);
      }
    }
  }
  const extraGreys = [32, 96, 160, 224];
  for (const g of extraGreys) {
    palette[p++] = g;
    palette[p++] = g;
    palette[p++] = g;
  }

  // Quantize pixels with serpentine-free nearest grid index (fast & deterministic)
  const indices = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    const r = rgba[i * 4]!;
    const g = rgba[i * 4 + 1]!;
    const b = rgba[i * 4 + 2]!;
    const ri = Math.round((r * 5) / 255);
    const gi = Math.round((g * 6) / 255);
    const bi = Math.round((b * 5) / 255);
    indices[i] = ri * 42 + gi * 6 + bi;
  }

  // GIF LZW encoder (minCodeSize = 8 -> clear=256, eoi=257)
  const minCodeSize = 8;
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  const dict = new Map<number, number>();

  const outBytes: number[] = [];
  let bitBuf = 0;
  let bitCount = 0;

  const emitCode = (code: number) => {
    bitBuf |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      outBytes.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  const resetDict = () => {
    dict.clear();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  emitCode(clearCode);
  let prefix = indices[0] ?? 0;

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i]!;
    const key = (prefix << 8) | k;
    const hit = dict.get(key);
    if (hit !== undefined) {
      prefix = hit;
    } else {
      emitCode(prefix);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode === 1 << codeSize && codeSize < 12) {
          codeSize++;
        }
      } else {
        emitCode(clearCode);
        resetDict();
      }
      prefix = k;
    }
  }
  emitCode(prefix);
  emitCode(eoiCode);
  if (bitCount > 0) outBytes.push(bitBuf & 0xff);

  // Pack sub-blocks (max 255 bytes each)
  const chunks: number[] = [
    // Header "GIF89a"
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
    // Logical Screen Descriptor
    width & 0xff, (width >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
    0xf7, // GCT flag=1, color res=7, sort=0, size=7 (256 colors)
    0x00, // bg color index
    0x00, // pixel aspect ratio
  ];
  for (let i = 0; i < palette.length; i++) chunks.push(palette[i]!);

  // Image Descriptor
  chunks.push(
    0x2c,
    0x00, 0x00, 0x00, 0x00,
    width & 0xff, (width >> 8) & 0xff,
    height & 0xff, (height >> 8) & 0xff,
    0x00, // no local color table
    minCodeSize,
  );

  for (let i = 0; i < outBytes.length; i += 255) {
    const slice = outBytes.slice(i, i + 255);
    chunks.push(slice.length, ...slice);
  }
  chunks.push(0x00, 0x3b); // block terminator + GIF trailer

  return new Blob([new Uint8Array(chunks)], { type: 'image/gif' });
}

/**
 * Decodes binary Netpbm formats: P5 (PGM grayscale) and P6 (PPM RGB).
 */
export function decodePnm(bytes: Uint8Array): ImageData {
  const tokens: string[] = [];
  let pos = 0;

  while (tokens.length < 4 && pos < bytes.length) {
    // Skip whitespace & comments
    while (pos < bytes.length) {
      const b = bytes[pos]!;
      if (b === 0x23) {
        while (pos < bytes.length && bytes[pos] !== 0x0a) pos++;
      } else if (b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d) {
        pos++;
      } else {
        break;
      }
    }
    let tok = '';
    while (pos < bytes.length) {
      const b = bytes[pos]!;
      if (b === 0x20 || b === 0x09 || b === 0x0a || b === 0x0d || b === 0x23) break;
      tok += String.fromCharCode(b);
      pos++;
    }
    if (tok) tokens.push(tok);
  }
  // Consume exactly one whitespace separator before binary raster data
  if (pos < bytes.length && (bytes[pos] === 0x0a || bytes[pos] === 0x20 || bytes[pos] === 0x0d || bytes[pos] === 0x09)) {
    pos++;
  }

  const magic = tokens[0];
  const width = Number(tokens[1]);
  const height = Number(tokens[2]);
  const maxVal = Number(tokens[3]);
  if ((magic !== 'P5' && magic !== 'P6') || !Number.isInteger(maxVal) || maxVal <= 0 || maxVal > 65535) {
    throw new Error('Unsupported or malformed PNM (PGM/PPM) header.');
  }
  const check = validateDimensions(width, height);
  if (!check.ok) throw new Error(check.error);

  const rgba = new Uint8ClampedArray(width * height * 4);
  const scale = 255 / maxVal;
  const twoByte = maxVal > 255;

  if (magic === 'P5') {
    for (let i = 0; i < width * height; i++) {
      const v = twoByte
        ? ((bytes[pos + i * 2]! << 8) | bytes[pos + i * 2 + 1]!) * scale
        : bytes[pos + i]! * scale;
      rgba[i * 4] = v;
      rgba[i * 4 + 1] = v;
      rgba[i * 4 + 2] = v;
      rgba[i * 4 + 3] = 255;
    }
  } else {
    const stride = twoByte ? 6 : 3;
    for (let i = 0; i < width * height; i++) {
      const o = pos + i * stride;
      if (o + stride > bytes.length) break;
      rgba[i * 4] = (twoByte ? (bytes[o]! << 8) | bytes[o + 1]! : bytes[o]!) * scale;
      rgba[i * 4 + 1] = (twoByte ? (bytes[o + 2]! << 8) | bytes[o + 3]! : bytes[o + 1]!) * scale;
      rgba[i * 4 + 2] = (twoByte ? (bytes[o + 4]! << 8) | bytes[o + 5]! : bytes[o + 2]!) * scale;
      rgba[i * 4 + 3] = 255;
    }
  }

  return new ImageData(rgba, width, height);
}
