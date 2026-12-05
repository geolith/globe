import type { Map as MapLibreMap } from 'maplibre-gl';

/** The source layer the area tiles carry. */
export const AREA_SOURCE_LAYER = 'areas';

const AREA_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A district feature's own id.
 *
 * The MVT feature id is a tile-local integer; the area's UUID is the `id`
 * property. Reading the integer asks the API for "area=192", which is not an
 * area at all.
 */
export function areaIdOf(
  properties: Readonly<Record<string, unknown>> | null | undefined,
): string | null {
  const id = properties?.['id'];
  return typeof id === 'string' && AREA_ID.test(id) ? id : null;
}

/** The two layers a district source needs: a hit area and its outline. */
export interface DistrictLayerIds {
  readonly sourceId: string;
  readonly fill: string;
  readonly line: string;
}

/** The page's own scheme: the lines are ink on light and chalk on dark. */
export type GlobeScheme = 'light' | 'dark';

/**
 * Outline and wash colours per scheme. They are neutral on purpose: a district
 * line is a guide over the weather, never a second colour in the picture.
 */
const INK: Readonly<Record<GlobeScheme, string>> = {
  light: '28, 34, 40',
  dark: '236, 238, 232',
};

/**
 * Adds a country's area source and its two layers, once per style.
 *
 * The outline is a hairline that is absent at the world view, a whisper at a
 * country view (3 000 counties would otherwise be a net over the weather) and
 * a clear guide from the state level. The fill carries no colour of its own: it
 * is the click target, and it washes faintly under the pointer or on the chosen
 * district. Both sit before `beforeId`, so the basemap's labels stay on top.
 */
export function addDistrictLayers(
  map: MapLibreMap,
  country: string,
  url: string,
  scheme: GlobeScheme = 'light',
  beforeId?: string,
): DistrictLayerIds {
  const sourceId = `globe-districts-${country}`;
  const fill = `${sourceId}-fill`;
  const line = `${sourceId}-line`;
  const ink = INK[scheme];
  if (!map.getSource(sourceId)) {
    map.addSource(sourceId, {
      type: 'vector',
      tiles: [url],
      minzoom: 0,
      maxzoom: 9,
      // Feature state (hover, chosen) needs the area's own UUID as its id.
      promoteId: 'id',
    });
  }
  if (!map.getLayer(fill)) {
    map.addLayer(
      {
        id: fill,
        type: 'fill',
        source: sourceId,
        'source-layer': AREA_SOURCE_LAYER,
        paint: {
          'fill-color': `rgb(${ink})`,
          'fill-opacity': [
            'case',
            ['boolean', ['feature-state', 'chosen'], false],
            0.16,
            ['boolean', ['feature-state', 'hover'], false],
            0.08,
            0.004,
          ],
        },
      },
      beforeId,
    );
  }
  if (!map.getLayer(line)) {
    map.addLayer(
      {
        id: line,
        type: 'line',
        source: sourceId,
        'source-layer': AREA_SOURCE_LAYER,
        paint: {
          'line-color': `rgb(${ink})`,
          'line-width': ['interpolate', ['linear'], ['zoom'], 3, 0.3, 7, 0.8],
          'line-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            2.6,
            0,
            3.4,
            0.1,
            5,
            0.26,
            7,
            0.5,
          ],
        },
      },
      beforeId,
    );
  }
  return { sourceId, fill, line };
}

/** Removes a country's district layers and source, when they are there. */
export function removeDistrictLayers(map: MapLibreMap, country: string): void {
  const sourceId = `globe-districts-${country}`;
  for (const id of [`${sourceId}-line`, `${sourceId}-fill`]) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  if (map.getSource(sourceId)) map.removeSource(sourceId);
}

/** The pointer and click behaviour of a district fill. */
export interface DistrictHandlers {
  onSelect: (areaId: string) => void;
}

/**
 * Reports a district click by the area's own UUID, shows a pointer over a
 * district, washes the district under the pointer, and keeps the chosen one
 * marked. Returns a function that undoes every binding.
 */
export function bindDistrictClicks(
  map: MapLibreMap,
  fill: string,
  onSelect: (areaId: string) => void,
): () => void {
  const sourceId = fill.replace(/-fill$/, '');
  let hovered: string | null = null;
  let chosen: string | null = null;
  const mark = (id: string | null, key: 'hover' | 'chosen', on: boolean) => {
    if (id === null) return;
    map.setFeatureState(
      { source: sourceId, sourceLayer: AREA_SOURCE_LAYER, id },
      { [key]: on },
    );
  };
  const click = (event: {
    features?: readonly { properties?: Record<string, unknown> | null }[];
  }): void => {
    const id = areaIdOf(event.features?.[0]?.properties ?? null);
    if (id === null) return;
    mark(chosen, 'chosen', false);
    chosen = id;
    mark(chosen, 'chosen', true);
    onSelect(id);
  };
  const move = (event: {
    features?: readonly { properties?: Record<string, unknown> | null }[];
  }): void => {
    map.getCanvas().style.cursor = 'pointer';
    const id = areaIdOf(event.features?.[0]?.properties ?? null);
    if (id === hovered) return;
    mark(hovered, 'hover', false);
    hovered = id;
    mark(hovered, 'hover', true);
  };
  const leave = (): void => {
    map.getCanvas().style.cursor = '';
    mark(hovered, 'hover', false);
    hovered = null;
  };
  map.on('click', fill, click);
  map.on('mousemove', fill, move);
  map.on('mouseleave', fill, leave);
  return () => {
    map.off('click', fill, click);
    map.off('mousemove', fill, move);
    map.off('mouseleave', fill, leave);
  };
}
