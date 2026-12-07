import { expect, test } from '@playwright/test';

// The map's corners never move while the page settles: the compact credit is
// opened by MapLibre on load and closed by the shell, and that must not push
// the zoom and scale controls sideways (a layout shift the site's gate counts).
for (const scheme of ['light', 'dark'] as const)
  test(`the map controls do not move while the shell settles (${scheme})`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { __shift: number }).__shift = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as {
          value: number;
          hadRecentInput: boolean;
        }[])
          if (!entry.hadRecentInput)
            (window as unknown as { __shift: number }).__shift += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(`/shell?country=in&scheme=${scheme}`);
    await page
      .locator('[data-globe-status="ready"]')
      .waitFor({ timeout: 30_000 });
    await page.waitForTimeout(2500);
    const shift = await page.evaluate(
      () => (window as unknown as { __shift: number }).__shift,
    );
    expect(shift).toBeLessThan(0.01);
  });
