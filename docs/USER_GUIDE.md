# User Guide

## Importing Photos

- Click **Open**, **Multi**, or **Folder** in the top toolbar, drag and drop files onto the canvas, or paste an image from the clipboard (`Ctrl+V`).
- Duplicate files (identical SHA-256 content) are skipped automatically.
- Animated GIFs edit and export the first frame only (indicated by a badge in the status bar).
- Unsupported active files (HTML, SVG scripts, PDF, EXE) and zero-byte/corrupt files are rejected safely with an error toast.

## Applying & Managing Presets

- Browse **326 built-in presets** across **14 collection folders (`01 POR`–`14 COR`)** and **18 categories** in the left sidebar (`All`, `Favs`, `Recent`, `Custom`, `LUTs`).
- By default, every preset card displays a **consistent built-in local reference photograph** (`Ref Preview`) processed through the real 15-stage engine so you can recognize each look instantly without reading its name.
- After uploading a photo, click **`My Photo`** in the preset sidebar to preview all 326 presets live on your actual photograph (toggle back to **`Ref Preview`** anytime), or click **Try Sample Photo** on the empty canvas to inspect presets full-screen on the built-in scene.
- Use the **Intensity** slider (`0–100%`) to blend any preset smoothly. Setting Intensity to `0%` restores the exact unmodified baseline.
- Click **Save** to store your current edit stack as a session custom preset, or **Import** / **Export** JSON files to reuse custom presets across future sessions.
- Open the **LUTs** tab to import validated 1D or 3D `.cube` LUT files.

## Editing & Masking

- Use the right sidebar for **Auto Enhancement** (Algorithmic Auto Tone & Denoise vs. optional Local ONNX Neural AI), **Light & Tone**, **Colour & WB** (including Auto WB and neutral pixel Eyedropper), **Tone Curves** (Master/R/G/B), **8-Channel HSL**, **Colour Grading Wheels**, **Detail & Denoise**, **Effects**, **Crop & Transform**, **Selective Masks**, and **EXIF Metadata**.
- Double-click any slider or label to reset it to its default value.
- Click **Split** or **Side-by-Side** in the top toolbar, or press and hold **Original** (`\`) to compare before and after.

## Batch Editing & Exporting

- Select multiple thumbnails in the bottom filmstrip (checkboxes, `Shift/Ctrl` click, or **All**).
- Use **Copy**, **Paste**, **Apply Preset to Selected**, or **Reset Sel**.
- Open **Export** (`Ctrl+E`), choose **Active Photo**, **Selected ZIP**, or **All ZIP**, pick a mode (**Original Res**, **Social Media**, or **Target Size**), select format/metadata/watermark/filename template, and click **Export Photo** or **Export ZIP**.

## Keyboard Shortcuts

- `Ctrl/Cmd + Z`: Undo
- `Ctrl/Cmd + Y` or `Ctrl/Cmd + Shift + Z`: Redo
- `Ctrl/Cmd + E`: Open Export dialog
- `Ctrl/Cmd + V`: Paste image from clipboard
- Hold `\`: Preview original photo
- `←` / `→`: Previous / Next photo
- `Esc`: Close dialogs / mobile panels
