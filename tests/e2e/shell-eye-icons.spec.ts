import { expect, test } from '@playwright/test';

// The layer list's eye and eye-off icons are drawn whole (the owner, 9 Dec
// 2026: "the eye and eye off button svg is cut within the button"). An svg
// clips to its viewBox, so every shape of the library's eye icons, stroke
// included, must lie inside it. Fixed upstream in @geoql/v-maplibre 4.3.1
// (#266); this check fails if a later release draws them to the edge again.

for (const scheme of ['light', 'dark'] as const)
  test(`the eye icons fit their viewBox (${scheme})`, async ({
    browser,
    isMobile,
  }) => {
    test.skip(isMobile, 'the desktop panel shows the list open');
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    await page.goto(`/shell?country=in&scheme=${scheme}&layers=1`);
    await page
      .locator('[data-globe-status="ready"]')
      .waitFor({ timeout: 30_000 });
    const list = page.locator('[data-fixture-layer-list]');
    await list.waitFor();
    const icons = list.locator('.v-layer-group-toggle svg');
    // A group eye, an open eye (the row that is on), an eye-off.
    expect(await icons.count()).toBeGreaterThanOrEqual(3);

    const outside = await icons.evaluateAll((svgs) =>
      svgs.flatMap((svg, index) => {
        const box = (svg as SVGSVGElement).viewBox.baseVal;
        return [
          ...svg.querySelectorAll<SVGGraphicsElement>(
            'path, circle, rect, line',
          ),
        ]
          .map((shape) => {
            const b = shape.getBBox();
            const stroke = getComputedStyle(shape).stroke;
            const half =
              stroke && stroke !== 'none'
                ? Number.parseFloat(getComputedStyle(shape).strokeWidth) / 2
                : 0;
            return {
              icon: index,
              x: [b.x - half, b.x + b.width + half],
              y: [b.y - half, b.y + b.height + half],
              inside:
                b.x - half >= box.x - 1e-3 &&
                b.y - half >= box.y - 1e-3 &&
                b.x + b.width + half <= box.x + box.width + 1e-3 &&
                b.y + b.height + half <= box.y + box.height + 1e-3,
            };
          })
          .filter((shape) => !shape.inside);
      }),
    );
    expect(outside).toEqual([]);

    // A 2x crop of each eye for the review set.
    for (const index of [0, 1, 2]) {
      const box = (await icons.nth(index).boundingBox())!;
      await page.screenshot({
        path: test.info().outputPath(`eye-${scheme}-${index}.png`),
        clip: {
          x: box.x - 4,
          y: box.y - 4,
          width: box.width + 8,
          height: box.height + 8,
        },
      });
    }
    await context.close();
  });
