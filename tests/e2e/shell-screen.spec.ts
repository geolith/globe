import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The shell's first screen is one screen: the document never scrolls, a drag
// moves the map and not the page, no control sits above the shell's top, and
// a phone always shows what the colours mean (a one-line legend strip) without
// covering the map's centre. Why: on 7 Dec 2026 the owner's iPhone scrolled
// the console's Data page under the map, and its phone screens showed a colour
// field with no legend on screen.

const SIZES = [
  { width: 393, height: 852 },
  { width: 390, height: 664 },
] as const;

async function open(page: Page, query = ''): Promise<void> {
  await page.goto(`/shell?country=in&motion=reduce${query}`);
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_000);
}

async function screen(page: Page) {
  return page.evaluate(() => {
    const scroller = document.scrollingElement ?? document.documentElement;
    const shell = document.querySelector('.globe-shell');
    const top = shell?.getBoundingClientRect().top ?? 0;
    const controls = [
      ...(shell?.querySelectorAll('button, .maplibregl-ctrl') ?? []),
    ]
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0 && box.height > 0);
    return {
      scrollHeight: scroller.scrollHeight,
      clientHeight: scroller.clientHeight,
      top,
      topmost: Math.min(...controls.map((box) => box.top)),
    };
  });
}

test('the shell is one screen: no page scroll, nothing above its top', async ({
  page,
}) => {
  await open(page);
  const seen = await screen(page);
  expect(seen.scrollHeight).toBe(seen.clientHeight);
  expect(seen.topmost).toBeGreaterThanOrEqual(seen.top);
  const box = await page.locator('.maplibregl-canvas').first().boundingBox();
  expect(box).not.toBeNull();
  if (box === null) return;
  const x = box.x + box.width / 2;
  const y = box.y + box.height * 0.55;
  const before = await page.locator('.maplibregl-canvas').first().screenshot();
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 300, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  const after = await page.locator('.maplibregl-canvas').first().screenshot();
  expect(after.equals(before), 'the drag moved the map').toBe(false);
});

for (const size of SIZES) {
  test(`a phone shows a legend strip, uncovered (${size.width}×${size.height})`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'webkit-393', 'phone layout');
    await page.setViewportSize(size);
    await open(page);
    const seen = await screen(page);
    expect(seen.scrollHeight).toBe(seen.clientHeight);
    const strip = page.locator('[data-globe-legend-strip]');
    await expect(strip).toBeVisible();
    // Min, max and unit in words, beside the colours.
    await expect(strip).toContainText(/\d/);
    const geometry = await strip.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const map = document
        .querySelector('.maplibregl-canvas')
        ?.getBoundingClientRect();
      // What is on top at the strip's centre: the strip itself (or a child).
      const hit = document.elementFromPoint(
        box.left + box.width / 2,
        box.top + box.height / 2,
      );
      return {
        bottom: box.bottom,
        top: box.top,
        height: box.height,
        viewport: window.visualViewport?.height ?? window.innerHeight,
        mapCentre: map ? map.top + map.height / 2 : 0,
        onTop: hit !== null && element.contains(hit),
      };
    });
    expect(geometry.onTop, 'the strip is covered').toBe(true);
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.viewport + 0.5);
    // A slim line, well below the map's centre.
    expect(geometry.height).toBeLessThanOrEqual(40);
    expect(geometry.top).toBeGreaterThan(geometry.mapCentre + 100);
  });
}
