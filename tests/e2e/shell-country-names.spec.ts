import { expect, test } from '@playwright/test';
import type { Map as MapLibreMap } from 'maplibre-gl';

// The world view's country names (9 Dec 2026): the Protomaps country label
// reads `name:en` only, so a country is named in English when its tile
// carries `name:en` (the tiles builder writes it since 27 Nov 2026) and not
// at all when it does not; never in its local script. A country point with
// `name:en` is drawn at zoom 2; one with only a local name is not.

for (const scheme of ['light', 'dark'] as const)
  test(`a country is named in English at zoom 2, never in its local script (${scheme})`, async ({
    page,
  }) => {
    await page.goto(`/shell?country=in&scheme=${scheme}&countries=1`);
    await page
      .locator('[data-globe-shell][data-globe-status="ready"]')
      .first()
      .waitFor({ timeout: 60_000 });
    const drawn = await page.evaluate(async () => {
      const map = (window as unknown as { __globeMap?: MapLibreMap })
        .__globeMap;
      if (!map) return null;
      map.jumpTo({ center: [92, 28], zoom: 2 });
      await new Promise<void>((done) => {
        const check = (): void => {
          if (map.loaded() && map.areTilesLoaded()) done();
          else setTimeout(check, 200);
        };
        setTimeout(check, 500);
      });
      await new Promise((done) => setTimeout(done, 1500));
      return map
        .queryRenderedFeatures({ layers: ['places_country'] })
        .map((f) => ({
          name: String(f.properties['name']),
          en: f.properties['name:en'] as string | undefined,
        }));
    });
    expect(drawn, 'the fixture map').not.toBeNull();
    // China (with `name:en`) is drawn; India's point (a local name only) is not.
    expect(drawn!.map((d) => d.en)).toContain('China');
    expect(drawn!.every((d) => typeof d.en === 'string' && d.en !== '')).toBe(
      true,
    );
    expect(drawn!.map((d) => d.name)).not.toContain('भारत');
  });
