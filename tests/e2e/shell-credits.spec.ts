import { expect, test } from '@playwright/test';

// The map names its sources on the map itself (OpenStreetMap's licence asks
// for it where a reader expects it), in view on the first screen at every width.
for (const scheme of ['light', 'dark'] as const)
  test(`the map credits are on the first screen (${scheme})`, async ({
    page,
  }) => {
    await page.goto(`/shell?country=in&scheme=${scheme}`);
    await page
      .locator('[data-globe-status="ready"]')
      .waitFor({ timeout: 30_000 });
    const credit = page.locator('.maplibregl-ctrl-attrib').first();
    await expect(credit).toBeVisible();
    const box = await credit.boundingBox();
    const vp = page.viewportSize()!;
    expect(box!.y + box!.height).toBeLessThanOrEqual(vp.height);
    expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width);
    // Compact and closed: the full text is one tap away, never a wall over
    // the map (MapLibre opens a compact credit on load by default).
    await expect(credit).toHaveClass(/maplibregl-compact/);
    await page.waitForTimeout(600);
    await expect(credit).not.toHaveClass(/maplibregl-compact-show/);
    expect((await credit.boundingBox())!.width).toBeLessThanOrEqual(48);
  });
