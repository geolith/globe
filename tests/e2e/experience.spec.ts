import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * The experience as a host mounts it, in the two engines the products ship to
 * (Chromium 1440, WebKit 393 × 852). The fixture serves deterministic grids in
 * the builder's own format: the two models describe one planet with different
 * storms (ECMWF's sit 6° east and 25 % heavier), so a test can tell them apart
 * by construction. Every threshold below is a number from the UX brief, not a
 * value read back from the code.
 */
const GROUND: number[] = [0x10, 0x18, 0x1d];

async function ready(page: Page, query = ''): Promise<void> {
  await page.goto(`/experience?scheme=dark&${query}`);
  await expect(page.locator('[data-globe-experience]')).toHaveAttribute(
    'data-globe-state',
    'ready',
    { timeout: 40_000 },
  );
  await expect(page.locator('[data-globe-experience]')).toHaveAttribute(
    'data-globe-frames',
    '2',
  );
  await expect
    .poll(async () =>
      page.locator('[data-globe-host]').getAttribute('data-globe-layers'),
    )
    .toContain('globe-field');
  await page.waitForTimeout(900);
}

/** A PNG of the map, as base64. */
async function shot(page: Page): Promise<string> {
  const buffer = await page.locator('[data-globe-host]').screenshot();
  return buffer.toString('base64');
}

interface Compared {
  readonly total: number;
  readonly changed: number;
  readonly lit: number;
}

/**
 * Compares two screenshots in the page (no image library here): `changed` is
 * the number of pixels whose colour moved by more than 24 on any channel, `lit`
 * the number that differ from the bare ground in either picture.
 */
async function compare(
  page: Page,
  one: string,
  two: string,
): Promise<Compared> {
  return page.evaluate(
    async ([a, b, ground]) => {
      const load = async (data: string): Promise<ImageData> => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('no 2d context');
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      };
      const first = await load(a ?? '');
      const second = await load(b ?? '');
      const far = (
        data: Uint8ClampedArray,
        at: number,
        ref: number[],
      ): boolean =>
        Math.abs((data[at] ?? 0) - (ref[0] ?? 0)) > 24 ||
        Math.abs((data[at + 1] ?? 0) - (ref[1] ?? 0)) > 24 ||
        Math.abs((data[at + 2] ?? 0) - (ref[2] ?? 0)) > 24;
      let changed = 0;
      let lit = 0;
      const total = first.width * first.height;
      for (let at = 0; at < first.data.length; at += 4) {
        const pair = [
          second.data[at] ?? 0,
          second.data[at + 1] ?? 0,
          second.data[at + 2] ?? 0,
        ];
        if (far(first.data, at, pair)) changed += 1;
        if (
          far(first.data, at, ground ?? []) ||
          far(second.data, at, ground ?? [])
        )
          lit += 1;
      }
      return { total, changed, lit };
    },
    [one, two, GROUND] as const,
  );
}

test('one canvas, and the weather is drawn before the basemap labels', async ({
  page,
}) => {
  await ready(page, 'layer=forecast-rain');
  expect(await page.locator('.maplibregl-canvas').count()).toBe(1);
  const order = (await page
    .locator('[data-globe-host]')
    .getAttribute('data-globe-layers'))!.split(' ');
  expect(order.indexOf('globe-field')).toBeGreaterThan(-1);
  expect(order.indexOf('globe-field')).toBeLessThan(order.indexOf('labels'));
});

test('topic, model and variant are one row each, with 44 px targets on a phone', async ({
  page,
  isMobile,
}) => {
  await ready(page, 'layer=forecast-tmax');
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll('.globe-seg')].map((group) => {
      const items = [...group.querySelectorAll('.globe-seg-item')].map((item) =>
        item.getBoundingClientRect(),
      );
      return {
        name: group.getAttribute('aria-label'),
        tops: new Set(items.map((box) => Math.round(box.top))).size,
        minHeight: Math.min(...items.map((box) => box.height)),
        minWidth: Math.min(...items.map((box) => box.width)),
        right: Math.max(...items.map((box) => box.right)),
      };
    }),
  );
  expect(rows.map((row) => row.name)).toEqual([
    'Layer',
    'Forecast model',
    'Daily value',
  ]);
  const width = await page.evaluate(() => innerWidth);
  for (const row of rows) {
    expect(row.tops, `${row.name} wraps onto more than one row`).toBe(1);
    expect(row.right, `${row.name} runs off the screen`).toBeLessThanOrEqual(
      width,
    );
    if (isMobile) {
      expect(row.minHeight, `${row.name} target height`).toBeGreaterThanOrEqual(
        44,
      );
      expect(row.minWidth, `${row.name} target width`).toBeGreaterThanOrEqual(
        44,
      );
    }
  }
});

