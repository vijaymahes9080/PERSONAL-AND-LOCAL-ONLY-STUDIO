# Format Compatibility

Every visible format in **Personal and Local Only Studio** corresponds to a real implemented decoder or encoder. No format conversion is faked by renaming file extensions.

## Input Formats (Import)

| Format | Extensions | Engine / Decoder | Notes & Limitations |
| :--- | :--- | :--- | :--- |
| JPEG | `.jpg`, `.jpeg` | Native `createImageBitmap` + `exifr` | Orientation normalized automatically |
| PNG | `.png` | Native `createImageBitmap` | Full RGBA transparency preserved |
| WebP | `.webp` | Native `createImageBitmap` | Transparency supported |
| AVIF | `.avif` | Native `createImageBitmap` | Depends on browser AVIF codec support (supported in modern Chrome/Edge/Firefox/Safari) |
| BMP | `.bmp` | Native `createImageBitmap` | Uncompressed / standard BMP variants |
| GIF | `.gif` | Native `createImageBitmap` | **First frame only** for animated GIFs (explicit badge shown) |
| ICO | `.ico` | Native `createImageBitmap` | Browser-supported icon containers |
| HEIC / HEIF | `.heic`, `.heif` | `libheif-js` WASM (lazy chunk, LGPL-3.0) | Runs in browser without cloud upload |
| TIFF | `.tif`, `.tiff` | `utif2` (MIT) | Reads first IFD; RGB/RGBA/Gray/LZW/PackBits/CCITT |
| Netpbm | `.pgm`, `.ppm` | Pure-TS `decodePnm` | Binary `P5` grayscale and `P6` RGB (8/16-bit) |
| Camera RAW | `.dng`, `.cr2`, `.cr3`, `.nef`, `.nrw`, `.arw`, `.srf`, `.sr2`, `.raf`, `.orf`, `.rw2`, `.pef`, `.srw` | `@wasmedia/wlibraw` single-thread WASM worker (LGPL-2.1) | Best-effort LibRaw compatibility — **not every proprietary compressed camera variant is guaranteed** |

Active web/script formats (`.svg`, `.html`, `.pdf`, `.exe`) are intentionally rejected by magic-byte inspection.

## Output Formats (Export)

| Format | MIME | Encoder | Transparency | Quality Slider | Metadata Policy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| JPEG (`.jpg`) | `image/jpeg` | Native Canvas | Flattened to matte color | Yes (lossy 10–100%) | Strip all / Strip GPS / Preserve (JPEG source only, `piexifjs`) |
| PNG (`.png`) | `image/png` | Native Canvas | Preserved | N/A (lossless) | Stripped by browser encoder |
| WebP (`.webp`) | `image/webp` | Native Canvas (verified RIFF/WEBP) | Preserved | Yes (lossy 10–100%) | Stripped by browser encoder |
| AVIF (`.avif`) | `image/avif` | Native Canvas (magic-byte verified `ftypavif`) | Preserved if supported | Yes (lossy 10–100%) | Disabled cleanly in UI if browser lacks native AVIF encode |
| TIFF (`.tiff`) | `image/tiff` | `utif2.encodeImage` | Preserved (RGBA) | N/A (**uncompressed**) | Stripped |
| BMP (`.bmp`) | `image/bmp` | Pure-TS 32-bit BGRA encoder | Preserved (alpha) | N/A (uncompressed) | Stripped |
| GIF (`.gif`) | `image/gif` | Pure-TS GIF89a LZW encoder | Quantized opaque | N/A (256-color palette) | Stripped (single static frame) |
| ICO (`.ico`) | `image/x-icon` | Pure-TS PNG-in-ICO container | Preserved | N/A (PNG payload) | Auto-resizes proportionally to ≤256×256 px |
