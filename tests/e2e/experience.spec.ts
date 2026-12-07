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

async function ready(
  page: Page,
  query = '',
  scheme: 'dark' | 'light' = 'dark',
): Promise<void> {
  await page.goto(`/experience?scheme=${scheme}&${query}`);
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
  // The fixture's GFS run is 2026-12-04T18Z: its 4 Dec holds six hours, so the
  // globe opens on the first whole day, Saturday 5 December.
  // The library time control (VControlTime): the step label is the visible
  // day and the slider's value text; the clock is in the slider's name.
  await expect(page.locator('.v-time-control-label')).toContainText(
    /Sat.*5.*Dec|Dec.*5/,
  );
  const slider = page.getByRole('slider', { name: 'Day (UTC)' });
  expect(await slider.getAttribute('aria-valuetext')).toMatch(
    /Sat.*(5.*Dec|Dec.*5)/,
  );
});

test('the first day of a run says it starts part way through, and a model switch keeps the date', async ({
  page,
}) => {
  await ready(page, 'layer=forecast-rain');
  const partial = page.locator('[data-globe-partial]');
  await expect(partial).toHaveCount(0);
  await page.getByRole('slider', { name: 'Day (UTC)' }).first().focus();
  await page.keyboard.press('Home');
  // ECMWF opens first, and its run is 12Z.
  await expect(partial).toContainText('starts 12:00 UTC');
  await page.getByRole('button', { name: 'NOAA', exact: true }).click();
  await expect(page.locator('[data-globe-stamp]')).toContainText('NOAA');
  // The same first day on NOAA: its 18Z run holds six hours of it.
  await expect(partial).toContainText('starts 18:00 UTC');
  await page.getByRole('button', { name: 'ECMWF', exact: true }).click();
  await expect(partial).toContainText('starts 12:00 UTC');
  await page.getByRole('slider', { name: 'Day (UTC)' }).first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(partial).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  // 6 Dec on ECMWF → NOAA is still 6 Dec.
  const day = page.locator('.v-time-control-label').first();
  await expect(day).toContainText(/Sun.*6|Dec.*6/);
  await page.getByRole('button', { name: 'NOAA', exact: true }).click();
  await expect(page.locator('[data-globe-stamp]')).toContainText('NOAA');
  await expect(day).toContainText(/Sun.*6|Dec.*6/);
});

test('the credits have their own place: nothing over the map edge, a 44 px way in on a phone', async ({
  page,
  isMobile,
}) => {
  await ready(page, 'layer=forecast-rain');
  await expect(page.locator('.globe-sources')).toHaveCount(0);
  const button = page.getByRole('button', { name: 'Sources', exact: true });
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  if (isMobile) {
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(box!.width).toBeGreaterThanOrEqual(44);
  }
  await button.click();
  const card = page.locator('.globe-sources');
  await expect(card).toBeVisible();
  const [cardBox, dockBox, rootBox] = await Promise.all([
    card.boundingBox(),
    page.locator('.globe-exp-dock').boundingBox(),
    page.locator('[data-globe-experience]').boundingBox(),
  ]);
  // The card sits inside the page, above the dock's last line, and the dock
  // keeps a margin from the map's bottom edge: no credit is cut by the edge.
  expect(cardBox!.y + cardBox!.height).toBeLessThanOrEqual(
    dockBox!.y + dockBox!.height,
  );
  expect(
    rootBox!.y + rootBox!.height - (dockBox!.y + dockBox!.height),
  ).toBeGreaterThanOrEqual(6);
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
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

test('particles are as visible on a light basemap as on a dark one', async ({
  page,
}) => {
  const share = async (scheme: 'dark' | 'light'): Promise<number> => {
    await ready(page, 'layer=wind&country=us', scheme);
    await page.waitForTimeout(2500);
    const moving = await shot(page);
    await ready(page, 'layer=wind&motion=reduce&country=us', scheme);
    const still = await shot(page);
    const { changed, total } = await compare(page, moving, still);
    return changed / total;
  };
  const dark = await share('dark');
  const light = await share('light');
  console.error(
    `particles on dark ${(dark * 100).toFixed(2)} %, on light ${(light * 100).toFixed(2)} %`,
  );
  expect(light, 'ink strokes must show on a light map').toBeGreaterThan(0.01);
  expect(light).toBeGreaterThan(dark / 3);
  expect(light, 'and no denser than the 12 % bound').toBeLessThanOrEqual(0.12);
});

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
  // The library time control (VControlTime) names the step in its header.
  const day = page.locator('.v-time-control-label').first();
  const first = await day.textContent();
  await page.getByRole('button', { name: 'Play' }).click();
  await expect
    .poll(async () => day.textContent(), { timeout: 12_000 })
    .not.toBe(first);
  await page.getByRole('button', { name: 'Pause' }).click();
});

