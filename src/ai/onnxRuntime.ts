import { clamp01 } from '../utils/colorMath';
import { hashBytesSha256 } from '../utils/fileSecurity';
import {
  AI_MODEL_CACHE_NAME,
  MAX_LOCAL_MODEL_BYTES,
  type NeuralModelSpec,
} from './modelRegistry';

interface OrtSessionLike {
  inputNames: readonly string[];
  outputNames: readonly string[];
  run(feeds: Record<string, unknown>): Promise<Record<string, { data: Float32Array; dims: readonly number[] }>>;
  release(): Promise<void>;
}

interface OrtModuleLike {
  env: {
    wasm: {
      numThreads: number;
      simd: boolean;
      proxy?: boolean;
    };
  };
  Tensor: new (type: 'float32', data: Float32Array, dims: readonly number[]) => unknown;
  InferenceSession: {
    create(
      buffer: Uint8Array | ArrayBuffer,
      options: { executionProviders: string[]; graphOptimizationLevel?: string },
    ): Promise<OrtSessionLike>;
  };
}

export interface LoadedAiSession {
  modelName: string;
  sizeBytes: number;
  provider: 'webgpu' | 'wasm';
  inputName: string;
  outputName: string;
  sha256: string;
  dispose(): Promise<void>;
  runTiled(
    source: ImageData,
    options?: {
      tileSize?: number;
      overlap?: number;
      blend?: number; // 0..1 mix with original
      signal?: AbortSignal;
      onProgress?: (pct: number) => void;
    },
  ): Promise<ImageData>;
}

function hannWeight(pos: number, size: number, overlap: number, isStart: boolean, isEnd: boolean): number {
  if (overlap <= 0) return 1;
  let w = 1;
  if (!isStart && pos < overlap) {
    w *= 0.5 * (1 - Math.cos((Math.PI * (pos + 0.5)) / overlap));
  }
  const fromEnd = size - 1 - pos;
  if (!isEnd && fromEnd < overlap) {
    w *= 0.5 * (1 - Math.cos((Math.PI * (fromEnd + 0.5)) / overlap));
  }
  return Math.max(1e-4, w);
}

async function createOrtSessionFromBytes(
  modelBytes: Uint8Array,
  modelName: string,
  preferredTileSize = 256,
  preferredOverlap = 32,
): Promise<LoadedAiSession> {
  const ortMod = (await import('onnxruntime-web')) as unknown as OrtModuleLike;

  // CRITICAL for GitHub Pages static hosting: force single-threaded WASM (no COOP/COEP required!)
  ortMod.env.wasm.numThreads = 1;
  ortMod.env.wasm.proxy = false;

  const sha256 = await hashBytesSha256(modelBytes);
  let session: OrtSessionLike;
  let provider: 'webgpu' | 'wasm' = 'wasm';

  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
  if (hasWebGpu) {
    try {
      session = await ortMod.InferenceSession.create(modelBytes, {
        executionProviders: ['webgpu', 'wasm'],
        graphOptimizationLevel: 'all',
      });
      provider = 'webgpu';
    } catch {
      session = await ortMod.InferenceSession.create(modelBytes, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
      provider = 'wasm';
    }
  } else {
    session = await ortMod.InferenceSession.create(modelBytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all',
    });
    provider = 'wasm';
  }

  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];
  if (!inputName || !outputName) {
    await session.release();
    throw new Error('ONNX model does not expose valid input/output tensors.');
  }

  return {
    modelName,
    sizeBytes: modelBytes.byteLength,
    provider,
    inputName,
    outputName,
    sha256,
    async dispose() {
      await session.release();
    },
    async runTiled(source, options = {}) {
      const tileSize = Math.max(64, Math.min(1024, options.tileSize ?? preferredTileSize));
      const overlap = Math.max(0, Math.min(Math.floor(tileSize / 4), options.overlap ?? preferredOverlap));
      const blend = clamp01(options.blend ?? 1);
      const { width, height, data } = source;
      const step = Math.max(16, tileSize - overlap * 2);

      const accR = new Float32Array(width * height);
      const accG = new Float32Array(width * height);
      const accB = new Float32Array(width * height);
      const accW = new Float32Array(width * height);

      const xs: number[] = [];
      for (let x = 0; x < width; x += step) {
        xs.push(Math.min(Math.max(0, x), Math.max(0, width - tileSize)));
        if (x + tileSize >= width) break;
      }
      const ys: number[] = [];
      for (let y = 0; y < height; y += step) {
        ys.push(Math.min(Math.max(0, y), Math.max(0, height - tileSize)));
        if (y + tileSize >= height) break;
      }

      const totalTiles = xs.length * ys.length;
      let doneTiles = 0;

      for (let yi = 0; yi < ys.length; yi++) {
        for (let xi = 0; xi < xs.length; xi++) {
          if (options.signal?.aborted) {
            throw new DOMException('Neural inference cancelled', 'AbortError');
          }
          const ox = xs[xi]!;
          const oy = ys[yi]!;
          const tw = Math.min(tileSize, width - ox);
          const th = Math.min(tileSize, height - oy);

          const tensorBuf = new Float32Array(3 * th * tw);
          const plane = tw * th;
          for (let y = 0; y < th; y++) {
            for (let x = 0; x < tw; x++) {
              const sIdx = ((oy + y) * width + (ox + x)) * 4;
              const tIdx = y * tw + x;
              tensorBuf[tIdx] = data[sIdx]! / 255;
              tensorBuf[plane + tIdx] = data[sIdx + 1]! / 255;
              tensorBuf[plane * 2 + tIdx] = data[sIdx + 2]! / 255;
            }
          }

          const inputTensor = new ortMod.Tensor('float32', tensorBuf, [1, 3, th, tw]);
          const outputs = await session.run({ [inputName]: inputTensor });
          const outTensor = outputs[outputName];
          if (!outTensor || outTensor.dims.length !== 4 || outTensor.dims[1] !== 3) {
            throw new Error(
              `Incompatible ONNX output shape: expected [1, 3, H, W], received [${outTensor?.dims?.join(', ') ?? 'none'}].`,
            );
          }

          const outH = outTensor.dims[2]!;
          const outW = outTensor.dims[3]!;
          if (outW !== tw || outH !== th) {
            throw new Error(
              `Output tile dimensions (${outW}×${outH}) do not match input tile (${tw}×${th}).`,
            );
          }

          const outData = outTensor.data;
          const isLeft = ox === 0;
          const isRight = ox + tw >= width;
          const isTop = oy === 0;
          const isBottom = oy + th >= height;

          for (let y = 0; y < th; y++) {
            const wy = hannWeight(y, th, overlap, isTop, isBottom);
            for (let x = 0; x < tw; x++) {
              const wx = hannWeight(x, tw, overlap, isLeft, isRight);
              const w = wx * wy;
              const dstIdx = (oy + y) * width + (ox + x);
              const tIdx = y * tw + x;
              accR[dstIdx] = accR[dstIdx]! + clamp01(outData[tIdx]!) * w;
              accG[dstIdx] = accG[dstIdx]! + clamp01(outData[plane + tIdx]!) * w;
              accB[dstIdx] = accB[dstIdx]! + clamp01(outData[plane * 2 + tIdx]!) * w;
              accW[dstIdx] = accW[dstIdx]! + w;
            }
          }

          doneTiles++;
          options.onProgress?.(Math.round((doneTiles / totalTiles) * 100));
        }
      }

      const result = new Uint8ClampedArray(width * height * 4);
      for (let i = 0; i < width * height; i++) {
        const w = Math.max(1e-6, accW[i]!);
        const o4 = i * 4;
        const origR = data[o4]! / 255;
        const origG = data[o4 + 1]! / 255;
        const origB = data[o4 + 2]! / 255;
        const aiR = accR[i]! / w;
        const aiG = accG[i]! / w;
        const aiB = accB[i]! / w;
        result[o4] = Math.round(clamp01(origR + (aiR - origR) * blend) * 255);
        result[o4 + 1] = Math.round(clamp01(origG + (aiG - origG) * blend) * 255);
        result[o4 + 2] = Math.round(clamp01(origB + (aiB - origB) * blend) * 255);
        result[o4 + 3] = data[o4 + 3]!;
      }

      return new ImageData(result, width, height);
    },
  };
}

