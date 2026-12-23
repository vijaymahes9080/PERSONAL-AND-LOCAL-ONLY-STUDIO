import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import JSZip from 'jszip';
import { expect, test } from '@playwright/test';

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function makeFixturePng(width: number, height: number, tint: [number, number, number]): Buffer {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const o = rowStart + 1 + x * 4;
      raw[o] = Math.min(255, Math.round((x / width) * 180 + tint[0]));
      raw[o + 1] = Math.min(255, Math.round((y / height) * 160 + tint[1]));
      raw[o + 2] = Math.min(255, Math.round(((x + y) / (width + height)) * 140 + tint[2]));
      raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

test.describe('Personal and Local Only Studio — End-to-End Workflows', () => {
  test('upload, live preset thumbnails, edits, undo/redo, compare, crop/rotate, custom preset I/O, export, batch ZIP, auto enhance & clear session', async ({
    page,
  }) => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'local-studio-e2e-'));
    const img1 = path.join(tmpDir, 'sample-warm.png');
    const img2 = path.join(tmpDir, 'sample-cool.png');
    fs.writeFileSync(img1, makeFixturePng(480, 320, [50, 30, 15]));
    fs.writeFileSync(img2, makeFixturePng(480, 320, [15, 35, 70]));

    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = req.url();
      if (!url.startsWith('http://127.0.0.1') && !url.startsWith('blob:') && !url.startsWith('data:')) {
        externalRequests.push(url);
      }
    });

    await page.goto('/PERSONAL-AND-LOCAL-ONLY-STUDIO/');
    await expect(page.getByRole('heading', { name: 'Personal and Local Only Studio' })).toBeVisible();

    // 1. Upload photograph
    const singleInput = page.locator('input[aria-label="Open photo file input"]');
    await singleInput.setInputFiles(img1);

    // 2. Display actual image preview
    const canvas = page.getByTestId('studio-canvas');
    await expect(canvas).toBeVisible();
    await expect(page.getByText('sample-warm.png')).toBeVisible();

    // Capture baseline canvas pixel signature
    const getCanvasMean = async () =>
      page.evaluate(() => {
        const c = document.querySelector('[data-testid="studio-canvas"]') as HTMLCanvasElement;
        const tmp = document.createElement('canvas');
        tmp.width = 32;
        tmp.height = 24;
        const ctx = tmp.getContext('2d')!;
        ctx.drawImage(c, 0, 0, 32, 24);
        const d = ctx.getImageData(0, 0, 32, 24).data;
        let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
        return sum / (32 * 24);
      });

    await page.waitForTimeout(350);
    const baselineMean = await getCanvasMean();
    expect(baselineMean).toBeGreaterThan(30); // Must render real non-blank WebGL2 pixels!

    // 3. Verify Ref Preview -> My Photo toggle renders live preset thumbnails from uploaded photo
    await page.getByRole('button', { name: 'My Photo' }).click();
    const firstPresetImg = page.locator('aside img').first();
    await expect(firstPresetImg).toBeVisible({ timeout: 10000 });
    const thumbSrc = await firstPresetImg.getAttribute('src');
    expect(thumbSrc).toMatch(/^data:image\//);

    // 4. Apply a preset (Amber Cinema)
    await page.getByRole('button', { name: /Amber Cinema/i }).first().click();
    await page.waitForTimeout(250);
    const presetMean = await getCanvasMean();
    expect(Math.abs(presetMean - baselineMean)).toBeGreaterThan(0.5);

    // 5. Change preset intensity to 0% -> matches baseline
    const intensityInput = page.getByLabel('Intensity value');
    await intensityInput.fill('0');
    await intensityInput.blur();
    await page.waitForTimeout(250);
    const zeroMean = await getCanvasMean();
    expect(Math.abs(zeroMean - baselineMean)).toBeLessThan(2.5);

    // 6. Adjust Exposure & check pixel brightening
    const expVal = page.getByLabel('Exposure value');
    await expVal.fill('1.5');
    await expVal.blur();
    await page.waitForTimeout(250);
    const brightMean = await getCanvasMean();
    expect(brightMean).toBeGreaterThan(baselineMean + 25);

    // 7. Undo & Redo
    await page.getByRole('button', { name: 'Undo' }).click();
    await page.waitForTimeout(200);
    await page.getByRole('button', { name: 'Redo' }).click();
    await page.waitForTimeout(200);

    // 8. Compare modes (Split + Side-by-Side)
    await page.getByRole('button', { name: 'Split compare' }).click();
    await expect(page.getByRole('slider', { name: /comparison split/i })).toBeVisible();
    await page.getByRole('button', { name: 'Side by side compare' }).click();
    await expect(page.getByText('Original', { exact: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Side by side compare' }).click();
    await page.waitForTimeout(250);
    // Verify canvas is re-attached and non-blank after leaving side-by-side compare
    const postCompareMean = await getCanvasMean();
    expect(postCompareMean).toBeGreaterThan(30);
    await page.screenshot({ path: 'test-results/verified-studio-webgl2.png' });

    // 9. Crop & Rotate
    await page.getByRole('button', { name: 'Crop & Transform', exact: true }).click();
    await page.getByRole('button', { name: 'Rot 90°' }).click();
    await page.waitForTimeout(200);

    // 10. Save & export custom preset JSON
    await page.getByRole('button', { name: /^Save$/i }).click();
    await page.getByLabel('New custom preset name').fill('My Test Look');
    await page.getByRole('button', { name: /^Add$/i }).click();
    await page.getByRole('button', { name: 'Custom' }).first().click();
    await expect(page.getByText('My Test Look', { exact: true })).toBeVisible();

    const presetDlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export My Test Look' }).click();
    const presetDl = await presetDlPromise;
    const presetPath = path.join(tmpDir, presetDl.suggestedFilename());
    await presetDl.saveAs(presetPath);
    expect(JSON.parse(fs.readFileSync(presetPath, 'utf8')).schema).toBe(
      'personal-local-only-studio/preset',
    );

    // 11. Import custom preset JSON back
    const presetInput = page.locator('input[aria-label="Import preset JSON"]');
    await presetInput.setInputFiles(presetPath);
    await expect(page.getByText(/Imported 1 custom preset/i)).toBeVisible();

    // 12. Export full-resolution PNG photograph & verify signature + dimensions
    await page.getByRole('button', { name: /^Export$/i }).click();
    await page.getByRole('combobox', { name: /Output Format/i }).selectOption('image/png');
    const photoDlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export Photo' }).click();
    const photoDl = await photoDlPromise;
    const outPhotoPath = path.join(tmpDir, photoDl.suggestedFilename());
    await photoDl.saveAs(outPhotoPath);
    const outBytes = fs.readFileSync(outPhotoPath);
    expect(outBytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    // Rotated 90° from 480x320 -> 320x480!
    expect(outBytes.readUInt32BE(16)).toBe(320);
    expect(outBytes.readUInt32BE(20)).toBe(480);
    await page.getByRole('button', { name: 'Close export dialog' }).click();

    // 13. Upload second photo for batch editing
    await singleInput.setInputFiles(img2);
    await expect(page.getByText('2 photos')).toBeVisible();

    // 14. Select All & Apply batch settings
    await page.getByRole('button', { name: /^All$/i }).first().click();

    // 15. Export ZIP archive & validate contents
    await page.getByRole('button', { name: /^Export$/i }).click();
    await page.getByRole('button', { name: /All ZIP/i }).click();
    const zipDlPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export ZIP' }).click();
    const zipDl = await zipDlPromise;
    const zipPath = path.join(tmpDir, zipDl.suggestedFilename());
    await zipDl.saveAs(zipPath);
    const zipObj = await JSZip.loadAsync(fs.readFileSync(zipPath));
    expect(Object.keys(zipObj.files).length).toBe(2);
    await page.getByRole('button', { name: 'Close export dialog' }).click();

    // 16. Run algorithmic automatic enhancement
    await page.getByRole('button', { name: 'Auto Tone' }).click();
    await expect(page.getByText(/Auto balanced/i)).toBeVisible();

    // 19b. AI Auto Edit pill & simplified panel + style switching + Undo
    await page.getByRole('button', { name: 'AI Pro Edit' }).click();
    await expect(page.getByText(/Match \d+%/i)).toBeVisible();
    await page.getByRole('button', { name: 'Cinematic' }).click();
    await expect(page.getByRole('button', { name: 'Cinematic' })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: 'Undo' }).click();

    // 20. Clear Session releases images
    page.once('dialog', (d) => d.accept());
    await page.getByRole('button', { name: 'Clear session' }).click();
    await expect(page.getByRole('heading', { name: 'Personal and Local Only Studio' })).toBeVisible();

    // Privacy check: ZERO external network requests made during entire editing session!
    expect(externalRequests).toEqual([]);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
