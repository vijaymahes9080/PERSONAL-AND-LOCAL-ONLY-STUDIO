import type { ExportFormat, ExportSettings, WatermarkConfig } from '../engine/core/types';
import { applyJpegMetadataPolicy } from './exif';
import { encodeBmp32, encodeGif89aStatic, encodeIcoFromPng } from './extraFormats';

export interface EncodeResult {
  blob: Blob;
  format: ExportFormat;
  width: number;
  height: number;
  qualityUsed?: number;
  targetAchieved?: boolean;
  notes: string[];
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load watermark image.'));
    img.src = src;
  });
}

export async function applyWatermark(
  canvas: HTMLCanvasElement,
  wm: WatermarkConfig,
): Promise<void> {
  if (!wm.enabled) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const shortEdge = Math.min(w, h);
  const pad = (wm.margin / 100) * shortEdge;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, wm.opacity / 100));

  const resolvePos = (boxW: number, boxH: number): [number, number] => {
    let x = pad;
    let y = pad;
    if (wm.position.includes('center') && wm.position !== 'top-center' && wm.position !== 'bottom-center') {
      x = (w - boxW) * 0.5;
      y = (h - boxH) * 0.5;
    }
    if (wm.position.endsWith('center') && (wm.position.startsWith('top') || wm.position.startsWith('bottom'))) {
      x = (w - boxW) * 0.5;
    }
    if (wm.position.endsWith('right')) x = w - boxW - pad;
    if (wm.position.startsWith('middle')) y = (h - boxH) * 0.5;
    if (wm.position.startsWith('bottom')) y = h - boxH - pad;
    return [x, y];
  };

  if (wm.type === 'text' && wm.text.trim()) {
    const px = Math.max(10, Math.round((wm.fontSize / 100) * shortEdge));
    ctx.font = `600 ${px}px Inter, system-ui, sans-serif`;
    ctx.textBaseline = 'top';
    const metrics = ctx.measureText(wm.text);
    const boxW = metrics.width;
    const boxH = px * 1.15;
    const [x, y] = resolvePos(boxW, boxH);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = Math.max(2, px * 0.14);
    ctx.shadowOffsetY = Math.max(1, px * 0.05);
    ctx.fillStyle = wm.color || '#ffffff';
    ctx.fillText(wm.text, x, y);
  } else if (wm.type === 'image' && wm.imageDataUrl) {
    try {
      const img = await loadHtmlImage(wm.imageDataUrl);
      const targetW = Math.max(16, (wm.scale / 100) * w);
      const ratio = img.height / Math.max(1, img.width);
      const targetH = targetW * ratio;
      const [x, y] = resolvePos(targetW, targetH);
      ctx.drawImage(img, x, y, targetW, targetH);
    } catch {
      // Watermark image failure shouldn't crash export silently — handled gracefully
    }
  }

  ctx.restore();
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality01?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser failed to encode format "${format}".`));
          return;
        }
        resolve(blob);
      },
      format,
      quality01,
    );
  });
}

function flattenCanvasBackground(
  source: HTMLCanvasElement,
  backgroundColor: string,
): HTMLCanvasElement {
  const flat = document.createElement('canvas');
  flat.width = source.width;
  flat.height = source.height;
  const ctx = flat.getContext('2d');
  if (!ctx) return source;
  ctx.fillStyle = backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, flat.width, flat.height);
  ctx.drawImage(source, 0, 0);
  return flat;
}

export async function encodeImageDataToBlob(
  imageData: ImageData,
  settings: ExportSettings,
  originalFile?: File,
): Promise<EncodeResult> {
  const notes: string[] = [];
  const canvas = document.createElement('canvas');
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for encoding.');
  ctx.putImageData(imageData, 0, 0);

  await applyWatermark(canvas, settings.watermark);

  const outputCanvas =
    settings.format === 'image/jpeg'
      ? flattenCanvasBackground(canvas, settings.backgroundColor)
      : canvas;

  if (settings.format === 'image/tiff') {
    const UTIF = await import('utif2');
    const outCtx = outputCanvas.getContext('2d', { willReadFrequently: true });
    if (!outCtx) throw new Error('Canvas context unavailable for TIFF export.');
    const px = outCtx.getImageData(0, 0, outputCanvas.width, outputCanvas.height);
    const tiffBuf = UTIF.encodeImage(px.data, px.width, px.height);
    notes.push('Encoded as uncompressed RGBA TIFF via UTIF.js.');
    if (settings.metadataMode !== 'strip-all') {
      notes.push('EXIF metadata preservation is available for JPEG exports only.');
    }
    return {
      blob: new Blob([tiffBuf], { type: 'image/tiff' }),
      format: 'image/tiff',
      width: px.width,
      height: px.height,
      notes,
    };
  }

  if (settings.format === 'image/bmp') {
    const outCtx = outputCanvas.getContext('2d', { willReadFrequently: true });
    if (!outCtx) throw new Error('Canvas context unavailable for BMP export.');
    const px = outCtx.getImageData(0, 0, outputCanvas.width, outputCanvas.height);
    const blob = encodeBmp32(px.data, px.width, px.height);
    notes.push('Encoded as uncompressed 32-bit BGRA BMP (alpha preserved).');
    return { blob, format: 'image/bmp', width: px.width, height: px.height, notes };
  }

  if (settings.format === 'image/gif') {
    const outCtx = outputCanvas.getContext('2d', { willReadFrequently: true });
    if (!outCtx) throw new Error('Canvas context unavailable for GIF export.');
    const px = outCtx.getImageData(0, 0, outputCanvas.width, outputCanvas.height);
    const blob = encodeGif89aStatic(px.data, px.width, px.height);
    notes.push('Encoded as static single-frame GIF89a (256-color palette with LZW compression).');
    return { blob, format: 'image/gif', width: px.width, height: px.height, notes };
  }

  if (settings.format === 'image/x-icon') {
    // Windows ICO frame max dimension is 256×256; fit cleanly while preserving aspect
    const scale = Math.min(1, 256 / Math.max(outputCanvas.width, outputCanvas.height, 1));
    const iw = Math.max(1, Math.round(outputCanvas.width * scale));
    const ih = Math.max(1, Math.round(outputCanvas.height * scale));
    const iconCanvas = document.createElement('canvas');
    iconCanvas.width = iw;
    iconCanvas.height = ih;
    const iCtx = iconCanvas.getContext('2d');
    if (!iCtx) throw new Error('Canvas context unavailable for ICO export.');
    iCtx.imageSmoothingEnabled = true;
    iCtx.imageSmoothingQuality = 'high';
    iCtx.drawImage(outputCanvas, 0, 0, iw, ih);
    const pngBlob = await canvasToBlob(iconCanvas, 'image/png');
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
    const blob = encodeIcoFromPng(pngBytes, iw, ih);
    if (scale < 1) {
      notes.push(`Resized proportionally to ${iw}×${ih} px to satisfy the Windows ICO 256 px limit.`);
    }
    return { blob, format: 'image/x-icon', width: iw, height: ih, notes };
  }

  if (settings.format === 'image/png') {
    const blob = await canvasToBlob(outputCanvas, 'image/png');
    if (settings.mode === 'target-size') {
      notes.push(
        'PNG is lossless and ignores lossy quality reduction; use JPEG, WebP, or AVIF or reduce dimensions to hit a smaller target size.',
      );
    }
    if (settings.metadataMode !== 'strip-all') {
      notes.push('Browser PNG encoding does not preserve source EXIF metadata.');
    }
    return {
      blob,
      format: 'image/png',
      width: outputCanvas.width,
      height: outputCanvas.height,
      targetAchieved:
        settings.mode === 'target-size' ? blob.size <= settings.targetSizeKB * 1024 : undefined,
      notes,
    };
  }

  // Lossy formats: JPEG, WebP, AVIF
  let finalBlob: Blob;
  let qualityUsed = Math.max(1, Math.min(100, Math.round(settings.quality)));
  let targetAchieved: boolean | undefined;

  if (settings.mode === 'target-size' && settings.targetSizeKB > 0) {
    const targetBytes = settings.targetSizeKB * 1024;
    let lo = 0.08;
    let hi = 0.98;
    let bestBlob: Blob | null = null;
    let bestQ = lo;

    for (let iter = 0; iter < 8; iter++) {
      const mid = (lo + hi) * 0.5;
      const attempt = await canvasToBlob(outputCanvas, settings.format, mid);
      // Verify browser didn't silently downgrade MIME (e.g. AVIF -> PNG)
      if (attempt.type !== settings.format) {
        throw new Error(
          `Your browser reported unsupported encoding for ${settings.format} (returned ${attempt.type}). Choose JPEG, PNG, WebP, or TIFF.`,
        );
      }
      if (attempt.size <= targetBytes) {
        bestBlob = attempt;
        bestQ = mid;
        lo = mid;
      } else {
        hi = mid;
      }
    }

    if (bestBlob) {
      finalBlob = bestBlob;
      qualityUsed = Math.round(bestQ * 100);
      targetAchieved = true;
    } else {
      const minAttempt = await canvasToBlob(outputCanvas, settings.format, 0.08);
      finalBlob = minAttempt;
      qualityUsed = 8;
      targetAchieved = minAttempt.size <= targetBytes;
      if (!targetAchieved) {
        notes.push(
          `Target ${settings.targetSizeKB} KB could not be met at current resolution (${outputCanvas.width}×${outputCanvas.height}); minimum quality produced ${(minAttempt.size / 1024).toFixed(1)} KB. Reduce dimensions or increase target size.`,
        );
      }
    }
  } else {
    finalBlob = await canvasToBlob(outputCanvas, settings.format, qualityUsed / 100);
    if (finalBlob.type !== settings.format) {
      throw new Error(
        `Your browser does not support native ${settings.format} encoding (returned ${finalBlob.type}). Select JPEG, PNG, WebP, or TIFF.`,
      );
    }
  }

  if (settings.format === 'image/jpeg' && originalFile) {
    const metaRes = await applyJpegMetadataPolicy(originalFile, finalBlob, settings.metadataMode);
    finalBlob = metaRes.blob;
    if (metaRes.note) notes.push(metaRes.note);
  } else if (settings.metadataMode !== 'strip-all') {
    notes.push(`Browser ${settings.format.split('/')[1]?.toUpperCase()} encoding strips EXIF metadata.`);
  }

  return {
    blob: finalBlob,
    format: settings.format,
    width: outputCanvas.width,
    height: outputCanvas.height,
    qualityUsed,
    targetAchieved,
    notes,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
