import { applyPresetWithIntensity } from '../../engine/core/blend';
import { processImageCpu, type PixelBuffer } from '../../engine/core/cpuPipeline';
import { createDefaultAdjustments } from '../../engine/core/defaults';
import type { ParsedLut, PresetDefinition } from '../../engine/core/types';

/**
 * Lazy, bounded LRU queue for generating live preset preview thumbnails
 * from the user's ACTUAL uploaded photograph (never stock photos).
 */
class PresetThumbnailQueue {
  private sourceKey = '';
  private sourceSmall: PixelBuffer | null = null;
  private cache = new Map<string, string>(); // key = `${sourceKey}::${presetId}` -> dataURL
  private pending = new Map<string, Array<(url: string) => void>>();
  private queue: Array<{ preset: PresetDefinition; key: string; lut?: ParsedLut | null }> = [];
  private running = false;
  private readonly maxCache = 260;

  public setSource(sourceId: string, previewData: ImageData): void {
    if (this.sourceKey === sourceId && this.sourceSmall) return;
    this.sourceKey = sourceId;
    this.queue = [];
    this.pending.clear();
    // Clear previous photo's cached thumbnails so memory stays bounded
    this.cache.clear();

    const maxEdge = 156;
    const scale = Math.min(1, maxEdge / Math.max(previewData.width, previewData.height, 1));
    const w = Math.max(1, Math.round(previewData.width * scale));
    const h = Math.max(1, Math.round(previewData.height * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const tmp = document.createElement('canvas');
    tmp.width = previewData.width;
    tmp.height = previewData.height;
    const tmpCtx = tmp.getContext('2d');
    if (!tmpCtx) return;
    tmpCtx.putImageData(previewData, 0, 0);
    ctx.drawImage(tmp, 0, 0, w, h);
    const small = ctx.getImageData(0, 0, w, h);
    this.sourceSmall = { data: small.data, width: w, height: h };
  }

  public clear(): void {
    this.sourceKey = '';
    this.sourceSmall = null;
    this.cache.clear();
    this.pending.clear();
    this.queue = [];
    this.running = false;
  }

  public getCached(presetId: string): string | undefined {
    return this.cache.get(`${this.sourceKey}::${presetId}`);
  }

  public request(
    preset: PresetDefinition,
    onReady: (dataUrl: string) => void,
    lut?: ParsedLut | null,
  ): void {
    if (!this.sourceSmall) return;
    const key = `${this.sourceKey}::${preset.id}`;
    const hit = this.cache.get(key);
    if (hit) {
      onReady(hit);
      return;
    }
    const existing = this.pending.get(key);
    if (existing) {
      existing.push(onReady);
      return;
    }
    this.pending.set(key, [onReady]);
    this.queue.push({ preset, key, lut });
    this.scheduleNext();
  }

  private scheduleNext(): void {
    if (this.running || this.queue.length === 0) return;
    this.running = true;

    const runBatch = () => {
      const src = this.sourceSmall;
      const startKey = this.sourceKey;
      if (!src || this.queue.length === 0) {
        this.running = false;
        return;
      }

      // Process up to 3 small (~156px) thumbnails per idle slice to keep UI silky smooth
      const batch = this.queue.splice(0, 3);
      for (const job of batch) {
        if (this.sourceKey !== startKey) break;
        const params = applyPresetWithIntensity(
          createDefaultAdjustments(),
          job.preset.adjustments,
          job.preset.defaultIntensity,
        );
        const out = processImageCpu(src, params, {
          skipTransform: true,
          lut: job.lut,
        });
        const c = document.createElement('canvas');
        c.width = out.width;
        c.height = out.height;
        const ctx = c.getContext('2d');
        if (!ctx) continue;
        const imgData = new Uint8ClampedArray(out.data.byteLength);
        imgData.set(out.data);
        ctx.putImageData(new ImageData(imgData, out.width, out.height), 0, 0);
        const url = c.toDataURL('image/webp', 0.72);

        if (this.cache.size >= this.maxCache) {
          const oldest = this.cache.keys().next().value;
          if (oldest) this.cache.delete(oldest);
        }
        this.cache.set(job.key, url);

        const cbs = this.pending.get(job.key) ?? [];
        this.pending.delete(job.key);
        for (const cb of cbs) cb(url);
      }

      this.running = false;
      if (this.queue.length > 0 && this.sourceKey === startKey) {
        if (typeof requestIdleCallback === 'function') {
          requestIdleCallback(runBatch, { timeout: 60 });
        } else {
          setTimeout(runBatch, 12);
        }
      }
    };

    if (typeof requestIdleCallback === 'function') {
      requestIdleCallback(runBatch, { timeout: 60 });
    } else {
      setTimeout(runBatch, 8);
    }
  }
}

export const presetThumbnailQueue = new PresetThumbnailQueue();
