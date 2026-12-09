import { expect, test } from '@playwright/test';

// The sheet's grip is the way into the controls on a phone, so its target is
// 44 px tall even though the bar it draws stays 4 px (9 Dec 2026). The extra
// height grows out of the layout, so the row under it has not moved.

test('the sheet grip is a 44 px target with a 4 px bar', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'webkit-393', 'a phone layout');
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('/experience?immersive=1&country=in&scheme=light');
  await expect(page.locator('[data-globe-experience]')).toHaveAttribute(
    'data-globe-state',
    'ready',
    { timeout: 40_000 },
  );
  await page.waitForTimeout(900);

  const grip = page.locator('.globe-sheet-grip');
  const sheet = page.locator('[data-globe-sheet]');
  await expect(grip).toBeVisible();

  const box = (await grip.boundingBox())!;
  expect(box.height, 'the target is at least 44 px').toBeGreaterThanOrEqual(44);

  // The visible bar is unchanged: 40 x 4, centred in the target.
  const bar = (await page.locator('.globe-sheet-grip span').boundingBox())!;
  expect(bar.height).toBeLessThanOrEqual(4.5);
  expect(bar.width).toBeGreaterThanOrEqual(39);
  expect(
    Math.abs(bar.y + bar.height / 2 - (box.y + box.height / 2)),
    'the bar stays on the target centre',
  ).toBeLessThanOrEqual(1);

  // The row under the grip has not been pushed down by the bigger target.
  const head = await page.evaluate(() => {
    const s = document
      .querySelector('[data-globe-sheet]')!
      .getBoundingClientRect();
    const row = document
      .querySelector('.globe-sheet-row')!
      .getBoundingClientRect();
    return { sheetTop: s.top, rowTop: row.top };
  });
  expect(head.rowTop - head.sheetTop).toBeLessThanOrEqual(21);

  // A tap near the top of the target — above the drawn bar — opens the sheet.
  await grip.click({ position: { x: box.width / 2, y: 2 } });
  await expect(sheet).toHaveAttribute('data-detent', 'half');
});
