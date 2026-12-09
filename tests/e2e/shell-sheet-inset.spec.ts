import { expect, test } from '@playwright/test';

// On a phone, with the sheet open on its tabs (no district), the globe sits in
// the free part between the top bar and the sheet: the chosen country's
// centre is the centre of that part (within 5 % of its height), not the
// centre of the whole map behind the sheet (public proof, 9 Dec 2026: India
// was hidden under the Forecast sheet).

const SIZES = [
  [393, 852],
  [393, 600],
  [390, 664],
] as const;
const INDIA: [number, number] = [78.9, 22.6];

for (const [width, height] of SIZES)
  test(`phone ${width}x${height}: the country stays above the open sheet`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'a phone layout');
    await page.setViewportSize({ width, height });
    await page.goto('/shell?country=in&scheme=dark&motion=reduce');
    await page
      .locator('[data-globe-status="ready"]')
      .waitFor({ timeout: 30_000 });
    // The opening flight to the country.
    await page.waitForTimeout(2_500);

    await page
      .locator('.v-map-panel-peek')
      .click({ position: { x: width / 2, y: 8 }, force: true });
    await page.locator('.v-map-panel.is-sheet').waitFor();
    // The sheet settles, then the camera eases (500 ms, none when reduced).
    await page.waitForTimeout(1_500);

    const where = await page.evaluate((lngLat) => {
      const map = (
        window as unknown as {
          __globeMap: {
            project(p: [number, number]): { x: number; y: number };
            getCanvas(): HTMLCanvasElement;
          };
        }
      ).__globeMap;
      const canvas = map.getCanvas().getBoundingClientRect();
      const point = map.project(lngLat);
      const sheet = document
        .querySelector('.v-map-panel.is-sheet')!
        .getBoundingClientRect();
      const top =
        document.querySelector('.globe-shell-top')?.getBoundingClientRect()
          .bottom ?? canvas.top;
      return {
        y: canvas.top + point.y,
        x: canvas.left + point.x,
        freeTop: top,
        freeBottom: sheet.top,
        width: canvas.width,
      };
    }, INDIA);
    test.info().annotations.push({
      type: 'place',
      description: `India y ${Math.round(where.y)}, free ${Math.round(where.freeTop)}..${Math.round(where.freeBottom)}`,
    });
    expect(
      where.y,
      `India at y ${Math.round(where.y)}, free part ${Math.round(where.freeTop)}..${Math.round(where.freeBottom)}`,
    ).toBeLessThan(where.freeBottom);
    expect(where.y).toBeGreaterThan(where.freeTop);
    const middle = (where.freeTop + where.freeBottom) / 2;
    expect(
      Math.abs(where.y - middle),
      `India ${Math.round(where.y - middle)} px off the free part's centre`,
    ).toBeLessThanOrEqual(0.05 * (where.freeBottom - where.freeTop));
    expect(where.x).toBeGreaterThan(0);
    expect(where.x).toBeLessThan(where.width);
    await page.screenshot({
      path: test.info().outputPath(`sheet-open-${width}x${height}.png`),
    });
  });
