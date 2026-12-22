import type { ExifSummary, ImageFormat } from '../engine/core/types';
import {
  DEFAULT_MAX_FILE_BYTES,
  hashBytesSha256,
  isRawFormat,
  probeHeaderDimensions,
  sniffImageSignature,
  validateDimensions,
} from '../utils/fileSecurity';
import { parseExifMetadata } from './exif';
import { decodePnm } from './extraFormats';

export interface DecodedPhoto {
  name: string;
  file: File;
  fileSize: number;
  fileHash: string;
  format: ImageFormat;
  mimeType: string;
  width: number;
  height: number;
  hasAlpha: boolean;
  isAnimatedFirstFrame: boolean;
  exif: ExifSummary;
  warnings: string[];
  previewData: ImageData;
  thumbnailUrl: string;
}

export interface DecodeOptions {
  previewMaxEdge?: number;
  thumbnailMaxEdge?: number;
  maxFileBytes?: number;
  signal?: AbortSignal;
  onProgress?: (stage: string) => void;
}

function checkAbort(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException('Import cancelled', 'AbortError');
  }
}

function detectAlpha(data: Uint8ClampedArray): boolean {
  // Sample up to ~20,000 pixels evenly to keep detection instantaneous
  const total = data.length / 4;
  const step = Math.max(1, Math.floor(total / 20000));
  for (let i = 0; i < total; i += step) {
    if (data[i * 4 + 3]! < 250) return true;
  }
  return false;
}

function downscaleImageData(
  source: HTMLImageElement | ImageBitmap | ImageData,
  maxEdge: number,
): ImageData {
  const srcW = source.width;
  const srcH = source.height;
  const scale = Math.min(1, maxEdge / Math.max(srcW, srcH, 1));
  const dstW = Math.max(1, Math.round(srcW * scale));
  const dstH = Math.max(1, Math.round(srcH * scale));

  const dstCanvas = document.createElement('canvas');
  dstCanvas.width = dstW;
  dstCanvas.height = dstH;
  const dstCtx = dstCanvas.getContext('2d', { willReadFrequently: true });
  if (!dstCtx) throw new Error('Canvas 2D context unavailable.');
  dstCtx.imageSmoothingEnabled = true;
  dstCtx.imageSmoothingQuality = 'high';

  if (source instanceof ImageData) {
    const tmp = document.createElement('canvas');
    tmp.width = srcW;
    tmp.height = srcH;
    const tmpCtx = tmp.getContext('2d');
    if (!tmpCtx) throw new Error('Canvas 2D context unavailable.');
    tmpCtx.putImageData(source, 0, 0);
    dstCtx.drawImage(tmp, 0, 0, dstW, dstH);
  } else {
    dstCtx.drawImage(source, 0, 0, dstW, dstH);
  }

  return dstCtx.getImageData(0, 0, dstW, dstH);
}

function imageDataToThumbUrl(imageData: ImageData, maxEdge: number): Promise<string> {
  const scaled = downscaleImageData(imageData, maxEdge);
  const c = document.createElement('canvas');
  c.width = scaled.width;
  c.height = scaled.height;
  const ctx = c.getContext('2d');
  if (!ctx) return Promise.resolve('');
  ctx.putImageData(scaled, 0, 0);
  return new Promise((resolve) => {
    c.toBlob(
      (blob) => {
        if (!blob) resolve('');
        else resolve(URL.createObjectURL(blob));
      },
      'image/webp',
      0.8,
    );
  });
}

async function decodeWithUtif(buffer: ArrayBuffer): Promise<ImageData> {
  const UTIF = await import('utif2');
  const ifds = UTIF.decode(buffer);
  const first = ifds[0];
  if (!first) throw new Error('TIFF file contains no readable image frames.');
  UTIF.decodeImage(buffer, first);
  const rgba = UTIF.toRGBA8(first);
  const w = first.width;
  const h = first.height;
  if (!w || !h) throw new Error('TIFF image has invalid dimensions.');
  const check = validateDimensions(w, h);
  if (!check.ok) throw new Error(check.error);
  const clamped = new Uint8ClampedArray(rgba.byteLength);
  clamped.set(rgba);
  return new ImageData(clamped, w, h);
}

async function decodeWithLibheif(buffer: ArrayBuffer): Promise<ImageData> {
  // Dynamically imported separate chunk to respect LGPL-3.0 boundary & keep initial bundle light
  const libheifMod = await import('libheif-js');
  const factory = (libheifMod as unknown as { default?: typeof libheifMod }).default ?? libheifMod;
  const decoder = new factory.HeifDecoder();
  const images = decoder.decode(new Uint8Array(buffer));
  const img = images[0];
  if (!img) throw new Error('HEIC/HEIF file contains no decodable image frame.');
  try {
    const w = img.get_width();
    const h = img.get_height();
    const check = validateDimensions(w, h);
    if (!check.ok) throw new Error(check.error);
    const out = new ImageData(w, h);
    const displayed = await new Promise<ImageData>((resolve, reject) => {
      img.display({ data: out.data, width: w, height: h }, (res) => {
        if (!res) reject(new Error('Failed to render HEIC/HEIF pixel buffer.'));
        else resolve(out);
      });
    });
    return displayed;
  } finally {
    for (const item of images) {
      try {
        item.free();
      } catch {
        // ignore
      }
    }
  }
}

