import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The place chip is one combobox (9 Dec 2026): a trigger the keyboard can
// reach, a search field the arrows drive, Enter to choose, Escape from anywhere
// inside it, a click outside to dismiss, and the focus back on the chip. The
// listbox names each option itself; no option nests a second button.

async function ready(page: Page): Promise<void> {
  await page.goto('/shell?country=in');
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
}

test('the country chip is a combobox the keyboard drives end to end', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'chromium-1440', 'a desktop chip');
  await ready(page);
  const chip = page.locator('.globe-chip').first();
  const pop = page.locator('.globe-country-pop');
  const search = page.locator('.globe-country-search');
  await expect(chip).toBeVisible();

  // A Tab reaches the trigger: it is not removed from the tab order.
  expect(await chip.getAttribute('tabindex')).toBe('0');

  await chip.focus();
  await page.keyboard.press('Enter');
  await expect(pop).toBeVisible();
  await expect(search).toBeFocused();

  // The listbox's options are the options, not buttons inside them.
  await page.keyboard.type('germ');
  await expect(pop.getByRole('option')).toHaveCount(1);
  await expect(pop.getByRole('option')).toHaveAccessibleName(/Germany/);
  await expect(pop.locator('li[role="option"] button')).toHaveCount(0);

  // Arrow keys move the highlight, Enter chooses the highlighted country.
  await page.keyboard.press('ArrowDown');
  const highlighted = await search.getAttribute('aria-activedescendant');
  expect(highlighted, 'the arrow keys highlight an option').not.toBeNull();
  await page.keyboard.press('Enter');
  await expect(pop).toHaveCount(0);
  await expect(chip).toContainText('Germany');
  await expect(chip, 'the focus comes back to the chip').toBeFocused();

  // Escape, pressed in the search field, closes it and keeps the focus.
  await page.keyboard.press('Enter');
  await expect(pop).toBeVisible();
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pop).toHaveCount(0);
  await expect(chip).toBeFocused();

  // A pointer press anywhere outside dismisses it; the focus stays where the
  // pointer went, as it does in every popover.
  await page.keyboard.press('Enter');
  await expect(pop).toBeVisible();
  await page.mouse.click(1100, 600);
  await expect(pop).toHaveCount(0);
  await expect(chip).not.toBeFocused();
});
