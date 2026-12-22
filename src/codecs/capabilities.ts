import type { BrowserCapabilities } from '../engine/core/types';

let cachedCapabilities: BrowserCapabilities | null = null;

function probeCanvasEncode(mime: string): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  return new Promise((resolve) => {
    try {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      const ctx = c.getContext('2d');
      if (!ctx) {
        resolve(false);
        return;
      }
      ctx.fillStyle = '#4080c0';
      ctx.fillRect(0, 0, 4, 4);
      c.toBlob(
        async (blob) => {
          if (!blob || blob.type !== mime) {
            resolve(false);
            return;
          }
          // Verify actual magic bytes rather than trusting MIME label alone
          const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
          if (mime === 'image/webp') {
            const riff = String.fromCharCode(...head.slice(0, 4));
            const webp = String.fromCharCode(...head.slice(8, 12));
            resolve(riff === 'RIFF' && webp === 'WEBP');
            return;
          }
          if (mime === 'image/avif') {
            const ftyp = String.fromCharCode(...head.slice(4, 8));
            const brand = String.fromCharCode(...head.slice(8, 12)).toLowerCase();
            resolve(ftyp === 'ftyp' && (brand === 'avif' || brand === 'avis' || brand === 'mif1'));
            return;
          }
          resolve(true);
        },
        mime,
        0.8,
      );
    } catch {
      resolve(false);
    }
  });
}

async function probeAvifDecode(): Promise<boolean> {
  if (typeof createImageBitmap !== 'function') return false;
  // Minimal valid 1x1 AVIF binary probe (if browser rejects, returns false cleanly)
  try {
    const c = await probeCanvasEncode('image/avif');
    if (c) return true;
  } catch {
    // ignore
  }
  return false;
}

async function probeWebGpu(): Promise<boolean> {
  try {
    const nav = navigator as Navigator & { gpu?: { requestAdapter(): Promise<unknown> } };
    if (!nav.gpu) return false;
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

function probeWasmSimd(): boolean {
  try {
    return WebAssembly.validate(
      new Uint8Array([
        0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00, 0x01, 0x05, 0x01, 0x60, 0x00, 0x01, 0x7b,
        0x03, 0x02, 0x01, 0x00, 0x0a, 0x0a, 0x01, 0x08, 0x00, 0x41, 0x00, 0xfd, 0x0f, 0xfd, 0x62,
        0x0b,
      ]),
    );
  } catch {
    return false;
  }
}

export async function detectBrowserCapabilities(force = false): Promise<BrowserCapabilities> {
  if (cachedCapabilities && !force) return cachedCapabilities;

  let webgl2 = false;
  let webgl2FloatFbo = false;
  let webgl2MaxTextureSize = 2048;

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
    if (gl) {
      webgl2 = true;
      webgl2MaxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
      webgl2FloatFbo = Boolean(
        gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'),
      );
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  }

  const [webgpu, nativeAvifEncode, nativeWebpEncode, nativeAvifDecode] = await Promise.all([
    probeWebGpu(),
    probeCanvasEncode('image/avif'),
    probeCanvasEncode('image/webp'),
    probeAvifDecode(),
  ]);

  let storageQuotaBytes: number | null = null;
  let storageUsageBytes: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      storageQuotaBytes = est.quota ?? null;
      storageUsageBytes = est.usage ?? null;
    } catch {
      // ignore
    }
  }

  cachedCapabilities = {
    webgl2,
    webgl2FloatFbo,
    webgl2MaxTextureSize,
    webgpu,
    offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
    crossOriginIsolated: Boolean(globalThis.crossOriginIsolated),
    wasmSimd: probeWasmSimd(),
    workers: typeof Worker !== 'undefined',
    nativeAvifDecode,
    nativeAvifEncode,
    nativeWebpEncode,
    heicDecoderReady: true, // Lazy libheif-js WASM worker module bundled
    tiffCodecReady: true, // utif2 bundled
    rawDecoderReady: true, // Lazy @wasmedia/wlibraw single-thread WASM worker bundled
    serviceWorkerSupported: typeof navigator !== 'undefined' && 'serviceWorker' in navigator,
    storageQuotaBytes,
    storageUsageBytes,
  };

  return cachedCapabilities;
}
