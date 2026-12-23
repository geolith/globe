import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

// The map names its sources on the map itself. OSMF Attribution Guidelines:
// the reader must not have to interact to see the attribution; it may collapse
// after five seconds or on the first map interaction, and must stay findable
// (the (i) button). So: open on load, legible, collapsed by 6 s, at once on a
// drag, reopened by its button, and never a layout shift or a covered control.
// On the map: one short line. Behind "Credits": the host's full list.
const ON_MAP = '© OpenStreetMap · Credits';
const CREDITS = ['© OpenStreetMap contributors', 'NOAA · ECMWF (CC BY 4.0)'];

async function open(page: Page, scheme: string): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as { __shift: number }).__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as {
        value: number;
        hadRecentInput: boolean;
      }[])
        if (!entry.hadRecentInput)
          (window as unknown as { __shift: number }).__shift += entry.value;
    }).observe({ type: 'layout-shift', buffered: true });
    // When the credit first opened (the 5 s count starts there, not at ready).
    new MutationObserver((_, observer) => {
      if (document.querySelector('.maplibregl-compact-show')) {
        (window as unknown as { __opened: number }).__opened =
          performance.now();
        observer.disconnect();
      }
    }).observe(document, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class'],
    });
  });
  await page.goto(`/shell?country=in&scheme=${scheme}`);
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
}

const credit = (page: Page) => page.locator('.maplibregl-ctrl-attrib').first();
const inner = (page: Page) =>
  page.locator('.maplibregl-ctrl-attrib-inner').first();

for (const scheme of ['light', 'dark'] as const)
  for (const short of [false, true]) {
    test(`the credit is open on load, legible, and collapses by 6 s (${scheme}${short ? ', 393x600' : ''})`, async ({
      page,
      isMobile,
    }) => {
      test.skip(short && !isMobile, 'the short screen is a phone size');
      // The owner's iPhone with Safari's two toolbars: 393×600.
      if (short) await page.setViewportSize({ width: 393, height: 600 });
      await open(page, scheme);
      await page.waitForTimeout(1000);
      // Open without any interaction (a credit created closed fails here).
      await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
      await expect(inner(page)).toBeVisible();
      const text = ((await inner(page).textContent()) ?? '').trim();
      expect(text).toBe(ON_MAP);
      await expect(
        inner(page).locator(
          'a[href="https://www.openstreetmap.org/copyright"]',
        ),
      ).toHaveText('© OpenStreetMap');
      const look = await inner(page).evaluate((el) => {
        const s = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        const map = document
          .querySelector('canvas.maplibregl-canvas')!
          .getBoundingClientRect();
        return {
          size: Number.parseFloat(s.fontSize),
          h: box.height,
          share: (box.width * box.height) / (map.width * map.height),
        };
      });
      expect(look.size).toBeGreaterThanOrEqual(12);
      // One thin line, under 3 % of the map (owner, 7 Dec 2026).
      expect(look.h).toBeLessThanOrEqual(28);
      expect(look.share).toBeLessThan(0.03);
      // Over the map, never over a control or the phone's legend strip and peek.
      const covered = await page.evaluate(() => {
        const a = document
          .querySelector('.maplibregl-ctrl-attrib-inner')!
          .getBoundingClientRect();
        const meets = (b: DOMRect) =>
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        return [
          ...document.querySelectorAll(
            '.globe-legend-strip, .v-map-panel-peek, .v-legend-control, .maplibregl-ctrl-group, .maplibregl-ctrl-scale',
          ),
        ]
          .filter((el) => (el as HTMLElement).offsetParent !== null)
          .filter((el) => meets(el.getBoundingClientRect()))
          .map((el) => el.className.toString().slice(0, 40));
      });
      expect(covered).toEqual([]);
      // Still open at 4 s from its opening, collapsed by 6 s, to its (i).
      const sinceOpen = await page.evaluate(
        () =>
          performance.now() -
          (window as unknown as { __opened: number }).__opened,
      );
      expect(sinceOpen).toBeLessThan(4000);
      await page.waitForTimeout(3900 - sinceOpen);
      await expect(credit(page)).toHaveClass(/maplibregl-compact-show/, {
        timeout: 50,
      });
      await page.waitForTimeout(2200);
      await expect(credit(page)).not.toHaveClass(/maplibregl-compact-show/);
      await expect(inner(page)).toBeHidden();
      await expect(
        page.locator('.maplibregl-ctrl-attrib-button'),
      ).toBeVisible();
      // No layout shift through open and collapse.
      const shift = await page.evaluate(
        () => (window as unknown as { __shift: number }).__shift,
      );
      expect(shift).toBeLessThan(0.01);
      // Its button opens it again: the same one-line pill.
      await page.locator('.maplibregl-ctrl-attrib-button').click();
      await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
      await expect(inner(page)).toBeVisible();
      expect(((await inner(page).textContent()) ?? '').trim()).toBe(ON_MAP);
      // "Credits" opens the host's own full list (the shell emits `credits`).
      await inner(page).locator('a[href="#credits"]').click();
      const list = page.locator('[data-fixture-credits]');
      await expect(list).toBeVisible();
      for (const line of CREDITS) await expect(list).toContainText(line);
    });
  }

