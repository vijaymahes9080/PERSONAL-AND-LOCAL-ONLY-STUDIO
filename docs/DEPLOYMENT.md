# Deployment — GitHub Pages

## Target Repository

- Repository: `https://github.com/vijaymahes9080/PERSONAL-AND-LOCAL-ONLY-STUDIO`
- Expected Pages URL: `https://vijaymahes9080.github.io/PERSONAL-AND-LOCAL-ONLY-STUDIO/`

## Automated Workflow

This repository ships two GitHub Actions workflows:

- `.github/workflows/ci.yml` — Runs `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build:pages`, installs Chromium, and executes Playwright E2E + subpath/offline tests (`node scripts/run-e2e.mjs`).
- `.github/workflows/deploy.yml` — Builds `dist/` with `VITE_BASE_PATH=/PERSONAL-AND-LOCAL-ONLY-STUDIO/`, uploads via `actions/upload-pages-artifact@v3`, and deploys via `actions/deploy-pages@v4`.

## One-Time Manual Repository Setting

After pushing to `main`:

1. Open GitHub Repository → **Settings** → **Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Trigger the **Deploy to GitHub Pages** workflow (or push a new commit to `main`).
4. Verify the live site at `https://vijaymahes9080.github.io/PERSONAL-AND-LOCAL-ONLY-STUDIO/` (including asset URLs, live preset thumbnails, offline reload after SW activation, and export download).

## Subpath & Static Hosting Notes

- No server-side runtime, environment variables, or secrets are required.
- Cross-origin isolation (`COOP`/`COEP`) is **not** required because WASM codecs and ONNX Runtime Web default to single-threaded execution.
- Service Worker registration uses relative scope `.` inside `manifest.webmanifest`, matching the deployed repository subpath automatically.
