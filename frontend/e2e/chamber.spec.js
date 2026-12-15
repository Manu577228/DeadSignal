import { test, expect } from '@playwright/test';

for (const [device, width, height] of [
  ['desktop', 1440, 900],
  ['mobile', 390, 844],
]) {
  test(device + ' WebGL mission and endings', async ({ page }, info) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    // Retain a single frame for readback even when the app stops animating.
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, options) {
        return original.call(
          this,
          kind,
          kind === 'webgl2' ? { ...options, preserveDrawingBuffer: true } : options,
        );
      };
    });
    const button = (name) => page.getByRole('button', { name, exact: true });
    const capture = async (name) => {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: info.outputPath(device + '-' + name + '.png'),
        fullPage: true,
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      expect(errors).toEqual([]);
    };
    await page.goto('/');
    await expect(button('Awaken NOVA')).toBeEnabled();
    await capture('standby');
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
    await expect
      .poll(() =>
        canvas.evaluate((el) => {
          const gl = el.getContext('webgl2'),
            pixel = new Uint8Array(4);
          gl.readPixels(
            Math.floor(el.width / 2),
            Math.floor(el.height / 2),
            1,
            1,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pixel,
          );
          return pixel[0];
        }),
      )
      .toBeGreaterThan(120);
    await button('Awaken NOVA').click();
    await expect(button('Preserve')).toBeDisabled();
    await button('Reassure').click();
    await expect(page.locator('.trust output')).toHaveText('60%');
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'Awake');
    await capture('tuning');
    await page.getByRole('slider').fill('180');
    await button('Lock frequency').click();
    await expect(button('Preserve')).toBeEnabled();
    await button('Preserve').click();
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'RESONANCE');
    await capture('resonance');
    await page.reload();
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'RESONANCE');
    for (const [choice, ending] of [
      ['Release', 'LIBERATION'],
      ['Disconnect', 'SILENCE'],
    ]) {
      await button('Begin again').click();
      await button(choice).click();
      await expect(page.locator('main')).toHaveAttribute('data-mode', ending);
      await capture(ending.toLowerCase());
    }
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await button('Begin again').click();
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'Awake');
    await capture('motion');
  });
}

test('no WebGL still supports a full mission', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind === 'webgl2' ? null : original.call(this, kind, ...args);
    };
  });
  await page.goto('/');
  await expect(page.locator('.manifestation.fallback img')).toBeVisible();
  await page.getByRole('button', { name: 'Awaken NOVA' }).click();
  await page.getByRole('button', { name: 'Release' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'LIBERATION');
});

test('portrait, guide, audio control and injected low-integrity state', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.route('**/api/mission?restore=true', (route) =>
    route.fulfill({
      json: {
        trust: 80,
        integrity: 18,
        aligned: false,
        ending: null,
        speaking: false,
        linked: false,
      },
    }),
  );
  await page.goto('/');
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'Critical');
  await page.getByRole('button', { name: 'Mission guide' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  const sound = page.getByRole('button', { name: 'Ambient sound' });
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await page.screenshot({ path: info.outputPath('critical-fixture.png') });
  await page.getByRole('button', { name: 'View portrait' }).click();
  await expect(page.locator('.manifestation.visible')).toBeVisible();
  await page.screenshot({ path: info.outputPath('portrait-fixture.png') });
  expect(errors).toEqual([]);
});
