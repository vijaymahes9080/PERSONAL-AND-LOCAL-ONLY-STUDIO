# LinkedIn Post — Personal and Local Only Studio

![Personal and Local Only Studio — Full Project Showcase](image.png)

---

## Ready-to-Post Copy

I built a **professional photo editing studio that runs 100% inside your browser** — **zero uploads, zero accounts, zero tracking**, and now with an intelligent one-click **Local AI Pro Edit** assistant.

Meet **Personal and Local Only Studio**.

Most online photo editors ask you to upload your personal or client RAW files to someone else's cloud server. I wanted to prove that modern web tech can deliver a fast, private, studio-grade editing experience directly on your own device — even completely offline.

### What's Inside

- **Local AI Pro Edit (`Shift+A`)** — Analyzes your image pixels right in browser memory (strict CSP preserved, zero cloud APIs). It detects lighting zones, clipping, haze, noise (Laplacian-MAD), skin tones, sky/foliage ratios, and classifies the scene (*Portrait, Golden Hour, Landscape, Night · Low-Light, Bright · High-Key, Monochrome*). Then it builds a full non-destructive recipe across **Exposure, White Balance, Monotone Tone Curves, 8-Channel HSL, 4-Wheel Colour Grading, Clarity/Dehaze, Denoise, and Vignette**.
- **4 Adaptive Style Modes + Live Intensity** — Switch cleanly between **Natural Pro**, **Editorial**, **Cinematic**, and **Vivid** without compounding edits, dial intensity from **0–100%** (`0%` = exact unmodified original), and inspect a compact **Tonal Headroom** & **Applied Edits** diagnosis card.
- **15-Stage Non-Destructive Engine** — WebGL2 GLSL ES 3.00 pipeline with an exact Float32 CPU reference fallback so preview and export math stay identical.
- **326 Original Presets (14 Collections)** — Plus custom JSON preset import/export, live thumbnails, and validated `.cube` 1D/3D LUTs.
- **Pro Format Support** — Import JPEG, PNG, WebP, AVIF, HEIC/HEIF (`libheif-js` WASM), TIFF (`utif2`), and camera RAW (DNG, CR2, CR3, NEF, ARW, RAF, ORF, RW2, PEF, SRW via `@wasmedia/wlibraw`). Export with GPS-stripping EXIF policies and batch ZIP downloads.
- **Honest Neural AI Option** — Built-in **AI Pro Edit** is transparently labeled as deterministic local analysis (not neural AI). For neural restoration/denoising, users can opt in to load their own local `.onnx` model via `onnxruntime-web` (WebGPU → single-thread WASM).

### Tech Stack

`React 19` · `TypeScript 5.9` · `Vite 8` · `Tailwind CSS v4` · `Zustand 5` · `WebGL2 / GLSL ES 3.00` · `WebAssembly` · `onnxruntime-web` · `Vitest` · `Playwright` · `PWA / Workbox`

### Explore the Code

GitHub: https://github.com/vijaymahes9080/PERSONAL-AND-LOCAL-ONLY-STUDIO

Built by **Vijay Mahes** (Vijaypradhap2004@gmail.com)

If you care about **privacy-first software**, **WebGL2 / WASM**, or **practical local AI UX**, I'd love your feedback in the comments!

#WebDevelopment #TypeScript #React #WebGL #PrivacyFirst #PhotoEditing #OpenSource #PWA #ComputerVision #FrontendEngineering #LocalFirst