async function decodeWithLibRaw(buffer: ArrayBuffer): Promise<{
  imageData: ImageData;
  exifExtra?: Partial<ExifSummary>;
}> {
  // Dynamically imported single-threaded LibRaw WASM worker (no COOP/COEP required!)
  const { WLibRawWorker } = await import('@wasmedia/wlibraw');
  const worker = new WLibRawWorker();
  try {
    const copyForMeta = buffer.slice(0);
    let meta: Record<string, unknown> = {};
    try {
      meta = (await worker.metadata(copyForMeta)) as Record<string, unknown>;
    } catch {
      // metadata optional if pixel decode succeeds
    }
    const decoded = await worker.imageData(buffer.slice(0));
    const { width, height, data } = decoded;
    const check = validateDimensions(width, height);
    if (!check.ok) throw new Error(check.error);
    const rgba = new Uint8ClampedArray(width * height * 4);
    const channels = decoded.colors ?? (data.length === width * height * 4 ? 4 : 3);
    if (channels === 4) {
      rgba.set(data);
    } else if (channels === 3) {
      for (let i = 0, j = 0; i < width * height; i++, j += 3) {
        rgba[i * 4] = data[j]!;
        rgba[i * 4 + 1] = data[j + 1]!;
        rgba[i * 4 + 2] = data[j + 2]!;
        rgba[i * 4 + 3] = 255;
      }
    } else {
      for (let i = 0; i < width * height; i++) {
        const v = data[i]!;
        rgba[i * 4] = v;
        rgba[i * 4 + 1] = v;
        rgba[i * 4 + 2] = v;
        rgba[i * 4 + 3] = 255;
      }
    }
    return {
      imageData: new ImageData(rgba, width, height),
      exifExtra: {
        make: typeof meta.make === 'string' ? meta.make : undefined,
        model: typeof meta.model === 'string' ? meta.model : undefined,
        iso: typeof meta.iso === 'number' ? meta.iso : undefined,
        exposureTime: typeof meta.shutter === 'number' ? meta.shutter : undefined,
        fNumber: typeof meta.aperture === 'number' ? meta.aperture : undefined,
        focalLength: typeof meta.focalLen === 'number' ? meta.focalLen : undefined,
      },
    };
  } finally {
    worker.terminate();
  }
}

async function decodeNative(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    return await createImageBitmap(file);
  }
}

function isGifAnimated(bytes: Uint8Array): boolean {
  // Scan for more than one Graphic Control Extension (0x21 0xF9 0x04) or Image Descriptor (0x2C)
  let imageBlocks = 0;
  for (let i = 10; i < bytes.length - 1; i++) {
    if (bytes[i] === 0x2c) {
      imageBlocks++;
      if (imageBlocks >= 2) return true;
    }
  }
  return false;
}

/**
 * Decode a File to full-resolution ImageData (used during full-resolution export).
 */
