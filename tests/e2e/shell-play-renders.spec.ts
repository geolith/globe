import { expect, test } from '@playwright/test';

// While the time plays, the shell renders once per day on screen, not once
// per animation frame (audit GLOBE-1, 9 Dec 2026: the fractional position in
// the slot object re-rendered the whole shell about 60 times a second). The
// field still blends between days: the map reads the blend ref directly.

test('playing re-renders the shell per day, not per frame', async ({
  page,
  isMobile,
}) => {
  // The shell's own play button sits on the phone's bar.
  test.skip(!isMobile, 'the phone bar carries the play button');
  await page.goto('/shell?country=in&scheme=dark');
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_000);
  const count = () =>
    page.evaluate(
      () =>
        (window as unknown as { __shellRenders?: number }).__shellRenders ?? 0,
    );
  const days = () =>
    page.evaluate(
      () =>
        (window as unknown as { __shellDays?: number[] }).__shellDays?.length ??
        0,
    );
  const start = await count();
  const daysBefore = await days();
  await page.locator('[data-globe-play]').first().click();
  // A few days of play (a day is about a second at the shell's pace).
  await page.waitForTimeout(2_500);
  const renders = (await count()) - start;
  const changes = (await days()) - daysBefore;
  test.info().annotations.push({
    type: 'renders',
    description: `${renders} renders, ${changes} day changes`,
  });
  console.log(`play: ${renders} renders, ${changes} day changes in 2.5 s`);
  // One render per day shown, plus the play state and a few settling ones.
  expect(changes, 'the days moved').toBeGreaterThan(0);
  expect(
    renders,
    `${renders} renders for ${changes} day changes in 2.5 s of play`,
  ).toBeLessThanOrEqual(changes + 6);
});
