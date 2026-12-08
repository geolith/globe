import { expect, test } from '@playwright/test';

// The owner's review (8 Dec 2026): on a 393×600 phone the chosen district ran
// under the sheet, because the camera fitted it while the sheet was still
// opening. The whole district's screen box must sit inside the part of the map
// nothing covers: below the top controls, above the sheet (phone), left of the
// area card (desktop).
const sizes = [
  { width: 393, height: 600 },
  { width: 393, height: 852 },
  { width: 390, height: 664 },
];

for (const size of sizes)
  test(`phone ${size.width}x${size.height}: the chosen district fits above the sheet`, async ({
    page,
  }, info) => {
    test.skip(info.project.name !== 'webkit-393', 'phone layout');
    await page.setViewportSize(size);
    await check(page);
  });

test('desktop: the chosen district fits left of the area card', async ({
  page,
}, info) => {
  test.skip(info.project.name === 'webkit-393', 'desktop layout');
  await check(page);
});

async function check(page: import('@playwright/test').Page): Promise<void> {
  await page.goto(
    '/shell?country=in&motion=reduce&districts=1&select=1&after=2500&tall=1',
  );
  await page
    .locator('[data-globe-status="ready"]')
    .waitFor({ timeout: 30_000 });
  await page.locator('.demo-panel').first().waitFor({ timeout: 15_000 });
  // The fit waits for the cover to hold still (≤ 1.5 s), then eases.
  await page.waitForTimeout(3_500);
  const got = await page.evaluate(() => {
    const map = (
      window as unknown as { __globeMap?: import('maplibre-gl').Map }
    ).__globeMap;
    if (!map) return null;
    const rect = (selector: string): DOMRect | null => {
      const box = document.querySelector(selector)?.getBoundingClientRect();
      return box && box.width > 0 && box.height > 0 ? box : null;
    };
    const canvas = map.getCanvas().getBoundingClientRect();
    const top = rect('.globe-shell-top');
    const sheet = rect('.v-map-panel.is-sheet');
    const card = rect('.globe-shell-card');
    const free = {
      top: top ? top.bottom : canvas.top,
      bottom: sheet ? sheet.top : canvas.bottom,
      left: canvas.left,
      right: card ? card.left : canvas.right,
    };
    const chosen = map.getStyle().layers.find((l) => l.id.endsWith('-chosen'));
    if (!chosen || !('source' in chosen)) return { free, box: null };
    const features = map.querySourceFeatures(chosen.source as string, {
      sourceLayer: (chosen as { 'source-layer'?: string })['source-layer'],
      filter: ['==', ['get', 'id'], 'demo-district'],
    });
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const walk = (c: unknown): void => {
      if (Array.isArray(c) && typeof c[0] === 'number') {
        const p = map.project([c[0] as number, c[1] as number]);
        minX = Math.min(minX, p.x + canvas.left);
        maxX = Math.max(maxX, p.x + canvas.left);
        minY = Math.min(minY, p.y + canvas.top);
        maxY = Math.max(maxY, p.y + canvas.top);
      } else if (Array.isArray(c)) c.forEach(walk);
    };
    for (const f of features)
      walk((f.geometry as { coordinates: unknown }).coordinates);
    return {
      free,
      box: Number.isFinite(minX)
        ? { left: minX, right: maxX, top: minY, bottom: maxY }
        : null,
    };
  });
  expect(got?.box, 'the chosen district has geometry on screen').not.toBeNull();
  const { free, box } = got!;
  expect(box!.top).toBeGreaterThanOrEqual(free.top - 1);
  expect(box!.bottom).toBeLessThanOrEqual(free.bottom + 1);
  expect(box!.left).toBeGreaterThanOrEqual(free.left - 1);
  expect(box!.right).toBeLessThanOrEqual(free.right + 1);
}
