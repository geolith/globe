import { expect, test } from '@playwright/test';

// The open sheet's drag handle draws a 4 px bar in a 19 px button; a finger
// gets 44 px of it, and the close button keeps its own 44 px.
test('the sheet handle takes a touch 44 px down, not on the close', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'webkit-393', 'a phone layout');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shell?country=in&scheme=light');
  const peek = page.locator('.v-map-panel-peek');
  await expect(peek).toBeVisible({ timeout: 40_000 });
  await peek.click({ position: { x: 195, y: 8 } });
  const handle = page.locator('.v-map-panel-handle-button');
  await expect(handle).toBeVisible();

  const hits = await page.evaluate(() => {
    const top = document
      .querySelector('.v-map-panel-handle-button')!
      .getBoundingClientRect().top;
    const at = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest('button')?.className ?? '';
    const close = document
      .querySelector('.v-map-panel-close')!
      .getBoundingClientRect();
    return {
      first: at(195, top + 1),
      last: at(195, top + 43),
      under: at(195, top + 46),
      closeTop: at(close.x + close.width / 2, close.y + 1),
    };
  });
  expect(hits.first).toContain('v-map-panel-handle-button');
  expect(hits.last).toContain('v-map-panel-handle-button');
  expect(hits.under).not.toContain('v-map-panel-handle-button');
  expect(hits.closeTop).toContain('v-map-panel-close');
});
