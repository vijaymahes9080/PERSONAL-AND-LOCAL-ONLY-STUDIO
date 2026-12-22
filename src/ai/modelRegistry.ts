export interface NeuralModelSpec {
  id: string;
  name: string;
  task: 'low-light-enhancement' | 'denoising' | 'restoration';
  description: string;
  license: string;
  licenseUrl: string;
  expectedSizeBytes: number;
  sha256: string | null;
  sameOriginUrl: string | null;
  inputContract: {
    layout: 'NCHW';
    channels: 3;
    valueRange: '[0, 1]';
    tileSize: number;
    overlap: number;
  };
  bundled: boolean;
  notes: string;
}

export const AI_MODEL_CACHE_NAME = 'studio-ai-models-v1';

/**
 * Verified local neural model registry.
 *
 * Honesty policy: No unverified third-party CDN URLs or fabricated weights are hardcoded.
 * Users can load ANY verified permissively licensed ONNX image-to-image model
 * matching the documented NCHW [1, 3, H, W] float32 [0..1] contract directly from disk
 * (e.g., MIT-licensed SCI low-light enhancement or DnCNN denoising exported to ONNX).
 */
export const NEURAL_MODEL_REGISTRY: readonly NeuralModelSpec[] = [
  {
    id: 'user-local-onnx',
    name: 'Local ONNX Image-to-Image Model',
    task: 'restoration',
    description:
      'Load a local .onnx model (e.g., MIT-licensed SCI low-light enhancement or DnCNN denoising) accepting NCHW float32 [1, 3, H, W] in [0, 1] and outputting the same shape.',
    license: 'User-provided model license applies',
    licenseUrl: '',
    expectedSizeBytes: 0,
    sha256: null,
    sameOriginUrl: null,
    inputContract: {
      layout: 'NCHW',
      channels: 3,
      valueRange: '[0, 1]',
      tileSize: 256,
      overlap: 32,
    },
    bundled: false,
    notes:
      'No external model downloads occur automatically. Select a verified local .onnx file (<= 80 MB) or configure same-origin model assets in public/models/.',
  },
];

export const MAX_LOCAL_MODEL_BYTES = 80 * 1024 * 1024; // 80 MB safeguard

export async function isModelCached(url: string): Promise<boolean> {
  if (typeof caches === 'undefined') return false;
  try {
    const cache = await caches.open(AI_MODEL_CACHE_NAME);
    const match = await cache.match(url);
    return Boolean(match);
  } catch {
    return false;
  }
}

export async function deleteCachedModel(url?: string): Promise<void> {
  if (typeof caches === 'undefined') return;
  try {
    if (!url) {
      await caches.delete(AI_MODEL_CACHE_NAME);
      return;
    }
    const cache = await caches.open(AI_MODEL_CACHE_NAME);
    await cache.delete(url);
  } catch {
    // ignore storage errors
  }
}
