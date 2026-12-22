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

    // What is painted, read from the pixels (owner, 22 Dec 2026: the eye-off
    // had no lower lid, with every shape inside the viewBox). Each toggle is
    // cropped at 4x; the ink is every pixel that differs from the crop's
    // corner. The eye (on) and the eye-off must be the same width and height,
    // clear of the button's edge, and the eye-off's lower lid must be as low
    // as the eye's.
    const sized = await page.context().newPage();
    const read = async (index: number) => {
      const toggle = list.locator('.v-layer-group-toggle').nth(index);
      const png = await toggle.screenshot({ scale: 'device' });
      return sized.evaluate(async (b64) => {
        const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
        const bitmap = await createImageBitmap(new Blob([bytes]));
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(bitmap, 0, 0);
        const { data, width, height } = ctx.getImageData(
          0,
          0,
          bitmap.width,
          bitmap.height,
        );
        const at = (x: number, y: number) => (y * width + x) * 4;
        const base = [data[0], data[1], data[2]];
        const differs = (x: number, y: number) =>
          [0, 1, 2].some(
            (k) => Math.abs((data[at(x, y) + k] ?? 0) - (base[k] ?? 0)) > 40,
          );
        let minX = width;
        let minY = height;
        let maxX = -1;
        let maxY = -1;
        // The lowest ink in the middle fifth of the columns: the lower lid
        // (the pupil ends above it, the slash is not in these columns' low end).
        let lowCentre = -1;
        for (let y = 0; y < height; y += 1)
          for (let x = 0; x < width; x += 1)
            if (differs(x, y)) {
              minX = Math.min(minX, x);
              minY = Math.min(minY, y);
              maxX = Math.max(maxX, x);
              maxY = Math.max(maxY, y);
              if (x >= width * 0.4 && x <= width * 0.6)
                lowCentre = Math.max(lowCentre, y);
            }
        return { width, height, minX, minY, maxX, maxY, lowCentre };
      }, png.toString('base64'));
    };
    // A row's own eye on (the row that is on) and one that is off.
    const states = await list
      .locator('.v-layer-group-toggle')
      .evaluateAll((all) =>
        all.map((el) => el.getAttribute('aria-pressed') === 'true'),
      );
    const on = states.findIndex((v) => v);
    const off = states.findIndex((v) => !v);
    expect(on).toBeGreaterThanOrEqual(0);
    expect(off).toBeGreaterThanOrEqual(0);
    await sized.goto('about:blank');
    const eyeOn = await read(on);
    const eyeOff = await read(off);
    for (const eye of [eyeOn, eyeOff]) {
      const scale = 2;
      expect(eye.minX).toBeGreaterThanOrEqual(scale);
      expect(eye.minY).toBeGreaterThanOrEqual(scale);
      expect(eye.width - 1 - eye.maxX).toBeGreaterThanOrEqual(scale);
      expect(eye.height - 1 - eye.maxY).toBeGreaterThanOrEqual(scale);
    }
    expect(
      Math.abs(eyeOn.maxX - eyeOn.minX - (eyeOff.maxX - eyeOff.minX)),
    ).toBeLessThanOrEqual(2);
    expect(
      Math.abs(eyeOn.maxY - eyeOn.minY - (eyeOff.maxY - eyeOff.minY)),
    ).toBeLessThanOrEqual(2);
    // The lower lid is as low in the eye-off as in the eye (within one device
    // pixel): the library's eye-off ended its lid 1.3 px higher, at the pupil.
    expect(Math.abs(eyeOn.lowCentre - eyeOff.lowCentre)).toBeLessThanOrEqual(1);
    await sized.close();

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
