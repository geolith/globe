import type { Map as MapLibreMap } from 'maplibre-gl';
import { paletteFor } from './palette';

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

/** The two layers a district source needs: a fill that fades in, and its line. */
export interface DistrictLayerIds {
  readonly sourceId: string;
  readonly fill: string;
  readonly line: string;
}

/**
 * Adds a country's area source and its two layers, once per style. The fill
 * fades in on the same ramp the field fades out on; the line keeps a coastline
 * readable over the weather.
 */
export function addDistrictLayers(
  map: MapLibreMap,
  country: string,
  url: string,
): DistrictLayerIds {
  const sourceId = `globe-districts-${country}`;
  const fill = `${sourceId}-fill`;
  const line = `${sourceId}-line`;
  if (!map.getSource(sourceId)) {
    map.addSource(sourceId, {
      type: 'vector',
      tiles: [url],
      minzoom: 0,
      maxzoom: 9,
    });
  }
  if (!map.getLayer(fill)) {
    map.addLayer({
      id: fill,
      type: 'fill',
      source: sourceId,
      'source-layer': AREA_SOURCE_LAYER,
      paint: {
        'fill-color': paletteFor('rain')[4] ?? '#7fb2c9',
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6, 0, 7.5, 0.45],
      },
    });
  }
  if (!map.getLayer(line)) {
    map.addLayer({
      id: line,
      type: 'line',
      source: sourceId,
      'source-layer': AREA_SOURCE_LAYER,
      paint: {
        'line-color': paletteFor('rain')[6] ?? '#2b5d74',
        'line-width': 0.6,
        'line-opacity': 0.7,
      },
    });
  }
  return { sourceId, fill, line };
}

/** Reports a district click by the area's own UUID, and the pointer shape. */
export function bindDistrictClicks(
  map: MapLibreMap,
  fill: string,
  onSelect: (areaId: string) => void,
): void {
  map.on('click', fill, (event) => {
    const id = areaIdOf(event.features?.[0]?.properties ?? null);
    if (id !== null) onSelect(id);
  });
  map.on('mousemove', fill, () => {
    map.getCanvas().style.cursor = 'pointer';
  });
  map.on('mouseleave', fill, () => {
    map.getCanvas().style.cursor = '';
  });
}