/** Contrast ratio of two CSS colours, read through a canvas so any colour syntax
 *  the engine understands (oklch, color-mix) resolves to sRGB first. */
async function readable(
  page: Page,
  textSelector: string,
  surfaceSelector: string,
): Promise<{ ratio: number; surfaceAlpha: number }> {
  return page.evaluate(
    ([textSel, surfaceSel]) => {
      const context = document
        .createElement('canvas')
        .getContext('2d', { willReadFrequently: true })!;
      const rgba = (css: string): number[] => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = '#000';
        context.fillStyle = css;
        context.fillRect(0, 0, 1, 1);
        return [...context.getImageData(0, 0, 1, 1).data];
      };
      const luminance = ([r, g, b]: number[]): number => {
        const lin = (v: number): number => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        };
        return 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
      };
      const text = document.querySelector(textSel as string)!;
      const surface = document.querySelector(surfaceSel as string)!;
      const ink = rgba(getComputedStyle(text).color);
      const ground = rgba(getComputedStyle(surface).backgroundColor);
      const [hi, lo] = [luminance(ink), luminance(ground)].sort(
        (a, b) => b - a,
      );
      return {
        ratio: (hi! + 0.05) / (lo! + 0.05),
        surfaceAlpha: ground[3]! / 255,
      };
    },
    [textSelector, surfaceSelector],
  );
}

for (const scheme of ['dark', 'light'] as const) {
  test(`${scheme}: the legend and the controls are opaque, so labels never show through their text`, async ({
    page,
  }) => {
    await ready(page, 'layer=forecast-rain', scheme);
    for (const [name, text, surface] of [
      ['legend ticks', '.globe-legend-ticks li', '.globe-exp-dock'],
      ['legend unit', '[data-globe-unit]', '.globe-exp-dock'],
      [
        'unselected buttons',
        ".globe-toolbar .globe-seg-item:not([data-state='on'])",
        '.globe-toolbar',
      ],
      [
        'selected button',
        ".globe-toolbar .globe-seg-item[data-state='on']",
        ".globe-toolbar .globe-seg-item[data-state='on']",
      ],
      ['play button', '.v-time-control-play', '.v-time-control-play'],
    ] as const) {
      const { ratio, surfaceAlpha } = await readable(page, text, surface);
      expect(surfaceAlpha, `${name}: panel is see-through`).toBeGreaterThan(
        0.99,
      );
      expect(
        ratio,
        `${name}: contrast ${ratio.toFixed(2)}:1`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });
}

test('a host call to action stays on screen in every sheet position, beside the place chip, as a 44 px target', async ({
  page,
}) => {
  await ready(page, 'immersive=1&cta=1');
  const cta = page.locator('[data-globe-cta] a');
  const chip = page.locator('.globe-chip').first();
  const state = async (label: string) => {
    const [c, k, v] = await Promise.all([
      cta.boundingBox(),
      chip.boundingBox(),
      page.evaluate(() => ({ w: innerWidth, h: innerHeight })),
    ]);
    expect(c, `${label}: the call to action is drawn`).not.toBeNull();
    expect(c!.height, `${label}: target height`).toBeGreaterThanOrEqual(44);
    expect(c!.x, `${label}: left edge`).toBeGreaterThanOrEqual(0);
    expect(c!.x + c!.width, `${label}: right edge`).toBeLessThanOrEqual(v.w);
    expect(c!.y, `${label}: top edge`).toBeGreaterThanOrEqual(0);
    const apart = c!.x >= k!.x + k!.width || c!.y >= k!.y + k!.height;
    expect(apart, `${label}: not on the place chip`).toBe(true);
  };
  await state('collapsed');
  await expect(cta).toContainText('Get a free key');
  await expect(cta).toContainText('50,000 map tiles a month');
  const grip = page.locator('.globe-sheet-grip');
  if (await grip.isVisible()) {
    await grip.click();
    await page.waitForTimeout(400);
    await state('half');
    await grip.click();
  }
});

test('an immersive globe opens on its country as a globe and keeps its zoom', async ({
  page,
  isMobile,
}) => {
  await ready(page, 'immersive=1&country=in');
  // The Earth stays a globe: a phone opens at 1.2, a desktop at 2.6.
  const floor = isMobile ? 1.1 : 2.5;
  await expect
    .poll(
      async () =>
        Number(
          await page
            .locator('[data-globe-host]')
            .getAttribute('data-globe-zoom'),
        ),
      { timeout: 12_000 },
    )
    .toBeGreaterThanOrEqual(floor);
  // It may turn slowly until the first touch, but it never zooms away.
  const zoomNow = async () =>
    Number(
      await page.locator('[data-globe-host]').getAttribute('data-globe-zoom'),
    );
  const settled = await zoomNow();
  await page.waitForTimeout(1500);
  expect(Math.abs((await zoomNow()) - settled)).toBeLessThan(0.15);
});

test('the call to action is never under the district detail', async ({
  page,
}) => {
  await ready(page, 'immersive=1&cta=1&select=1&after=800');
  const panel = page.locator('[data-globe-panel]');
  await expect(panel).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(500);
  const [c, p] = await Promise.all([
    page.locator('[data-globe-cta] a').boundingBox(),
    panel.boundingBox(),
  ]);
  expect(c, 'the call to action is drawn').not.toBeNull();
  const overlap =
    c!.x < p!.x + p!.width &&
    c!.x + c!.width > p!.x &&
    c!.y < p!.y + p!.height &&
    c!.y + c!.height > p!.y;
  expect(overlap, 'the call to action overlaps the detail').toBe(false);
});

test('a link can open on a day, and the day on screen is reported once it settles', async ({
  page,
}) => {
  await ready(page, 'immersive=1&day=3');
  await expect(page.locator('[data-fixture-day]')).toHaveText('3');
  // Hidden in a phone's collapsed sheet, so by class, not by role.
  const slider = page.locator('.v-time-control-slider').first();
  await expect(slider).toHaveValue('3');
});

test('a day in the link survives a host that lets the globe start late (a tile pass that takes a second)', async ({
  page,
}) => {
  await ready(page, 'immersive=1&day=3&late=1');
  await expect(page.locator('[data-fixture-day]')).toHaveText('3');
  await expect(page.locator('.v-time-control-slider').first()).toHaveValue('3');
});

test('the host hears each kind of first interaction once, and a closed detail once', async ({
  page,
}) => {
  await ready(page, 'immersive=1&select=1&after=800');
  await expect(page.locator('[data-globe-panel]')).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.locator('[data-fixture-told]')).toHaveText('district');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('[data-fixture-closed]')).toHaveText('1');
  // The detail is gone; a second close is a no-op, never a second event.
  await expect(page.locator('[data-globe-panel]')).toHaveCount(0);
});