export async function loadLocalOnnxFile(file: File): Promise<LoadedAiSession> {
  if (!/\.onnx$/i.test(file.name)) {
    throw new Error('Select a valid .onnx model file.');
  }
  if (file.size === 0) {
    throw new Error('Selected ONNX file is empty.');
  }
  if (file.size > MAX_LOCAL_MODEL_BYTES) {
    throw new Error(
      `Model exceeds ${(MAX_LOCAL_MODEL_BYTES / 1048576).toFixed(0)} MB browser memory safety limit.`,
    );
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  return createOrtSessionFromBytes(bytes, file.name, 256, 32);
}

export async function fetchAndCacheSameOriginModel(
  spec: NeuralModelSpec,
  options: {
    cacheForOffline?: boolean;
    signal?: AbortSignal;
    onProgress?: (loadedBytes: number, totalBytes: number) => void;
  } = {},
): Promise<LoadedAiSession> {
  if (!spec.sameOriginUrl) {
    throw new Error('No bundled model asset URL configured for this entry.');
  }
  const res = await fetch(spec.sameOriginUrl, { signal: options.signal });
  if (!res.ok) {
    throw new Error(`Model fetch failed (HTTP ${res.status}).`);
  }
  const total = Number(res.headers.get('content-length') ?? spec.expectedSizeBytes);
  const reader = res.body?.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  if (reader) {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        options.onProgress?.(loaded, total);
      }
    }
  } else {
    const ab = await res.arrayBuffer();
    chunks.push(new Uint8Array(ab));
    loaded = ab.byteLength;
    options.onProgress?.(loaded, total);
  }

  const merged = new Uint8Array(loaded);
  let off = 0;
  for (const ch of chunks) {
    merged.set(ch, off);
    off += ch.byteLength;
  }

  if (spec.sha256) {
    const actualHash = await hashBytesSha256(merged);
    if (actualHash !== spec.sha256) {
      throw new Error('Model checksum verification failed (SHA-256 mismatch).');
    }
  }

  if (options.cacheForOffline && typeof caches !== 'undefined') {
    const cache = await caches.open(AI_MODEL_CACHE_NAME);
    await cache.put(spec.sameOriginUrl, new Response(merged, { status: 200 }));
  }

  return createOrtSessionFromBytes(
    merged,
    spec.name,
    spec.inputContract.tileSize,
    spec.inputContract.overlap,
  );
}