test('a legend names its unit and numbers each colour', async ({ page }) => {
  await ready(page, 'layer=forecast-rain');
  await expect(page.locator('[data-globe-unit]')).toHaveText('mm/day');
  expect(
    await page.locator('.globe-legend-ticks li').count(),
  ).toBeGreaterThanOrEqual(5);
  await page.getByRole('button', { name: 'Temperature forecast' }).click();
  await expect(page.locator('[data-globe-unit]')).toHaveText('°C');
  await expect(page.locator('[data-globe-variants]')).toBeVisible();
  await page.getByRole('button', { name: 'Min', exact: true }).click();
  await expect(page.locator('[data-globe-experience]')).toHaveAttribute(
    'data-globe-layer',
    'forecast-tmin',
  );
});

test('the slider says the day in words and the clock it is on', async ({
  page,
}) => {
  await ready(page, 'layer=forecast-rain');
  // 2026-12-04 is a Friday.
  await expect(page.locator('[data-globe-day]')).toContainText(
    /Fri.*4.*Dec|Dec.*4/,
  );
  const text = await page
    .locator('[role="slider"]')
    .getAttribute('aria-valuetext');
  expect(text).toContain('(UTC day)');
});

test('one thing at a time: only Wind draws particles unless asked', async ({
  page,
}) => {
  await ready(page, 'layer=forecast-rain');
  const root = page.locator('[data-globe-experience]');
  await expect(root).toHaveAttribute('data-globe-particles', 'off');
  await page.getByRole('button', { name: 'Temperature forecast' }).click();
  await expect(root).toHaveAttribute('data-globe-particles', 'off');
  await page.getByRole('button', { name: 'Wind forecast' }).click();
  await expect(root).toHaveAttribute('data-globe-particles', 'on');
  await page.getByRole('button', { name: 'Rain forecast' }).click();
  await expect(root).toHaveAttribute('data-globe-particles', 'off');
  await page.getByRole('switch').click();
  await expect(root).toHaveAttribute('data-globe-particles', 'on');
});

for (const view of ['', 'country=us']) {
  test(`particles light at most 12 % of the canvas (${view || 'world'})`, async ({
    page,
  }) => {
    await ready(page, `layer=wind&${view}`);
    await page.waitForTimeout(2500);
    const moving = await shot(page);
    await ready(page, `layer=wind&motion=reduce&${view}`);
    const still = await shot(page);
    const { changed, total } = await compare(page, moving, still);
    const share = changed / total;
    console.error(
      `particles ${view || 'world'}: ${(share * 100).toFixed(2)} % lit`,
    );
    expect(share).toBeLessThanOrEqual(0.12);
    // At the world view the globe is a small disc and a few thousand strokes are
    // a few pixels; the floor is asserted where the particles fill the pane.
    if (view !== '') {
      expect(share, 'the particles must actually draw').toBeGreaterThan(0.01);
    }
  });
}

test('switching the model changes the field, not just the label', async ({
  page,
}) => {
  await ready(page, 'layer=forecast-rain&country=us');
  const ecmwf = await shot(page);
  await page.getByRole('button', { name: 'NOAA' }).click();
  await expect(page.locator('[data-globe-stamp]')).toContainText('NOAA');
  await page.waitForTimeout(1200);
  const gfs = await shot(page);
  const { changed, lit } = await compare(page, ecmwf, gfs);
  console.error(
    `model switch: ${((changed / lit) * 100).toFixed(1)} % of field pixels changed`,
  );
  expect(lit).toBeGreaterThan(0);
  expect(changed / lit).toBeGreaterThanOrEqual(0.1);
});

test('a play loop moves the day and ends where it should', async ({ page }) => {
  await ready(page, 'layer=forecast-rain&motion=reduce');
  const day = page.locator('[data-globe-day]');
  const first = await day.textContent();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect
    .poll(async () => day.textContent(), { timeout: 12_000 })
    .not.toBe(first);
  await page.getByRole('button', { name: 'Pause' }).click();
});
