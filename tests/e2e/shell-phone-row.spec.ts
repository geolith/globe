import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// One rule for every host's phone (the owner, 8 Dec 2026): the map-control
// row (scale, credit pill, (i)) is one row of 28 px boxes on the legend
// strip's edges, 0.5rem above it, and the open sheet's header is 64 px: the
// handle 8 px under the top, the title row 8 px under the handle, one 44 px
// row with the title and the close on one centre, the first content 12 px
// under its rule. Both hold on v-maplibre 4.2, which lays the sheet out in
// the flow (#230), and nothing shifts while the page settles.

const SIZES = [
  [393, 600],
  [393, 852],
  [390, 664],
] as const;

async function open(page: Page, scheme: string): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __shift: number };
    w.__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as {
        value: number;
        hadRecentInput: boolean;
      }[])
        if (!entry.hadRecentInput) w.__shift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.goto(`/shell?country=in&scheme=${scheme}`);
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page.locator('.maplibregl-compact-show').waitFor({ timeout: 15_000 });
  // The phone's legend strip is drawn from the field's legend, a tick after
  // the field is ready; the row measured below includes it.
  await page.locator('.globe-legend-strip').waitFor({ timeout: 15_000 });
}

const near = (a: number, b: number, d = 1) => Math.abs(a - b) <= d;

for (const scheme of ['light', 'dark'] as const)
  for (const [width, height] of SIZES)
    test(`phone ${width}x${height} ${scheme}: control row and sheet header`, async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, 'a phone layout');
      await page.setViewportSize({ width, height });
      await open(page, scheme);

      const row = () =>
        page.evaluate(() => {
          const box = (q: string) => {
            const e = document.querySelector(q);
            const r = e?.getBoundingClientRect();
            return r && r.width > 0 ? r : null;
          };
          const strip = box('.globe-legend-strip')!;
          const scale = box('.maplibregl-ctrl-scale')!;
          const i = box('.maplibregl-ctrl-attrib')!;
          const pill = box(
            '.maplibregl-compact-show .maplibregl-ctrl-attrib-inner',
          );
          const mid = (r: DOMRect) => r.top + r.height / 2;
          return {
            strip: {
              left: strip.left,
              right: strip.right,
              top: strip.top,
              h: strip.height,
            },
            scale: {
              left: scale.left,
              h: scale.height,
              mid: mid(scale),
              bottom: scale.bottom,
            },
            i: { left: i.left, right: i.right, h: i.height, mid: mid(i) },
            pill: pill && { h: pill.height, mid: mid(pill), right: pill.right },
          };
        });

      const check = (r: Awaited<ReturnType<typeof row>>, open: boolean) => {
        expect(
          near(r.scale.left, r.strip.left),
          'scale on the strip left',
        ).toBe(true);
        expect(near(r.i.right, r.strip.right), '(i) on the strip right').toBe(
          true,
        );
        const heights = [r.scale.h, r.i.h, r.strip.h];
        const mids = [r.scale.mid, r.i.mid];
        if (open) {
          expect(r.pill, 'the pill is open').not.toBeNull();
          heights.push(r.pill!.h);
          // 8 px off the (i): its 44 px touch area reaches 8 px past its box,
          // so a tap on the pill's last letters is the pill's.
          expect(
            r.i.left - r.pill!.right,
            'pill to (i) gap',
          ).toBeGreaterThanOrEqual(7.5);
          mids.push(r.pill!.mid);
        }
        expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(
          1,
        );
        expect(Math.max(...mids) - Math.min(...mids)).toBeLessThanOrEqual(1);
        expect(
          near(r.strip.top - r.scale.bottom, 8, 1),
          'the row 8 px above the strip',
        ).toBe(true);
      };
      const first = await row();
      check(first, true);
      // Collapsed: nothing moves.
      await page.waitForFunction(
        () => !document.querySelector('.maplibregl-compact-show'),
        null,
        { timeout: 12_000 },
      );
      const later = await row();
      check(later, false);
      expect(near(later.scale.left, first.scale.left, 0.5)).toBe(true);
      expect(near(later.scale.mid, first.scale.mid, 0.5)).toBe(true);

      // The open sheet's header.
      await page
        .locator('.v-map-panel-peek')
        .click({ position: { x: width / 2, y: 8 }, force: true });
      await page.locator('.v-map-panel.is-sheet').waitFor();
      await page.waitForTimeout(300);
      const head = await page.evaluate(() => {
        const sheet = document.querySelector('.v-map-panel.is-sheet')!;
        const r = (q: string) =>
          sheet.querySelector(q)!.getBoundingClientRect();
        const s = sheet.getBoundingClientRect();
        const bar = r('.v-map-panel-handle');
        const header = r('.v-map-panel-header');
        const title = r('.v-map-panel-title');
        const close = r('.v-map-panel-close');
        const body = sheet.querySelector('.v-map-panel-body')!;
        const first = body.firstElementChild!.getBoundingClientRect();
        return {
          aboveHandle: bar.top - s.top,
          bar: bar.height,
          handleToRow: header.top - bar.bottom,
          row: header.height,
          zone: header.bottom - s.top,
          titleMid: title.top + title.height / 2,
          closeMid: close.top + close.height / 2,
          titleLeft: title.left - s.left,
          closeRight: s.right - close.right,
          firstGap: first.top - header.bottom,
        };
      });
      expect(
        near(head.aboveHandle, 8),
        `handle ${head.aboveHandle} px under the top`,
      ).toBe(true);
      expect(head.bar).toBe(4);
      expect(
        near(head.handleToRow, 8),
        `title row ${head.handleToRow} px under the handle`,
      ).toBe(true);
      expect(near(head.row, 44), `title row ${head.row} px`).toBe(true);
      expect(head.zone, `header zone ${head.zone} px`).toBeLessThanOrEqual(
        64.5,
      );
      expect(near(head.titleMid, head.closeMid)).toBe(true);
      expect(near(head.titleLeft, 16)).toBe(true);
      expect(near(head.closeRight, 16)).toBe(true);
      expect(head.firstGap).toBeGreaterThanOrEqual(11.5);
      expect(head.firstGap).toBeLessThanOrEqual(16.5);

      const shift = await page.evaluate(
        () => (window as unknown as { __shift: number }).__shift,
      );
      expect(shift, `layout shift ${shift}`).toBeLessThan(0.01);
    });
