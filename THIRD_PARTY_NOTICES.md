# Third-Party Notices

Personal and Local Only Studio uses the following open-source libraries:

| Package | License | Role |
| :--- | :--- | :--- |
| `react`, `react-dom` | MIT | UI framework |
| `vite`, `@vitejs/plugin-react` | MIT | Build tooling |
| `tailwindcss`, `@tailwindcss/vite` | MIT | Styling engine |
| `zustand` | MIT | In-memory session state |
| `zod` | MIT | Preset/schema validation |
| `lucide-react` | ISC | UI icons |
| `jszip` | MIT (dual: MIT OR GPL-3.0-or-later) | Client-side ZIP batch export |
| `vite-plugin-pwa` | MIT | Service Worker / PWA manifest |
| `exifr` | MIT | EXIF/IPTC/XMP/GPS metadata parser |
| `piexifjs` | MIT | JPEG EXIF preservation / GPS stripping |
| `utif2` | MIT | TIFF decoder & uncompressed encoder |
| `onnxruntime-web` | MIT | Local WebGPU / 1-thread WASM AI runtime |
| `typescript` | Apache-2.0 | Static typechecker |
| `libheif-js` | **LGPL-3.0** | Dynamically loaded separate worker chunk for HEIC/HEIF decoding |
| `@wasmedia/wlibraw` | **LGPL-2.1-only** | Dynamically loaded separate single-thread WASM worker for supported RAW decoding |
| `vitest`, `eslint`, `prettier` | MIT | Dev testing & linting |
| `@playwright/test` | Apache-2.0 | Browser E2E testing |

Users may replace the dynamically loaded `libheif-js` and `@wasmedia/wlibraw` chunks under their respective LGPL licenses. Upstream sources:
- https://github.com/strukturag/libheif
- https://github.com/LibRaw/LibRaw