export async function decodeFullResolution(
  file: File,
  format: ImageFormat,
): Promise<ImageData> {
  const buffer = await file.arrayBuffer();
  if (format === 'tiff') return decodeWithUtif(buffer);
  if (format === 'ppm' || format === 'pgm') return decodePnm(new Uint8Array(buffer));
  if (format === 'heic' || format === 'heif') return decodeWithLibheif(buffer);
  if (isRawFormat(format)) {
    const res = await decodeWithLibRaw(buffer);
    return res.imageData;
  }
  const bitmap = await decodeNative(file);
  try {
    const c = document.createElement('canvas');
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    ctx.drawImage(bitmap, 0, 0);
    return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

export async function importPhotoFile(
  file: File,
  options: DecodeOptions = {},
): Promise<DecodedPhoto> {
  const {
    previewMaxEdge = 1600,
    thumbnailMaxEdge = 240,
    maxFileBytes = DEFAULT_MAX_FILE_BYTES,
    signal,
    onProgress,
  } = options;

  checkAbort(signal);
  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty (0 bytes).`);
  }
  if (file.size > maxFileBytes) {
    throw new Error(
      `"${file.name}" (${(file.size / 1048576).toFixed(1)} MB) exceeds the ${(maxFileBytes / 1048576).toFixed(0)} MB safety limit.`,
    );
  }

  onProgress?.('Validating signature');
  const fullBuffer = await file.arrayBuffer();
  checkAbort(signal);
  const bytes = new Uint8Array(fullBuffer);
  const sig = sniffImageSignature(bytes, file.name);
  if (!sig.allowed) {
    throw new Error(`"${file.name}": ${sig.reason ?? 'Unsupported file format.'}`);
  }

  const headerDims = probeHeaderDimensions(bytes, sig.format);
  const warnings: string[] = [];
  if (headerDims) {
    const dimCheck = validateDimensions(headerDims.width, headerDims.height);
    if (!dimCheck.ok) {
      throw new Error(`"${file.name}": ${dimCheck.error}`);
    }
    if (dimCheck.warning) warnings.push(dimCheck.warning);
  }

  onProgress?.('Reading metadata');
  const [fileHash, exif] = await Promise.all([
    hashBytesSha256(bytes),
    parseExifMetadata(file),
  ]);
  checkAbort(signal);

  let width = 0;
  let height = 0;
  let previewData: ImageData;
  let isAnimatedFirstFrame = false;

  onProgress?.(`Decoding ${sig.format.toUpperCase()}`);
  try {
    if (sig.format === 'tiff') {
      const full = await decodeWithUtif(fullBuffer);
      width = full.width;
      height = full.height;
      previewData = downscaleImageData(full, previewMaxEdge);
    } else if (sig.format === 'ppm' || sig.format === 'pgm') {
      const full = decodePnm(bytes);
      width = full.width;
      height = full.height;
      previewData = downscaleImageData(full, previewMaxEdge);
    } else if (sig.format === 'heic' || sig.format === 'heif') {
      const full = await decodeWithLibheif(fullBuffer);
      width = full.width;
      height = full.height;
      previewData = downscaleImageData(full, previewMaxEdge);
    } else if (isRawFormat(sig.format)) {
      const rawRes = await decodeWithLibRaw(fullBuffer);
      width = rawRes.imageData.width;
      height = rawRes.imageData.height;
      if (rawRes.exifExtra) {
        exif.make = exif.make ?? rawRes.exifExtra.make;
        exif.model = exif.model ?? rawRes.exifExtra.model;
        exif.iso = exif.iso ?? rawRes.exifExtra.iso;
        exif.exposureTime = exif.exposureTime ?? rawRes.exifExtra.exposureTime;
        exif.fNumber = exif.fNumber ?? rawRes.exifExtra.fNumber;
        exif.focalLength = exif.focalLength ?? rawRes.exifExtra.focalLength;
      }
      previewData = downscaleImageData(rawRes.imageData, previewMaxEdge);
      warnings.push(
        `RAW (${sig.format.toUpperCase()}) decoded locally via LibRaw WASM. Not all proprietary camera compression modes are guaranteed.`,
      );
    } else {
      if (sig.format === 'gif' && isGifAnimated(bytes)) {
        isAnimatedFirstFrame = true;
        warnings.push('Animated GIF detected: editing and export are limited to the first frame.');
      }
      const bitmap = await decodeNative(file);
      try {
        width = bitmap.width;
        height = bitmap.height;
        const dimCheck = validateDimensions(width, height);
        if (!dimCheck.ok) throw new Error(dimCheck.error);
        if (dimCheck.warning && !warnings.includes(dimCheck.warning)) {
          warnings.push(dimCheck.warning);
        }
        previewData = downscaleImageData(bitmap, previewMaxEdge);
      } finally {
        bitmap.close();
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Could not decode "${file.name}" as ${sig.format.toUpperCase()}: ${msg}`);
  }

  checkAbort(signal);
  const hasAlpha = detectAlpha(previewData.data);
  onProgress?.('Building thumbnail');
  const thumbnailUrl = await imageDataToThumbUrl(previewData, thumbnailMaxEdge);

  const mimeMap: Record<ImageFormat, string> = {
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    avif: 'image/avif',
    bmp: 'image/bmp',
    gif: 'image/gif',
    ico: 'image/x-icon',
    ppm: 'image/x-portable-pixmap',
    pgm: 'image/x-portable-graymap',
    heic: 'image/heic',
    heif: 'image/heif',
    tiff: 'image/tiff',
    dng: 'image/x-adobe-dng',
    cr2: 'image/x-canon-cr2',
    cr3: 'image/x-canon-cr3',
    nef: 'image/x-nikon-nef',
    arw: 'image/x-sony-arw',
    raf: 'image/x-fuji-raf',
    orf: 'image/x-olympus-orf',
    rw2: 'image/x-panasonic-rw2',
    pef: 'image/x-pentax-pef',
    srw: 'image/x-samsung-srw',
    unknown: file.type || 'application/octet-stream',
  };

  return {
    name: file.name,
    file,
    fileSize: file.size,
    fileHash,
    format: sig.format,
    mimeType: mimeMap[sig.format],
    width,
    height,
    hasAlpha,
    isAnimatedFirstFrame,
    exif,
    warnings,
    previewData,
    thumbnailUrl,
  };
}
