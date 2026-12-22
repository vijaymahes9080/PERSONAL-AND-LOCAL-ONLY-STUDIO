# Privacy & Data Boundary

Personal and Local Only Studio is engineered for personal, local-only photo editing.

## Hard Privacy Guarantees

- **Zero remote photo uploads**: Images are decoded, edited, previewed, and encoded strictly inside your browser.
- **Zero accounts or authentication**: No login, no cookies, no user profiles.
- **Zero analytics or tracking**: No GA, telemetry SDKs, pixels, ads, or remote logging.
- **Zero automatic persistent photograph storage**: Uploaded `File` objects, preview bitmaps, object URLs, edit histories, masks, and session custom presets exist **only in temporary browser RAM** (`Zustand`).
- **Clear Session control**: Clicking the trash icon in the toolbar revokes object URLs, aborts pending imports, empties thumbnail caches, releases active ONNX sessions, and clears all stores.
- **Unsaved edits warning**: Standard `beforeunload` confirmation fires when edited photographs exist in memory.

## Browser Cache Storage Usage

The Service Worker (`sw.js`) caches **only**:
1. Essential application shell assets (`html`, `js`, `css`, `svg`, `png`, icons, manifest).
2. Same-origin `.wasm` decoder binaries loaded on demand (`studio-wasm-decoders-v1`).
3. Optional user-cached AI model binaries under `/models/*.onnx` (`studio-ai-models-v1`) if explicitly requested.

User photographs and blob URLs are **never** written to Cache Storage, `localStorage`, or `IndexedDB`.

## Content Security Policy

`index.html` declares a restrictive CSP meta policy blocking external script/network connections (`connect-src 'self' blob: data: http://127.0.0.1:*;`, allowing `127.0.0.1` solely when the user opts into the optional localhost Python companion).

## GPS & Metadata Removal

By default, JPEG export uses **Strip GPS Only** (`piexifjs`) to remove latitude/longitude tags while keeping non-location camera EXIF and normalizing Orientation to `1`. Users may switch to **Strip All Metadata** at any time.
