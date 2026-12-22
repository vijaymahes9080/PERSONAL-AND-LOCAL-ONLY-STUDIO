# Test Report — Personal and Local Only Studio

All results below were recorded directly from real command executions on Windows (Node `v24.14.0`, Chrome `161`/installed Google Chrome, Vitest `5.1.2`, Playwright `1.66.1`).

## Static Checks

| Gate | Command | Result |
| :--- | :--- | :--- |
| Typecheck (strict TS 5.9) | `npm run typecheck` | **PASS** (`TC=0`) |
| ESLint 10 + React Hooks | `npm run lint` | **PASS** (`LINT=0`, 0 errors, 0 warnings) |
| Production dependency audit | `npm audit --omit=dev` | **PASS** (`0 vulnerabilities`) |
| Python companion syntax | `python -m py_compile companion/main.py` | **PASS** (`PY=0`) |
| Production Pages subpath build | `npm run build:pages` | **PASS** (`BUILD=0`, 3.94s) |

## Unit & Integration Tests (Vitest — 35/35 Passed in 1.10s)

- `tests/unit/mathAndLut.test.ts` — **9/9 PASS** (sRGB↔linear, RGB↔HSL, White Balance gains/eyedropper, raised-cosine HSL weights, Fritsch-Carlson monotone curve LUT, 1D/3D `.cube` LUT parsing/interpolation/malformed rejection).
- `tests/unit/extraFormats.test.ts` — **5/5 PASS** (32-bit BGRA BMP encoder, PNG-in-ICO container, static LZW GIF89a encoder with `0x3B` trailer, P5/P6 Netpbm signatures & decode, extended RAW signatures `PEF`/`SRW`/`DNG`/`CR2`/`CR3`/`NEF`/`ARW`/`RAF`/`ORF`/`RW2`).
- `tests/unit/geometryAndSecurity.test.ts` — **7/7 PASS** (aspect crops, 90° rotation mapping, social/aspect export sizes, Windows filename sanitization & traversal stripping, unique batch names, magic-byte active HTML/SVG/EXE blocking, PNG header bomb rejection).
- `tests/unit/presetValidation.test.ts` — **6/6 PASS** (`180` core presets = 18×10, `326` total unique presets, all 14 collections `01 POR`–`14 COR` populated, zero duplicate IDs/names/adjustment signatures, strict Zod v4 validation, `intensity=0` equals exact baseline for all 326 presets, invalid/script-injected preset JSON rejected).
- `tests/integration/pipelineAndBatch.test.ts` — **8/8 PASS** (baseline identity, `+1 EV` pixel brightening, RGBA alpha preservation, monochrome preset math & `0%` baseline, deterministic seeded grain, radial selective mask isolation, dark/bright auto-enhance edge cases, readable JSZip archive round-trip).

## End-to-End Browser Tests (Playwright + Real Google Chrome — 2/2 Suites Passed in 20.4s)

- `tests/e2e/studio.spec.ts` — **PASS (13.7s)**:
  - Verified upload, real non-blank WebGL2 preview canvas (`baselineMean > 30`), live preset thumbnail `data:image/` generation from actual uploaded image, preset pixel change, `0%` intensity baseline return, exposure `+1.5 EV` brightening, Undo & Redo, Split & Side-by-Side compare modes (including WebGL2 context re-attachment after leaving Side-by-Side!), Crop & Rotate 90°, Save/Export/Import custom preset JSON, Full-Res PNG export verified by PNG magic bytes & rotated `320×480` dimensions, Multi-upload + Select All + Batch ZIP export verified via `JSZip.loadAsync` (2 files), Algorithmic Auto Tone, Clear Session, and **zero external network requests**.
- `tests/e2e/subpath.spec.ts` — **PASS (2.9s)**:
  - Verified zero HTTP `4xx`/`5xx` asset errors under `/PERSONAL-AND-LOCAL-ONLY-STUDIO/` subpath, active Service Worker precache, `Presets (326)` badge, and clean offline reload via `context.setOffline(true)`.

## Real Defects Caught & Fixed During Testing

1. **WebGL2 `sampler3D` / `sampler2D` unit `0` collision**: Fixed by initializing valid 1×1 (`curveTex`, `maskTex`, `srcTex`) and 1×1×1 (`lut3dTex`) default textures and always binding `u_lut3d` to texture unit `2`.
2. **Canvas remount bug on Side-by-Side exit**: Leaving Side-by-Side compare mounted a new `<canvas>` DOM element while `WebGLPhotoRenderer` stayed attached to the detached canvas. Fixed by exposing `renderer.canvas`, checking `rendererRef.current.canvas !== targetCanvas`, and adding `compareMode` to both canvas effects.
