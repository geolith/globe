import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The four shell fixes the console and the public page share (7 Dec 2026):
// the day caption is day-first everywhere, play sits in the phone's peek row,
// a chosen district stays in the free part of the map (above a phone sheet),
// and the time control's thumb and track wear the tokens (no white on dark).

async function open(page: Page, query: string): Promise<void> {
  await page.goto(`/shell?country=in&motion=reduce${query}`);
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page.waitForTimeout(800);
}

test('the day caption is day-first in the time control', async ({ page }) => {
  await open(page, '');
  const label = page.locator('.v-time-control-label').first();
  if (await label.isVisible())
    await expect(label).toHaveText(/^\w{3} \d{1,2} \w{3}$/);
  const ticks = await page.locator('.v-time-control-tick').allTextContents();
  for (const tick of ticks) expect(tick).toMatch(/^\w{3} \d{1,2} \w{3}$/);
});

test('a phone plays the days from the peek row, in one tap', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'webkit-393', 'phone layout');
  await open(page, '');
  const play = page.locator('[data-globe-peek-actions] [data-globe-play]');
  await expect(play).toBeVisible();
  const box = await play.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(44);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  const day = page.locator('[data-globe-peek-actions] [data-globe-day-short]');
  const first = await day.textContent();
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() => day.textContent(), { timeout: 8_000 })
    .not.toBe(first);
  await play.click();
  // The day opens the sheet with the time control in one tap.
  await day.click();
  await expect(
    page.locator('.v-map-panel.is-sheet .v-time-control-slider'),
  ).toBeVisible();
});

test('a chosen district stays in the part of the map nothing covers', async ({
  page,
}, info) => {
  await open(page, '&districts=1&select=1&after=2500');
  await page.locator('.demo-panel').first().waitFor({ timeout: 15_000 });
  await page.waitForTimeout(2_000);
  const seen = await page.evaluate(() => {
    const canvas = document
      .querySelector('.maplibregl-canvas')
      ?.getBoundingClientRect();
    const sheet = document
      .querySelector('.v-map-panel.is-sheet')
      ?.getBoundingClientRect();
    const card = document
      .querySelector('.globe-shell-card')
      ?.getBoundingClientRect();
    const map = (
      window as unknown as { __globeMap?: import('maplibre-gl').Map }
    ).__globeMap;
    return {
      canvas: canvas && {
        top: canvas.top,
        bottom: canvas.bottom,
        right: canvas.right,
      },
      sheetTop: sheet?.top ?? null,
      cardLeft: card?.left ?? null,
      zoom: map?.getZoom() ?? null,
      chosen:
        map?.getStyle().layers.some((layer) => layer.id.endsWith('-chosen')) ??
        false,
    };
  });
  expect(seen.chosen, 'a chosen-outline layer').toBe(true);
  expect(seen.zoom ?? 0).toBeGreaterThan(4);
  // The centre of the free part of the map shows the chosen outline: its
  // pixels are drawn there (a firm line around the area).
  const free =
    info.project.name === 'webkit-393'
      ? { top: seen.canvas?.top ?? 0, bottom: seen.sheetTop ?? 0 }
      : { top: seen.canvas?.top ?? 0, bottom: seen.canvas?.bottom ?? 0 };
  expect(free.bottom - free.top).toBeGreaterThan(100);
  const inside = await page.evaluate(
    ([top, bottom]) => {
      const map = (
        window as unknown as { __globeMap?: import('maplibre-gl').Map }
      ).__globeMap;
      if (!map) return 0;
      const canvas = map.getCanvas().getBoundingClientRect();
      const layer = map
        .getStyle()
        .layers.find((l) => l.id.endsWith('-chosen'))?.id;
      if (!layer) return 0;
      const box: [[number, number], [number, number]] = [
        [0, (top ?? 0) - canvas.top],
        [canvas.width, (bottom ?? 0) - canvas.top],
      ];
      return map
        .queryRenderedFeatures(box, { layers: [layer] })
        .filter((f) => f.state?.['chosen'] === true).length;
    },
    [free.top, free.bottom],
  );
  expect(inside, 'the chosen district is in the free part').toBeGreaterThan(0);
});

for (const scheme of ['dark', 'light'] as const) {
  test(`the time thumb and track wear the tokens (${scheme})`, async ({
    page,
  }, info) => {
    await open(page, `&scheme=${scheme}`);
    if (info.project.name === 'webkit-393') {
      await page
        .locator('[data-globe-peek-actions] [data-globe-day-short]')
        .click();
    }
    const slider = page.locator('.v-time-control-slider').first();
    await expect(slider).toBeVisible();
    // A pseudo-element's colours cannot be read in WebKit: the pixels can.
    const primary = await slider.evaluate((element) => {
      const probe = document.createElement('span');
      element.parentElement?.append(probe);
      probe.style.color = 'var(--color-primary)';
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const context = canvas.getContext('2d');
      if (context === null) return [0, 0, 0];
      context.fillStyle = getComputedStyle(probe).color;
      probe.remove();
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    });
    expect(await slider.evaluate((e) => getComputedStyle(e).appearance)).toBe(
      'none',
    );
    const shot = (await slider.screenshot()).toString('base64');
    const { thumb, white } = await page.evaluate(
      async ([data, p]) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        if (context === null) return { thumb: 0, white: 0 };
        context.drawImage(image, 0, 0);
        const px = context.getImageData(0, 0, image.width, image.height).data;
        let near = 0;
        let bright = 0;
        const [pr = 0, pg = 0, pb = 0] = p as number[];
        for (let i = 0; i < px.length; i += 4) {
          const r = px[i] ?? 0;
          const g = px[i + 1] ?? 0;
          const b = px[i + 2] ?? 0;
          if (Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb) < 40)
            near += 1;
          if (r > 245 && g > 245 && b > 245) bright += 1;
        }
        return { thumb: near, white: bright };
      },
      [shot, primary] as const,
    );
    expect(thumb, 'thumb pixels in the primary token').toBeGreaterThan(40);
    if (scheme === 'dark') expect(white, 'pure white pixels on dark').toBe(0);
  });
}
