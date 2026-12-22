"""Optional localhost-only Python companion for Personal and Local Only Studio.

Binds strictly to 127.0.0.1. Never persists uploaded photographs to disk.
Not required for the deployed GitHub Pages application.
"""

from __future__ import annotations

import io
from typing import Any

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

MAX_UPLOAD_BYTES = 120 * 1024 * 1024

ALLOWED_ORIGINS = [
    "http://127.0.0.1:5173",
    "http://localhost:5173",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
    "https://vijaymahes9080.github.io",
]

app = FastAPI(
    title="Personal and Local Only Studio — Optional Companion",
    version="1.0.0",
    docs_url="/docs",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


def _detect_modules() -> dict[str, bool]:
    caps: dict[str, bool] = {}
    for mod in ("PIL", "cv2", "rawpy", "onnxruntime"):
        try:
            __import__(mod)
            caps[mod] = True
        except ImportError:
            caps[mod] = False
    return caps


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "version": "1.0.0",
        "localOnly": True,
        "persistsPhotos": False,
        "capabilities": _detect_modules(),
    }


@app.post("/convert/png")
async def convert_to_png(file: UploadFile = File(...)) -> Response:
    """Convert a supported image or RAW file into a lossless PNG strictly in memory."""
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty upload.")
    if len(raw) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 120 MB limit.")

    try:
        from PIL import Image

        with Image.open(io.BytesIO(raw)) as img:
            out = io.BytesIO()
            img.convert("RGBA").save(out, format="PNG")
            return Response(content=out.getvalue(), media_type="image/png")
    except Exception:
        try:
            import rawpy
            from PIL import Image

            with rawpy.imread(io.BytesIO(raw)) as rp:
                rgb = rp.postprocess()
            out = io.BytesIO()
            Image.fromarray(rgb).save(out, format="PNG")
            return Response(content=out.getvalue(), media_type="image/png")
        except Exception as exc:
            raise HTTPException(status_code=422, detail=f"Decode failed: {exc}") from exc


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8765)
