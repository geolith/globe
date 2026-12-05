import { expect, test } from '@playwright/test';

/**
 * The console's hosting shape, proven here before any host switches: SSR
 * markup first, a ClientOnly map, data before a sized pane. The deployed
 * regression was `data-globe-status="ready"` with 0 canvases, so these tests
 * assert the canvas and the map's own status, never the page's.
 */
test('the console shape mounts one map once its pane is laid out', async ({
  page,
}) => {
  const errors: string[] = [];
  const ignore = /ResizeObserver loop|Worker failed to load/;
  page.on('pageerror', (error) => {
    const text = String(error);
    if (!ignore.test(text)) errors.push(text.slice(0, 160));
  });
  page.on('console', (message) => {
    // The fixture serves no vector tiles, so MapLibre's worker chunk has
    // nothing to do; its 404 is harness noise, not the component's.
    if (message.type() !== 'error') return;
    // WebKit reports the observer's own relayout as a console error, and the
    // fixture has no tile worker; neither is the component's doing.
    const text = message.text();
    if (text.includes('Worker failed to load')) return;
    if (text.includes('ResizeObserver loop')) return;
    if (text.includes('Failed to load resource')) return;
    errors.push(message.text().slice(0, 160));
  });
  await page.goto('/');
  await expect
    .poll(() => page.locator('[data-console-host] canvas').count(), {
      timeout: 30_000,
    })
    .toBe(1);
  await expect(page.locator('[data-console-host]')).toHaveAttribute(
    'data-globe-status',
    'ready',
  );
  expect(errors).toEqual([]);
});

test('the component shape mounts one map and reports its own status', async ({
  page,
}) => {
  await page.goto('/');
  await expect
    .poll(() => page.locator('[data-component-canvas] canvas').count(), {
      timeout: 30_000,
    })
    .toBe(1);
  await expect(page.locator('[data-component-canvas]')).toHaveAttribute(
    'data-globe',
    'ready',
  );
});
