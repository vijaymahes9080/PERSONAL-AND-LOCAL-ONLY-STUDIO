# Personal and Local Only Studio

A privacy-first, offline-capable, browser-native professional photo editing studio deployed as a static Progressive Web App (PWA) on GitHub Pages.

**Zero uploads · Zero accounts · Zero tracking · Session-only memory · 326 original presets (14 collections)**

## Quick Start (Windows)

Double-click [`run.bat`](run.bat) to start the studio locally at `http://127.0.0.1:5173/`.

Optional modes:
```bat
run.bat dev        :: Dev server (default)
run.bat preview    :: Production build + local preview at :4173
run.bat build      :: Static build into dist/
run.bat test       :: Typecheck + ESLint + Vitest suite
run.bat companion  :: Optional localhost Python companion (:8765)
```

## Key Features

- **15-Stage Non-Destructive Engine** — WebGL2 GLSL ES 3.00 pipeline with exact Float32 CPU reference fallback (identical preview & export math; zero CSS-only filters).
- **326 Original Presets (14 Collections `01 POR`–`14 COR` · 18 Categories)** — Includes 180 core category presets (18×10) plus 146 expanded Wedding (including Indian Wedding, Haldi, Mehendi, Sangeet, Bridal, Pre-Wedding, Reception), Portrait/Newborn/Family/Maternity, Fashion/Editorial/Academia/Boho/Scandi, Analog Film-Inspired (zero trademarked brand names), Nature/Outdoor, Lighting, Professional Corrections, Creative Effects, Travel, Lifestyle/Social, Commercial/Real Estate/Corporate, Monochrome, and Cinematic presets. Live thumbnails rendered lazily from your uploaded photo, `0–100%` intensity blending (`0%` = exact unmodified baseline), search, favourites, recent, custom save/duplicate/rename/delete/import/export JSON, and validated `.cube` 1D/3D LUT support.
- **Broad Image Format Support** — Import JPEG, PNG, WebP, AVIF, BMP, GIF (first frame flagged), ICO, HEIC/HEIF (`libheif-js` WASM), TIFF (`utif2`), PPM/PGM, and camera RAW (DNG, CR2, CR3, NEF, NRW, ARW, SRF, SR2, RAF, ORF, RW2, PEF, SRW via `@wasmedia/wlibraw`). Export JPEG, PNG, WebP, verified native AVIF, TIFF (uncompressed RGBA), BMP (32-bit BGRA), static GIF89a (LZW), and ICO (PNG-in-ICO ≤256 px).
- **Pro Grading & Masking** — Exposure, WB (Auto + Eyedropper), Tone Mapping, Fritsch-Carlson Monotone Curves (Master/R/G/B), 8-channel raised-cosine HSL, 4-wheel Colour Grading, YCbCr bilateral denoise, Clarity/Texture/Dehaze/Sharpen, deterministic seeded Film Grain, Vignette, Glow, Bloom, Matte, Sepia, Monochrome, Soft Focus, Duotone, Colour Isolation, Posterize, Lens Corrections, Crop/Rotate/Flip/Straighten/Perspective, and selective masks (Brush/Eraser/Linear/Radial/Colour-Range/Luminance-Range).
- **Clearly Separated Auto Enhancement** — Deterministic Algorithmic Auto Tone / Low-Light & Adaptive Denoise vs. optional Local Neural AI (`onnxruntime-web`, WebGPU → single-threaded WASM fallback with cosine-blended tiling and user-supplied `.onnx` model loader).
- **Batch Editing & Export** — Multi-photo / folder import, multi-select filmstrip, Copy/Paste/Sync adjustments, controlled batch ZIP export (JSZip), Original Resolution / Social Media (8 templates) / Target File Size binary-search modes, text/image watermarks, and JPEG EXIF keep / strip-GPS / strip-all policy.
- **Offline PWA** — Installable manifest, Workbox Service Worker precaching the app shell, lazy caching for WASM decoder chunks and opt-in models.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [User Guide](docs/USER_GUIDE.md)
- [Deployment (GitHub Pages)](docs/DEPLOYMENT.md)
- [Format Compatibility](docs/FORMAT_COMPATIBILITY.md)
- [Privacy Policy & Data Boundary](docs/PRIVACY.md)
- [Test Report](docs/TEST_REPORT.md)
- [Performance Report](docs/PERFORMANCE_REPORT.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Final Verification](docs/FINAL_VERIFICATION.md)
- [Third-Party Notices](THIRD_PARTY_NOTICES.md)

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

## License

MIT (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dynamically loaded LGPL decoder modules).
