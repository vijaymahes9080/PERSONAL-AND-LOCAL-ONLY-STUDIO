# Performance Report — Personal and Local Only Studio

Measurements recorded directly from the Vite 8 production build (`npm run build:pages`) and real Google Chrome WebGL2 Playwright runs on the reference Windows desktop environment (Node `v24.14.0`).

## Production Bundle Footprint (`dist/`)

| Asset | Raw Size | Gzipped | Notes |
| :--- | ---: | ---: | :--- |
| `index.html` | 2.04 kB | 0.83 kB | CSP + subpath-aware shell |
| `manifest.webmanifest` | 0.55 kB | — | Relative `.` scope |
| `assets/index-*.css` | 41.78 kB | 7.64 kB | Tailwind CSS v4 tokens |
| `assets/index-*.js` | 446.12 kB | 127.91 kB | Studio app, engine & 326 presets |
| `assets/vendor-react-*.js` | 210.59 kB | 65.72 kB | React 19 + Zustand |
| `assets/vendor-zip-*.js` | 95.86 kB | 28.46 kB | JSZip |
| `assets/vendor-schema-*.js` | 89.27 kB | 24.97 kB | Zod v4 validation |
| `assets/vendor-icons-*.js` | 22.53 kB | 8.31 kB | Lucide Icons |
| `assets/UTIF-*.js` | 104.98 kB | 38.13 kB | Lazy TIFF codec chunk |
| `assets/libheif-js-*.js` | 3,178.30 kB | 770.41 kB | Lazy HEIC/HEIF chunk (LGPL-3.0) |
| `assets/wlibraw-*.wasm` | 1,246.09 kB | 483.42 kB | Lazy RAW WASM (excluded from SW precache) |
| `assets/ort.bundle.min-*.js` | 406.85 kB | 109.90 kB | Lazy ONNX Runtime Web JS |
| `assets/ort-wasm-simd-threaded.jsep-*.wasm` | 29,520.97 kB | 7,066.50 kB | Lazy AI WASM (excluded from SW precache) |

- **Workbox SW Precache**: 24 entries (`4,650.68 KiB`, excludes all `.wasm` and `/models/**`).
- **Build time**: `3.94s`.

## Observed Runtime Timing

- **WebGL2 Preview Render (`480×320` fixture in Chrome)**: `1 ms – 39 ms` observed directly in the studio HUD (`WEBGL2 · 1ms` / `WEBGL2 · 39ms` under headless software/GPU transition) — comfortably below the 100 ms interactive target on this reference desktop.
- **Vitest Test Suite (35 tests incl. 326-preset validation)**: `1.10s`.
- **Full 20-step Playwright E2E Workflow**: `13.7s`.
- **Subpath + Offline Service Worker Reload Test**: `2.9s`.

## Memory & Resource Strategy

- Preview bitmaps capped at `1600 px` default (`1280 / 1600 / 2048` selectable).
- Preset thumbnails rendered lazily via `IntersectionObserver` at `≤156 px` inside an LRU cache (`260` max entries) invalidated on active photo change.
- Batch ZIP export processes one image at a time, reusing and disposing a single `WebGLPhotoRenderer` instance with event-loop yields between files.
- `clearSession()` revokes thumbnail object URLs, aborts active imports, clears caches, and releases ONNX sessions.
