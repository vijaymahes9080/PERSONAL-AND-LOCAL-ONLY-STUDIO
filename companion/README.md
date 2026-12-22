# Optional Local Python Companion

**Personal and Local Only Studio** runs completely inside your browser and does **not** require this companion service on GitHub Pages or localhost.

This optional companion binds strictly to `127.0.0.1:8765`, stores zero images on disk, and only accepts requests when explicitly enabled by the user in **Settings → General → Optional Localhost Python Companion**.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate  # Windows (or source .venv/bin/activate on macOS/Linux)
pip install -r requirements.txt
python main.py
```

## Browser Security Notes

- Modern browsers may block `https://` pages from calling `http://127.0.0.1` depending on Private Network Access policies (Chromium typically prompts for permission; Safari/Firefox may block mixed content).
- Never expose this server to `0.0.0.0` or the public internet.
