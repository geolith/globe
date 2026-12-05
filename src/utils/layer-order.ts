import type { Map as MapLibreMap } from 'maplibre-gl';

/**
 * The first label layer of the basemap, or undefined when it has none.
 *
 * The weather is drawn before it, so the basemap's place names stay readable
 * on top of a field. A custom layer added with no `beforeId` lands above
 * everything, labels included, which is how a rain field used to bury them.
 */
export function labelLayerId(map: MapLibreMap): string | undefined {
  const layers = map.getStyle().layers;
  return layers.find((layer) => layer.type === 'symbol')?.id;
}

/** The first of these layers that exists, else the label layer. */
export function beforeFirstOf(
  map: MapLibreMap,
  ids: readonly string[],
): string | undefined {
  return ids.find((id) => map.getLayer(id) !== undefined) ?? labelLayerId(map);
}
