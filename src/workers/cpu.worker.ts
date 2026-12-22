import { processImageCpu, type PixelBuffer } from '../engine/core/cpuPipeline';
import { computeHistogram } from '../engine/core/histogram';
import type { AdjustmentParams, ParsedLut, SelectiveMask } from '../engine/core/types';

export type CpuWorkerRequest =
  | {
      id: number;
      type: 'render';
      source: PixelBuffer;
      params: AdjustmentParams;
      masks?: SelectiveMask[];
      lut?: ParsedLut | null;
      outputWidth?: number;
      outputHeight?: number;
      skipTransform?: boolean;
      includeOutputSharpening?: boolean;
    }
  | {
      id: number;
      type: 'histogram';
      rgba: Uint8ClampedArray;
      sampleStep?: number;
    };

export type CpuWorkerResponse =
  | { id: number; ok: true; type: 'render'; result: PixelBuffer }
  | { id: number; ok: true; type: 'histogram'; result: ReturnType<typeof computeHistogram> }
  | { id: number; ok: false; error: string };

self.onmessage = (ev: MessageEvent<CpuWorkerRequest>) => {
  const msg = ev.data;
  try {
    if (msg.type === 'render') {
      const result = processImageCpu(msg.source, msg.params, {
        masks: msg.masks,
        lut: msg.lut,
        outputWidth: msg.outputWidth,
        outputHeight: msg.outputHeight,
        skipTransform: msg.skipTransform,
        includeOutputSharpening: msg.includeOutputSharpening,
      });
      const transfer = [result.data.buffer];
      (self as unknown as DedicatedWorkerGlobalScope).postMessage(
        { id: msg.id, ok: true, type: 'render', result } satisfies CpuWorkerResponse,
        transfer,
      );
      return;
    }
    if (msg.type === 'histogram') {
      const result = computeHistogram(msg.rgba, msg.sampleStep);
      (self as unknown as DedicatedWorkerGlobalScope).postMessage({
        id: msg.id,
        ok: true,
        type: 'histogram',
        result,
      } satisfies CpuWorkerResponse);
      return;
    }
  } catch (err) {
    (self as unknown as DedicatedWorkerGlobalScope).postMessage({
      id: msg.id,
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    } satisfies CpuWorkerResponse);
  }
};
