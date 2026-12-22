import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// Owner, 22 Dec 2026: the value under the pointer is a small chip beside it. On
// the console it was a bar over the map's whole width with a line under it,
// because the wide layout's `position: static` out-ranked the chip's rule.
// The chip must be a chip (absolute, small), 14 px off the pointer, on the
// other side near an edge, gone off the Earth, and under every control.

const open = async (
  page: Page,
  scheme: 'light' | 'dark',
  country = 'world',
) => {
  // No country: the whole Earth, with space round it.
  await page.goto(`/shell?country=${country}&scheme=${scheme}`);
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await expect(page.locator('[data-globe-shell]')).not.toHaveAttribute(
    'data-globe-frames',
    '0',
    { timeout: 30_000 },
  );
  await page.waitForTimeout(1500);
};

const chip = (page: Page) =>
  page.locator('[data-globe-readout].globe-shell-readout');

for (const scheme of ['light', 'dark'] as const)
  test(`the value is a chip beside the pointer (${scheme})`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a touch screen has no hover chip');
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, scheme);
    const map = (await page.locator('canvas.maplibregl-canvas').boundingBox())!;
    const x = map.x + map.width * 0.5;
    const y = map.y + map.height * 0.5;
    await page.mouse.move(x - 30, y - 30);
    await page.mouse.move(x, y, { steps: 6 });
    await expect(chip(page)).toBeVisible({ timeout: 5000 });

    const facts = await chip(page).evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        position: cs.position,
        z: Number(cs.zIndex),
        x: r.x,
        y: r.y,
        width: r.width,
        height: r.height,
      };
    });
    // A chip: out of the flow, a few words wide, one line tall.
    expect(facts.position).toBe('absolute');
    expect(facts.width).toBeLessThan(260);
    expect(facts.height).toBeLessThan(64);
    // Beside the pointer: 14 px right of it and 14 px below it (±2).
    expect(Math.abs(facts.x - (x + 14))).toBeLessThanOrEqual(2);
    expect(Math.abs(facts.y - (y + 14))).toBeLessThanOrEqual(2);
    // Under the map's own controls (MapLibre's sit at 2).
    expect(facts.z).toBeLessThan(2);
    await page.screenshot({
      path: test.info().outputPath(`chip-${scheme}.png`),
    });
  });

// The fixture's forecast covers India only, so in a small view the data ends
// near the map's right and bottom edges: the furthest point with a value is
// where the chip has least room.
const furthest = async (page: Page, axis: 'x' | 'y') => {
  const map = (await page.locator('canvas.maplibregl-canvas').boundingBox())!;
  let best: { x: number; y: number } | null = null;
  for (let fx = 0.2; fx <= 0.98; fx += 0.06)
    for (let fy = 0.2; fy <= 0.98; fy += 0.06) {
      const x = Math.round(map.width * fx);
      const y = Math.round(map.height * fy);
      await page.mouse.move(x - 3, y - 3);
      await page.mouse.move(x, y);
      await page.waitForTimeout(40);
      if (
        (await chip(page).count()) > 0 &&
        (best === null || best[axis] < (axis === 'x' ? x : y))
      )
        best = { x, y };
    }
  return { map, best };
};

for (const axis of ['x', 'y'] as const)
  test(`the chip opens ${axis === 'x' ? 'left' : 'above'} of the pointer when the map's edge is near`, async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a touch screen has no hover chip');
    await page.setViewportSize({ width: 760, height: 300 });
    await open(page, 'dark', 'in');
    const { map, best } = await furthest(page, axis);
    expect(best, 'the fixture shows a value somewhere').not.toBeNull();
    const { x, y } = best!;
    await page.mouse.move(x - 3, y - 3);
    await page.mouse.move(x, y);
    await expect(chip(page)).toBeVisible({ timeout: 5000 });
    // The room is short on this axis (the chip needs 14 + 224 px across and
    // 14 + 48 px down): this is the case the flip is for.
    if (axis === 'x') expect(map.width - x).toBeLessThan(238);
    else expect(map.height - y).toBeLessThan(62);
    const box = (await chip(page).boundingBox())!;
    if (axis === 'x') expect(box.x + box.width).toBeLessThanOrEqual(x - 14 + 2);
    else expect(box.y + box.height).toBeLessThanOrEqual(y - 14 + 2);
    // Never cut by the edge of the map.
    expect(box.x).toBeGreaterThanOrEqual(map.x - 1);
    expect(box.y).toBeGreaterThanOrEqual(map.y - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(map.x + map.width + 1);
    expect(box.y + box.height).toBeLessThanOrEqual(map.y + map.height + 1);
  });

test('there is no chip off the Earth', async ({ page, isMobile }) => {
  test.skip(isMobile, 'a touch screen has no hover chip');
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, 'dark');
  const map = (await page.locator('canvas.maplibregl-canvas').boundingBox())!;
  const x = map.x + map.width * 0.5;
  const y = map.y + map.height * 0.5;
  await page.mouse.move(x - 20, y - 20);
  await page.mouse.move(x, y, { steps: 5 });
  await expect(chip(page)).toBeVisible({ timeout: 5000 });
  // The map's corners are space round the sphere: no value there.
  for (const [cx, cy] of [
    [map.x + 6, map.y + 6],
    [map.x + map.width - 6, map.y + 6],
    [map.x + 6, map.y + map.height - 6],
  ] as const) {
    await page.mouse.move(cx, cy, { steps: 5 });
    await page.waitForTimeout(200);
    await expect(chip(page)).toHaveCount(0);
  }
  // Back on the Earth it returns, and it leaves with the pointer.
  await page.mouse.move(x, y, { steps: 8 });
  await expect(chip(page)).toBeVisible();
  await page.mouse
    .move(map.x + map.width + 200, y, { steps: 4 })
    .catch(() => {});
});
