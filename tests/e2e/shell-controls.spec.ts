import { expect, test } from '@playwright/test';

// Nothing may cover a map control: the centre of each visible control (zoom,
// scale, the legend) must hit the control itself, at both widths and themes.
for (const scheme of ['light', 'dark'] as const)
  for (const tall of [false, true]) {
    test(`every map control is reachable (${scheme}${tall ? ', long panel' : ''})`, async ({
      page,
    }) => {
      await page.goto(
        `/shell?country=in&scheme=${scheme}${tall ? '&tall=1' : ''}`,
      );
      await page
        .locator('[data-globe-status="ready"]')
        .waitFor({ timeout: 30_000 });
      await page.waitForTimeout(800);
      const covered = await page.evaluate(() => {
        const out: string[] = [];
        const controls = document.querySelectorAll(
          '.maplibregl-ctrl-top-left > *, .maplibregl-ctrl-top-right > *, .maplibregl-ctrl-bottom-left > *, .maplibregl-ctrl-bottom-right > *',
        );
        for (const el of controls) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          if (getComputedStyle(el).display === 'none') continue;
          const x = r.left + r.width / 2;
          const y = r.top + r.height / 2;
          const hit = document.elementFromPoint(x, y);
          if (!hit || !el.contains(hit))
            out.push(
              `${el.className} at ${Math.round(x)},${Math.round(y)} is under ${hit?.className ?? 'nothing'}`,
            );
        }
        return { out, count: controls.length };
      });
      expect(covered.count).toBeGreaterThan(0);
      expect(covered.out).toEqual([]);
    });
  }
