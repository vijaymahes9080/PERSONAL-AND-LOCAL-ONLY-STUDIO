import { expect, test } from '@playwright/test';

test.describe('GitHub Pages Subpath & Offline PWA Verification', () => {
  test('loads all assets cleanly under repository subpath and works offline after SW cache', async ({
    page,
    context,
  }) => {
    const failed404s: string[] = [];
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon.ico')) {
        failed404s.push(`${res.status()} ${res.url()}`);
      }
    });

    // 17 & 18. Open built app under /PERSONAL-AND-LOCAL-ONLY-STUDIO/ subpath
    await page.goto('/PERSONAL-AND-LOCAL-ONLY-STUDIO/');
    await expect(page.getByRole('heading', { name: 'Personal and Local Only Studio' })).toBeVisible();
    await expect(page.getByText(/Presets \(3\d\d\)/)).toBeVisible();
    // Verify default built-in reference preset preview renders before any upload
    const refThumb = page.locator('aside img').first();
    await expect(refThumb).toBeVisible({ timeout: 10000 });
    expect(await refThumb.getAttribute('src')).toMatch(/^data:image\//);
    expect(failed404s).toEqual([]);

    // Wait for Service Worker registration & precache
    const swReady = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const reg = await navigator.serviceWorker.ready;
      return Boolean(reg.active);
    });
    expect(swReady).toBe(true);

    // 19. Go offline and verify reload renders full working studio shell
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'Personal and Local Only Studio' })).toBeVisible();
    await expect(page.getByText(/Presets \(3\d\d\)/)).toBeVisible();
    await context.setOffline(false);
  });
});
