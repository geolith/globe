import { expect, test } from '@playwright/test';

// A day step never reloads the map's style. The host here holds its style
// deep-reactive and re-renders on every day the shell reports, as a page
// does: Vue then hands the shell a new copy of the same style on every
// render, and the shell reloaded the map each time (setStyle with no diff):
// every label and outline vanished under the field and one frame went blank,
// on every day step (the owner's recording, 9 Dec 2026). On every animation
// frame while it plays: no style reload, the same layer order, the labels
// layer still visible.

for (const scheme of ['light', 'dark'] as const)
  test(`playing keeps the style and the layer order (${scheme})`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(`/shell?country=in&scheme=${scheme}&host=deep`);
    await page
      .locator('[data-globe-status="ready"]')
      .waitFor({ timeout: 30_000 });
    await page.waitForTimeout(3_000);
    await page.evaluate(() => {
      type M = Record<string, (...a: unknown[]) => unknown> & {
        on(n: string, f: () => void): void;
        getLayersOrder(): string[];
        getLayoutProperty(id: string, k: string): unknown;
      };
      const w = window as unknown as {
        __globeMap: M;
        __watch: {
          setStyle: number;
          styleLoad: number;
          frames: number;
          orders: string[];
          hidden: number;
        };
      };
      const map = w.__globeMap;
      const seen = {
        setStyle: 0,
        styleLoad: 0,
        frames: 0,
        orders: [] as string[],
        hidden: 0,
      };
      w.__watch = seen;
      const set = map['setStyle']!.bind(map);
      map['setStyle'] = (...a: unknown[]) => {
        seen.setStyle += 1;
        return set(...a);
      };
      map.on('style.load', () => (seen.styleLoad += 1));
      const tick = (): void => {
        seen.frames += 1;
        const order = map.getLayersOrder().join(' ');
        if (seen.orders.at(-1) !== order) seen.orders.push(order);
        if (map.getLayoutProperty('labels', 'visibility') === 'none')
          seen.hidden += 1;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const day = () => page.locator('[data-host-day]').textContent();
    const first = await day();
    await page
      .locator(isMobile ? '[data-globe-play]' : '.v-time-control-play')
      .first()
      .click();
    await page.waitForTimeout(6_000);
    const seen = await page.evaluate(
      () =>
        (
          window as unknown as {
            __watch: {
              setStyle: number;
              styleLoad: number;
              frames: number;
              orders: string[];
              hidden: number;
            };
          }
        ).__watch,
    );
    test.info().annotations.push({
      type: 'play',
      description: `${seen.frames} frames, setStyle ${seen.setStyle}, style.load ${seen.styleLoad}, orders ${seen.orders.length}`,
    });
    if (!isMobile) expect(await day(), 'the days moved').not.toBe(first);
    expect(seen.frames).toBeGreaterThan(100);
    expect(seen.setStyle, 'style reloads while playing').toBe(0);
    expect(seen.styleLoad).toBe(0);
    expect(seen.orders, 'one layer order on every frame').toHaveLength(1);
    expect(seen.orders[0]).toMatch(/globe-field.*labels/);
    expect(seen.hidden).toBe(0);
  });
