import { expect, test } from '@playwright/test';

// On a phone an open area adds its detail on top of the sheet; the topic
// tabs, the day control and the legend stay (owner on his iPhone, 10 Dec 2026:
// with a district open, Wind left the sheet with a lone "Close" and no way back
// to another topic; tests/sheet-parts.test.ts guards the same rule). The area's
// title replaces the host's, and one close closes the area (the address-owning
// host hears `close`). A desktop keeps its panel.
test('a phone sheet keeps the topic choices under an open area, with one close', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'webkit-393', 'phone layout');
  await page.goto('/shell?country=in&select=1&after=1500');
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page
    .locator('.v-map-panel.is-sheet .demo-panel')
    .waitFor({ timeout: 15_000 });
  const sheet = page.locator('.v-map-panel.is-sheet');
  await expect(sheet.locator('[data-demo-detail-title]')).toHaveText(
    'Nashik, Maharashtra',
  );
  await expect(sheet.locator('.v-map-panel-title')).toHaveCount(0);
  await expect(sheet.locator('.globe-shell-controls')).toHaveCount(1);
  await expect(sheet.locator('.globe-shell-time')).toHaveCount(1);
  await expect(sheet.locator('.globe-shell-sheet-legend')).toHaveCount(1);
  // The sheet's own close (its head) closes the area; the host adds none.
  const close = sheet.locator('.v-map-panel-header .v-map-panel-close');
  await expect(close).toHaveCount(1);
  await close.click();
  await expect(sheet.locator('.demo-panel')).toHaveCount(0);
  // Back to the one-row bar: on a phone its topics are the one-tap chips (the
  // row's own label stays for screen readers under them).
  await expect(page.locator('[data-globe-peek-topics]')).toBeVisible();
  await expect(page.locator('[data-globe-collapsed-row]')).toHaveCount(1);
});

test('a desktop keeps the panel and shows the area in its card', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'webkit-393', 'desktop layout');
  await page.goto('/shell?country=in&select=1&after=1500');
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page.locator('.demo-panel').first().waitFor({ timeout: 15_000 });
  await expect(page.locator('.globe-shell-controls')).toHaveCount(1);
  await expect(page.locator('[data-demo-detail-title]')).toHaveCount(0);
});
