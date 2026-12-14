import { test, expect } from '@playwright/test';
test('homepage and mobile navigation', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('BN Material');
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('button', { name: 'Menu' })
    .click();
  await expect(
    page.locator('nav[aria-label="Primary navigation"] summary').filter({ hasText: 'Software' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
});
test('canonical routes and metadata', async ({ page }) => {
  for (const path of [
    '/topics',
    '/research',
    '/publications',
    '/software',
    '/benchmarks',
    '/resources',
    '/academy',
    '/consulting',
    '/about',
    '/contact',
    '/privacy-policy',
    '/terms-of-use',
    '/disclaimer',
    '/software/bn-spectra-studio-pro',
    '/software/sem-auto-analysis-tool',
    '/software/thermo-analyzer-studio',
  ]) {
    const r = await page.goto(path);
    expect(r?.ok(), path).toBeTruthy();
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`https://bnmaterial.com${path}`),
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.+/);
  }
});

test('scientific visual system renders and animates without browser errors', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.waitForTimeout(220);

  await expect(page.locator('#materials-field')).toHaveCount(1);
  await expect(page.locator('.hero-visual')).toBeVisible();
  await expect(page.locator('.domain-card')).toHaveCount(12);
  const canvasDrawn = await page.locator('#materials-field').evaluate((canvas) => {
    const canvasElement = canvas as HTMLCanvasElement;
    const context = canvasElement.getContext('2d');
    if (!context || canvasElement.width === 0 || canvasElement.height === 0) return false;
    const pixels = context.getImageData(0, 0, canvasElement.width, canvasElement.height).data;
    for (let index = 3; index < pixels.length; index += 4) {
      if ((pixels[index] ?? 0) > 0) return true;
    }
    return false;
  });
  expect(canvasDrawn).toBe(true);

  for (const selector of ['.core-ring.ring-one', '.core-ring.ring-two', '.scale-beam span']) {
    await expect(page.locator(selector)).not.toHaveCSS('animation-name', 'none');
  }
  expect(browserErrors).toEqual([]);
});
test('dark theme is the default and a light choice is remembered', async ({ page }) => {
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#06080d');
  await page.locator('.theme-toggle').click();
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'light');
});
test('living background renders or falls back to the ambient layer', async ({ page }) => {
  await page.goto('/');
  const hasWebGL = await page.evaluate(() => document.documentElement.classList.contains('gl'));
  if (hasWebGL) {
    await expect(page.locator('#living-bg')).toHaveCount(1);
    await expect(page.locator('#living-bg')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.ambient-background')).toBeHidden();
  } else {
    await expect(page.locator('#living-bg')).toHaveCount(0);
    await expect(page.locator('.ambient-background')).toBeAttached();
  }
});