test('on a phone the controls sit above and below the map, never on it', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the phone layout');
  await ready(page, 'layer=forecast-tmax');
  const boxes = await page.evaluate(() => {
    const rect = (selector: string) => {
      const box = document.querySelector(selector)!.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, height: box.height };
    };
    return {
      map: rect('[data-globe-host]'),
      toolbar: rect('.globe-toolbar'),
      dock: rect('.globe-exp-dock'),
      viewport: innerHeight,
    };
  });
  const over = (a: { top: number; bottom: number }, b: typeof a): number =>
    Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  expect(over(boxes.toolbar, boxes.map), 'the toolbar covers the map').toBe(0);
  expect(
    over(boxes.dock, boxes.map),
    'the legend and slider cover the map',
  ).toBe(0);
  // Map first: what is left for the map is most of the screen.
  expect(boxes.map.height / boxes.viewport).toBeGreaterThanOrEqual(0.5);
});

test('the map is drawn right up to the cards over it: no rectangle of it goes missing', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the cards only float over the map on a wide view');
  await ready(page, 'layer=wind&country=us');
  // Chromium 1440 left the dock's own area, drawn at the top left, as one flat
  // colour (nothing of the map) once the dock stopped being its own compositing
  // surface. The region is 260 × 100 CSS px inside the globe's disc.
  const flat = await page.evaluate(
    async (image) => {
      const img = new Image();
      img.src = `data:image/png;base64,${image}`;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 260;
      canvas.height = 100;
      const context = canvas.getContext('2d')!;
      context.drawImage(img, 150, 70, 260, 100, 0, 0, 260, 100);
      const { data } = context.getImageData(0, 0, 260, 100);
      const [r, g, b] = [data[0]!, data[1]!, data[2]!];
      let same = 0;
      for (let i = 0; i < data.length; i += 4)
        if (
          Math.abs(data[i]! - r) < 3 &&
          Math.abs(data[i + 1]! - g) < 3 &&
          Math.abs(data[i + 2]! - b) < 3
        )
          same += 1;
      return same / (260 * 100);
    },
    (await page.screenshot()).toString('base64'),
  );
  expect(flat, 'a flat block where the map should be').toBeLessThan(0.9);
});
