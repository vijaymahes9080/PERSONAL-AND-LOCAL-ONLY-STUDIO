<div align="center">

# Personal and Local Only Studio

**A privacy-first, offline-capable, browser-native professional photo editing studio — now with intelligent local AI Pro Edit.**

[![Zero Uploads](https://img.shields.io/badge/Privacy-Zero_Uploads-168757?style=for-the-badge&logo=shield&logoColor=white)](docs/PRIVACY.md)
[![15-Stage WebGL2](https://img.shields.io/badge/Engine-15--Stage_WebGL2-3250d6?style=for-the-badge&logo=webgl&logoColor=white)](docs/ARCHITECTURE.md)
[![326 Presets](https://img.shields.io/badge/Presets-326_Original-5f3dc4?style=for-the-badge)](#key-features)
[![Local AI Pro Edit](https://img.shields.io/badge/AI_Pro_Edit-100%25_Local-2563eb?style=for-the-badge&logo=sparkles&logoColor=white)](#ai-pro-edit--local-smart-analysis)
[![License: MIT](https://img.shields.io/badge/License-MIT-475569?style=for-the-badge)](THIRD_PARTY_NOTICES.md)

<br />

<img src="docs/images/hero-light.png" alt="Personal and Local Only Studio — Light Theme Hero Showcase" width="100%" />

**Zero uploads · Zero accounts · Zero tracking · Session-only memory · 326 original presets (14 collections)**

</div>

---

## AI Pro Edit — Local Smart Analysis

Click **AI Pro** in the top toolbar (or press **`Shift+A`**) to analyze your photograph's actual pixels strictly inside browser memory — **zero cloud calls, zero API keys, strict CSP preserved**.

<div align="center">
  <img src="docs/images/ai-pro-edit-light.png" alt="AI Pro Edit — Local Smart Analysis Split Comparison" width="100%" />
</div>

### How It Works Under the Hood

| Stage | What Happens Locally |
|---|---|
| **1. Pixel & Spatial Analysis** | Evaluates luminance percentiles (`p02`–`p50`–`p98`), clipped highlights, crushed shadows, top/mid/bottom lighting balance, center-vs-edge ratio, haze score, noise sigma (Laplacian-MAD), and Shades-of-Gray illuminant cast. |
| **2. Scene Classification** | Heuristically classifies **Portrait**, **Golden Hour**, **Landscape**, **Night · Low-Light**, **Bright · High-Key**, **Monochrome**, or **Balanced Scene** with a clear `Match XX%` indicator. |
| **3. Multi-Stage Pro Recipe** | Seeds core exposure/WB/denoise from `autoEnhance.ts`, then layers scene-aware **Monotone Tone Curves**, **8-Channel HSL** (skin protection, sky richness, foliage balance), **4-Wheel Colour Grading**, **Clarity/Dehaze**, and subtle **Vignette**. |
| **4. 4 Adaptive Styles + Intensity** | Switch live between **Natural Pro**, **Editorial**, **Cinematic**, and **Vivid** without compounding edits. Drag **AI Intensity (`0–100%`)** for exact control (`0%` = exact unmodified baseline). |
| **5. Preset Matching & Batch** | Surfaces the **top 3 matched presets** from all 326 built-in presets, plus async chunked **AI Edit Selected** tailoring edits per photo across multi-select batches. |

> **Honesty & Privacy Policy:** The built-in AI Pro Edit engine is clearly labeled **Local Smart Analysis (heuristic, not neural AI)**. For neural image-to-image enhancement, the studio also includes an optional user-supplied local **`.onnx`** model loader (`onnxruntime-web`, WebGPU → single-thread WASM).

---

## Studio Feature Overview

<div align="center">
  <img src="docs/images/features-grid-light.png" alt="Personal and Local Only Studio — Feature Bento Grid" width="100%" />
</div>

<a id="key-features"></a>

### Key Features

- **15-Stage Non-Destructive Engine** — WebGL2 GLSL ES 3.00 pipeline with exact Float32 CPU reference fallback (identical preview & export math; zero CSS-only filters).
- **326 Original Presets (14 Collections `01 POR`–`14 COR` · 18 Categories)** — Wedding (Indian Wedding, Haldi, Mehendi, Sangeet, Bridal, Pre-Wedding, Reception), Portrait/Family/Maternity, Editorial/Fashion/Academia/Boho/Scandi, Analog Film-Inspired, Nature/Outdoor, Lighting, Professional Corrections, Creative Effects, Travel, Lifestyle, Commercial/Real Estate, Monochrome, and Cinematic. Live thumbnails, `0–100%` intensity blending, favourites, search, custom JSON import/export, and `.cube` 1D/3D LUT support.
- **Broad Image Format Support** — Import JPEG, PNG, WebP, AVIF, BMP, GIF, ICO, HEIC/HEIF (`libheif-js` WASM), TIFF (`utif2`), PPM/PGM, and camera RAW (DNG, CR2, CR3, NEF, NRW, ARW, SRF, SR2, RAF, ORF, RW2, PEF, SRW via `@wasmedia/wlibraw`). Export JPEG, PNG, WebP, AVIF, TIFF, BMP, static GIF89a, and ICO.
- **Pro Grading & Masking** — Exposure, WB (Auto + Eyedropper), Tone Mapping, Fritsch-Carlson Monotone Curves (Master/R/G/B), 8-channel raised-cosine HSL, 4-wheel Colour Grading, YCbCr bilateral denoise, Clarity/Texture/Dehaze/Sharpen, deterministic Film Grain, Vignette, Glow, Bloom, Matte, Duotone, Colour Isolation, Lens Corrections, Crop/Rotate/Flip/Straighten/Perspective, and selective masks (Brush/Eraser/Linear/Radial/Colour-Range/Luminance-Range).
- **Batch Editing & Export** — Multi-photo / folder import, multi-select filmstrip, Copy/Paste/Sync adjustments, async chunked **AI Edit Selected**, controlled batch ZIP export (JSZip), Original / Social Media (8 templates) / Target File Size binary-search modes, watermarks, and JPEG EXIF keep / strip-GPS / strip-all policy.
- **Offline PWA** — Installable manifest, Workbox Service Worker precaching the app shell, lazy caching for WASM decoder chunks and opt-in local models.

---

## Quick Start (Windows)

Double-click [`run.bat`](run.bat) to start the studio locally at `http://127.0.0.1:5173/`.

```bat
run.bat dev        :: Dev server (default)
run.bat preview    :: Production build + local preview at :4173
run.bat build      :: Static build into dist/
run.bat test       :: Typecheck + ESLint + Vitest suite
run.bat companion  :: Optional localhost Python companion (:8765)
```

## Development Commands

```bash
npm ci
npm run lint
npm run typecheck
npm run test
npm run build
npm run build:pages
node scripts/run-e2e.mjs
```

---

## Documentation

| Doc | Description |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | 15-stage WebGL2/CPU pipeline & memory model |
| [User Guide](docs/USER_GUIDE.md) | Workflows, shortcuts (`Shift+A`, `Ctrl+Z`, `\`), and tips |
| [Privacy Policy & Data Boundary](docs/PRIVACY.md) | Strict zero-upload guarantees & CSP details |
| [Format Compatibility](docs/FORMAT_COMPATIBILITY.md) | Supported import/export codecs & WASM decoders |
| [Deployment (GitHub Pages)](docs/DEPLOYMENT.md) | Static PWA deployment steps |
| [Test Report](docs/TEST_REPORT.md) | Unit, integration, and Playwright E2E coverage |
| [Performance Report](docs/PERFORMANCE_REPORT.md) | Benchmarks & preview scaling notes |
| [Known Limitations](docs/KNOWN_LIMITATIONS.md) | Browser codec caveats & troubleshooting |
| [Third-Party Notices](THIRD_PARTY_NOTICES.md) | Open-source & LGPL decoder notices |

---

## Author & License

Created by **Vijay Mahes** ([`Vijaypradhap2004@gmail.com`](mailto:Vijaypradhap2004@gmail.com)) · Licensed under the **MIT License** (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dynamically loaded LGPL decoder modules).