// A finger: each link of the credit line has a 44 px touch area, over no other
// control; a mouse and the wide layout keep the plain 26 px links. The area is a
// pseudo-element, so it is probed by hit test, not by a box.
for (const [width, height] of [
  [402, 874],
  [360, 640],
] as const)
  test(`the credit links take a 44 px touch (${width}x${height})`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'a finger is a phone');
    await page.setViewportSize({ width, height });
    await open(page, 'light');
    await expect(inner(page)).toBeVisible();
    const found = await page.evaluate(() => {
      const others = [
        '.globe-legend-strip',
        '.v-map-panel-peek',
        '.v-legend-control',
        '.maplibregl-ctrl-group',
        '.maplibregl-ctrl-scale',
        '.maplibregl-ctrl-attrib-button',
      ]
        .flatMap((q) => [...document.querySelectorAll(q)])
        .filter((el) => (el as HTMLElement).offsetParent !== null)
        .map((el) => el.getBoundingClientRect());
      return [
        ...document.querySelectorAll('.maplibregl-ctrl-attrib-inner a'),
      ].map((a) => {
        const r = a.getBoundingClientRect();
        const cx = r.x + r.width / 2;
        const cy = r.y + r.height / 2;
        // The run of 1 px steps, from the link's centre outwards, that still
        // answers to this link: the touch area, found by hit test.
        const run = (dx: number, dy: number) => {
          let n = 0;
          while (
            n < 60 &&
            document.elementFromPoint(cx + dx * (n + 1), cy + dy * (n + 1)) ===
              a
          )
            n += 1;
          return n;
        };
        const area = {
          left: cx - run(-1, 0),
          right: cx + run(1, 0),
          top: cy - run(0, -1),
          bottom: cy + run(0, 1),
        };
        const over = others.filter(
          (b) =>
            area.left < b.right &&
            b.left < area.right &&
            area.top < b.bottom &&
            b.top < area.bottom,
        ).length;
        return {
          text: a.textContent,
          h: r.height,
          areaW: area.right - area.left,
          areaH: area.bottom - area.top,
          over,
          inView:
            area.left >= 0 &&
            area.right <= innerWidth &&
            area.top >= 0 &&
            area.bottom <= innerHeight,
        };
      });
    });
    expect(found.length).toBe(2);
    for (const l of found) {
      expect(l.areaW, l.text ?? '').toBeGreaterThanOrEqual(44);
      expect(l.areaH, l.text ?? '').toBeGreaterThanOrEqual(44);
      expect(l.over, `${l.text} covers no other control`).toBe(0);
      expect(l.inView, `${l.text} stays in the window`).toBe(true);
    }
  });

test('a mouse and the wide layout keep the plain credit links', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'a finger gets the touch area');
  await open(page, 'light');
  await expect(inner(page)).toBeVisible();
  const links = await page.evaluate(() =>
    [...document.querySelectorAll('.maplibregl-ctrl-attrib-inner a')].map(
      (a) => ({
        h: a.getBoundingClientRect().height,
        after: getComputedStyle(a, '::after').content,
      }),
    ),
  );
  expect(links.length).toBe(2);
  for (const l of links) {
    expect(l.h).toBeLessThanOrEqual(28);
    expect(l.after).toBe('none');
  }
});

