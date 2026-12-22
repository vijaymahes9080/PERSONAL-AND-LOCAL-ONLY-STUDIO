# Architecture — Personal and Local Only Studio

## Overview

Personal and Local Only Studio is a static single-page React 19 + TypeScript 5.9 + Vite 8 + Tailwind CSS v4 application with zero mandatory backend dependencies.

## Subsystem Layers

1. **Presentation (`src/components/`, `src/app/`)**: Accessible dark charcoal studio UI (`TopToolbar`, `LeftSidebar`, `EditorCanvas`, `RightSidebar`, `Filmstrip`, `ExportDialog`, `SettingsDialog`), responsive mobile/tablet drawers, optional in-memory light theme, WCAG 2.2 AA focus indicators.
2. **Temporary Session State (`src/stores/studioStore.ts`)**: Zustand store holding original `File` handles, preview `ImageData`, non-destructive `AdjustmentParams`, bounded undo/redo stacks (depth 50), masks, batch status, custom presets, and loaded LUTs solely in RAM. `clearSession()` revokes object URLs, aborts pending imports, clears thumbnail caches, and disposes ONNX sessions.
3. **Codecs & Metadata (`src/codecs/`)**:
   - `capabilities.ts` probes WebGL2, half-float FBOs, WebGPU, WASM SIMD, `crossOriginIsolated`, and verified native WebP/AVIF encoding.
   - `decoder.ts` enforces magic-byte validation, header dimension limits (decompression bomb guard), SHA-256 duplicate hashing, EXIF reading (`exifr`), and lazy decoder dispatch (`utif2`, `libheif-js`, `@wasmedia/wlibraw`, Netpbm P5/P6, native `createImageBitmap`).
   - `encoder.ts` & `extraFormats.ts` produce real binary outputs (JPEG, PNG, WebP, verified native AVIF, uncompressed TIFF, 32-bit BGRA BMP, static LZW GIF89a, PNG-in-ICO ≤256 px) plus iterative target-size quality search, watermarks, and JPEG EXIF policies (`piexifjs`).
4. **Deterministic 15-Stage Engine (`src/engine/`)**:
   - `core/cpuPipeline.ts` implements all 15 stages in Float32 TypeScript (used in Vitest, CPU workers, selective-mask/1D-LUT exact blending, and automatic fallback when WebGL2 is unavailable or context is lost).
   - `webgl/renderer.ts` & `webgl/shaders.ts` mirror the exact pipeline in GLSL ES 3.00 with ping-pong half-float/RGBA8 FBOs, 1D curve LUT texture, WebGL2 `sampler3D` for 3D `.cube` LUTs, separable Gaussian blurs, YCbCr bilateral denoise, and coordinate-hash deterministic film grain.
   - `masks/maskEngine.ts` rasterizes Brush/Eraser/Linear/Radial/Colour-Range/Luminance-Range float masks and overlays.
   - `transforms/geometry.ts` handles aspect-ratio crop, rotation, flips, straightening, perspective keystone inverse UV mapping, and export dimension templates.
5. **Preset & Enhancement Features (`src/features/`)**:
   - 180 unique built-in presets across 18 categories (`10` each), validated by strict Zod v4 schemas (`src/schemas/preset.ts`).
   - `thumbnailQueue.ts` renders small (`≤156 px`) live preset previews lazily via `IntersectionObserver` from the user's active uploaded image.
   - `enhancement/autoEnhance.ts` provides deterministic histogram/Shades-of-Gray WB/Laplacian MAD noise estimation algorithms.
   - `batch/exportPipeline.ts` exports single full-resolution images or bounded sequential ZIP archives via `JSZip` (`compression: 'STORE'`).
6. **Local Neural AI (`src/ai/`)**:
   - `onnxRuntime.ts` wraps `onnxruntime-web` with `ort.env.wasm.numThreads = 1` (GitHub Pages compatible — zero COOP/COEP headers required), WebGPU → single-threaded WASM fallback, Hann/cosine overlapping tiled inference, SHA-256 verification, and explicit `session.release()`.
7. **Optional Python Companion (`companion/`)**:
   - Standalone FastAPI app bound strictly to `127.0.0.1:8765`, disabled by default, zero disk persistence.

## Static Subpath Compatibility

- `vite.config.ts` supports `VITE_BASE_PATH` (`./` locally, `/PERSONAL-AND-LOCAL-ONLY-STUDIO/` in GitHub Pages builds).
- Workbox precaches app-shell assets while lazy-caching `*.wasm` and opt-in `/models/*.onnx` binaries.
- Zero `SharedArrayBuffer` or cross-origin isolation requirement.
