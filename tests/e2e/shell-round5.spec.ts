import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The owner's fifth review, as checks that fail on 0.3.6.
const ready = (page: Page) =>
  page.locator('[data-globe-status="ready"]').waitFor({ timeout: 30_000 });

test('desktop: the country search opens on top of the panel', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'webkit-393', 'desktop layout');
  await page.goto('/shell?country=in');
  await ready(page);
  await page.locator('.globe-shell-place button').first().click();
  const field = page.locator('.globe-shell-place input').first();
  await field.waitFor({ timeout: 5000 });
  await field.fill('in');
  const hits = await page.evaluate(() => {
    const at = (el: Element | null) => {
      if (!el) return false;
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2,
      );
      return !!hit && (el === hit || el.contains(hit));
    };
    const input = document.querySelector('.globe-shell-place input');
    const options = [
      ...document.querySelectorAll('.globe-shell-place [role="option"]'),
    ].slice(0, 3);
    return {
      input: at(input),
      options: options.map(at),
      count: options.length,
    };
  });
  expect(hits.input).toBe(true);
  expect(hits.count).toBeGreaterThan(0);
  expect(hits.options.every(Boolean)).toBe(true);
});

for (const size of [
  { width: 393, height: 852 },
  { width: 390, height: 664 },
])
  test(`phone ${size.width}x${size.height}: the three topics in one tap, map at least 60 %`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'webkit-393', 'phone layout');
    await page.setViewportSize(size);
    await page.goto('/shell?country=in');
    await ready(page);
    const chips = page.locator('[data-globe-peek-topics] button');
    await expect(chips).toHaveCount(3);
    for (const chip of await chips.all()) {
      const box = (await chip.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.width).toBeGreaterThanOrEqual(44);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    }
    const before = await page
      .locator('[data-globe-shell]')
      .getAttribute('data-globe-layer');
    await chips.nth(2).click();
    await expect(page.locator('[data-globe-shell]')).not.toHaveAttribute(
      'data-globe-layer',
      before ?? '',
    );
    // The sheet stayed closed: one tap, no sheet.
    await expect(page.locator('.v-map-panel.is-sheet.is-open')).toHaveCount(0);
    const map = (await page.locator('canvas.maplibregl-canvas').boundingBox())!;
    expect(map.height / size.height).toBeGreaterThanOrEqual(0.6);
  });

test('desktop: a long area card ends above the bottom-right controls and scrolls', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'webkit-393', 'desktop layout');
  await page.goto('/shell?country=in&select=1&after=1500&tall=1');
  await ready(page);
  const card = page.locator('.globe-shell-card');
  await card.waitFor({ timeout: 15_000 });
  const got = await page.evaluate(() => {
    const c = document.querySelector('.globe-shell-card')!;
    const br = document.querySelector('.maplibregl-ctrl-bottom-right')!;
    const cr = c.getBoundingClientRect();
    const controls = [...br.querySelectorAll('.maplibregl-ctrl')].map((e) =>
      e.getBoundingClientRect(),
    );
    const top = Math.min(...controls.map((r) => r.top));
    return { bottom: cr.bottom, top, scrolls: c.scrollHeight > c.clientHeight };
  });
  expect(got.bottom).toBeLessThanOrEqual(got.top - 4);
  expect(got.scrolls).toBe(true);
});

test('no text in the shell under 12 px', async ({ page }) => {
  await page.goto('/shell?country=in');
  await ready(page);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('[data-globe-shell] *')]
      .filter((el) => {
        if ((el as HTMLElement).offsetParent === null) return false;
        const own = [...el.childNodes].some(
          (n) => n.nodeType === 3 && (n.textContent ?? '').trim() !== '',
        );
        return own && parseFloat(getComputedStyle(el).fontSize) < 12;
      })
      .map(
        (el) =>
          `${el.className.toString().slice(0, 40)} ${getComputedStyle(el).fontSize}`,
      ),
  );
  expect(small).toEqual([]);
});
