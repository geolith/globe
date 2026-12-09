import { expect, test } from '@playwright/test';

// One tab style for every choice of a few (the public page's, 9 Dec 2026: the
// owner called the boxed, filled style "extremely bad"): equal segments 44 px
// tall, the text centred, the chosen one in full contrast with a 2 px accent
// rule across its whole segment, the rest muted; no box, no fill, no
// separators. Both themes, desktop and phone.

for (const scheme of ['light', 'dark'] as const)
  test(`segmented choices use the tab style (${scheme})`, async ({ page }) => {
    await page.goto(`/shell?country=in&scheme=${scheme}&seg=1`);
    await page
      .locator('[data-fixture-seg]')
      .first()
      .waitFor({ timeout: 30_000 });
    await page.locator('[data-fixture-seg]').first().scrollIntoViewIfNeeded();
    const groups = page.locator('[data-fixture-seg] .wb-seg');
    expect(await groups.count()).toBe(2);
    for (let g = 0; g < 2; g += 1) {
      const facts = await groups.nth(g).evaluate((group) => {
        const box = group.getBoundingClientRect();
        const style = getComputedStyle(group);
        const items = [...group.querySelectorAll<HTMLElement>('.wb-seg-item')];
        return {
          groupBorder: [
            style.borderTopWidth,
            style.borderLeftWidth,
            style.borderRightWidth,
          ],
          groupWidth: box.width,
          items: items.map((item) => {
            const r = item.getBoundingClientRect();
            const s = getComputedStyle(item);
            const range = document.createRange();
            range.selectNodeContents(item);
            const text = range.getBoundingClientRect();
            return {
              on: item.getAttribute('aria-checked') === 'true',
              width: r.width,
              height: r.height,
              textOffset: Math.abs(
                text.left + text.width / 2 - (r.left + r.width / 2),
              ),
              underline: s.borderBottomWidth,
              underlineColor: s.borderBottomColor,
              left: s.borderLeftWidth,
              background: s.backgroundColor,
              color: s.color,
              weight: Number(s.fontWeight),
              radius: s.borderTopLeftRadius,
              transform: s.textTransform,
            };
          }),
        };
      });
      expect(facts.groupBorder).toEqual(['0px', '0px', '0px']);
      const widths = facts.items.map((i) => i.width);
      expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
      expect(widths.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(
        facts.groupWidth - 1,
      );
      const on = facts.items.filter((i) => i.on);
      const off = facts.items.filter((i) => !i.on);
      expect(on).toHaveLength(1);
      for (const item of facts.items) {
        expect(item.height).toBeGreaterThanOrEqual(44);
        expect(item.textOffset, 'text centred').toBeLessThanOrEqual(1);
        expect(item.left, 'no separator').toBe('0px');
        expect(item.background, 'no fill').toBe('rgba(0, 0, 0, 0)');
        expect(item.radius).toBe('0px');
        expect(item.transform).toBe('none');
      }
      expect(on[0]!.underline).toBe('2px');
      expect(on[0]!.underlineColor).not.toBe('rgba(0, 0, 0, 0)');
      expect(on[0]!.weight).toBeGreaterThanOrEqual(600);
      for (const item of off) {
        expect(item.underlineColor).toBe('rgba(0, 0, 0, 0)');
        expect(item.color).not.toBe(on[0]!.color);
      }
    }
  });
