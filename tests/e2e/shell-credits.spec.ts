import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The map names its sources on the map itself. OSMF Attribution Guidelines:
// the reader must not have to interact to see the attribution; it may collapse
// after five seconds or on the first map interaction, and must stay findable
// (the (i) button). So: open on load, legible, collapsed by 6 s, at once on a
// drag, reopened by its button, and never a layout shift or a covered control.
const CREDITS = ['© OpenStreetMap contributors', 'NOAA · ECMWF (CC BY 4.0)'];

async function open(page: Page, scheme: string): Promise<void> {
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
}

const credit = (page: Page) => page.locator('.maplibregl-ctrl-attrib').first();
const inner = (page: Page) =>
  page.locator('.maplibregl-ctrl-attrib-inner').first();

for (const scheme of ['light', 'dark'] as const)
  for (const short of [false, true]) {
    test(`the credit is open on load, legible, and collapses by 6 s (${scheme}${short ? ', 390x664' : ''})`, async ({
      page,
      isMobile,
    }) => {
      test.skip(short && !isMobile, 'the short screen is a phone size');
      if (short) await page.setViewportSize({ width: 390, height: 664 });
      await open(page, scheme);
      await page.waitForTimeout(1000);
      // Open without any interaction (a credit created closed fails here).
      await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
      await expect(inner(page)).toBeVisible();
      const text = (await inner(page).textContent()) ?? '';
      for (const line of CREDITS) expect(text).toContain(line);
      const look = await inner(page).evaluate((el) => {
        const s = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
          size: Number.parseFloat(s.fontSize),
          w: box.width,
          h: box.height,
        };
      });
      expect(look.size).toBeGreaterThanOrEqual(12);
      // Over the map, never over a control or the phone's legend strip and peek.
      const covered = await page.evaluate(() => {
        const a = document
          .querySelector('.maplibregl-ctrl-attrib-inner')!
          .getBoundingClientRect();
        const meets = (b: DOMRect) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        return [
          ...document.querySelectorAll(
            '.globe-legend-strip, .v-map-panel-peek, .v-legend-control, .maplibregl-ctrl-group, .maplibregl-ctrl-scale',
          ),
        ]
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .filter((el) => meets(el.getBoundingClientRect()))
          .map((el) => el.className.toString().slice(0, 40));
      });
      expect(covered).toEqual([]);
      // Still open at 4 s, collapsed by 6 s, to its (i) button.
      await page.waitForTimeout(3000);
      await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
      await page.waitForTimeout(2200);
      await expect(credit(page)).not.toHaveClass(/maplibregl-compact-show/);
      await expect(inner(page)).toBeHidden();
      await expect(
        page.locator('.maplibregl-ctrl-attrib-button'),
      ).toBeVisible();
      // No layout shift through open and collapse.
      const shift = await page.evaluate(
        () => (window as unknown as { __shift: number }).__shift,
      );
      expect(shift).toBeLessThan(0.01);
      // Its button opens it again.
      await page.locator('.maplibregl-ctrl-attrib-button').click();
      await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
      await expect(inner(page)).toBeVisible();
    });
  }

for (const scheme of ['light', 'dark'] as const) {
  test(`a drag on the map collapses the credit at once (${scheme})`, async ({
    page,
  }) => {
    await open(page, scheme);
    await page.waitForTimeout(800);
    await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
    const box = (await page.locator('canvas.maplibregl-canvas').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 3;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 40, { steps: 8 });
    await page.mouse.up();
    await expect(credit(page)).not.toHaveClass(/maplibregl-compact-show/, {
      timeout: 1000,
    });
  });
}