for (const scheme of ['light', 'dark'] as const) {
  test(`a drag on the map collapses the credit at once (${scheme})`, async ({
    page,
  }) => {
    await open(page, scheme);
    await page.waitForTimeout(800);
    await expect(credit(page)).toHaveClass(/maplibregl-compact-show/);
    const box = (await page.locator('canvas.maplibregl-canvas').boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 3;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 120, y + 40, { steps: 8 });
    await page.mouse.up();
    await expect(credit(page)).not.toHaveClass(/maplibregl-compact-show/, {
      timeout: 1000,
    });
  });
}

for (const scheme of ['light', 'dark'] as const)
  for (const height of [600, 852]) {
    test(`the peek row is one centred line (${scheme}, 393x${height})`, async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, 'the peek row is a phone row');
      await page.setViewportSize({ width: 393, height });
      await open(page, scheme);
      // The day and play buttons come with the days, after the globe is ready.
      await page.locator('[data-globe-peek-actions]').waitFor();
      const row = await page.evaluate(() => {
        const centre = (q: string) => {
          const e = document.querySelector(q);
          if (!e) return null;
          const range = document.createRange();
          range.selectNodeContents(e);
          const r =
            [...range.getClientRects()].find((x) => x.width > 0) ??
            e.getBoundingClientRect();
          // Hidden (the bar's title under topic chips): not on the row.
          if (r.width === 0) return null;
          return r.top + r.height / 2;
        };
        const peek = document.querySelector('.v-map-panel-peek')!;
        const box = peek.getBoundingClientRect();
        const line = peek
          .querySelector('.v-map-panel-peek-row')!
          .getBoundingClientRect();
        const handle = peek
          .querySelector('.v-map-panel-handle')!
          .getBoundingClientRect();
        const pad = Number.parseFloat(getComputedStyle(peek).paddingBottom);
        return {
          centres: [
            centre('.v-map-panel-peek .v-map-panel-title') ??
              centre('.globe-peek-chip[data-active]'),
            centre('.v-map-panel-peek .v-map-panel-peek-text'),
            centre('[data-globe-peek-actions] [data-globe-day-short]'),
            centre('[data-globe-peek-actions] [data-globe-play] svg'),
          ].filter((v): v is number => v !== null),
          row: line.top + line.height / 2,
          handleAbove: handle.bottom <= line.top + 0.5,
          below: box.bottom - pad - line.bottom,
        };
      });
      expect(row.centres.length).toBeGreaterThanOrEqual(3);
      expect(
        Math.max(...row.centres) - Math.min(...row.centres),
      ).toBeLessThanOrEqual(1);
      expect(Math.abs(row.centres[0]! - row.row)).toBeLessThanOrEqual(1);
      expect(row.handleAbove).toBe(true);
      expect(Math.abs(row.below)).toBeLessThanOrEqual(1);
    });
  }

for (const width of [393, 430]) {
  test(`the drawer's handle is in the middle, closed and open (${width} px)`, async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'the drawer is a phone part');
    await page.setViewportSize({ width, height: 852 });
    await open(page, 'light');
    // The day and play buttons come with the days, after the globe is ready.
    await page.locator('[data-globe-peek-actions]').waitFor();
    /** How far the middle of a handle stands from the middle of the screen. */
    const off = (drawer: string) =>
      page.locator(`${drawer} .v-map-panel-handle`).evaluate((handle) => {
        const box = handle.getBoundingClientRect();
        return Math.abs(
          box.left + box.width / 2 - document.documentElement.clientWidth / 2,
        );
      });
    // The row's text stops before the day and play buttons.
    const room = await page.evaluate(() => {
      const box = (query: string) =>
        document.querySelector(query)!.getBoundingClientRect();
      return (
        box('[data-globe-peek-actions]').left - box('.globe-peek-topic').right
      );
    });
    expect(room).toBeGreaterThanOrEqual(0);
    expect(await off('.v-map-panel-peek')).toBeLessThanOrEqual(0.5);
    await page.locator('.v-map-panel-peek .v-map-panel-handle').click();
    await page.locator('.v-map-panel.is-sheet').waitFor();
    expect(await off('.v-map-panel.is-sheet')).toBeLessThanOrEqual(0.5);
  });
}
