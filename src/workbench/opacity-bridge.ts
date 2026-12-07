import type { Map as MapLibreMap } from 'maplibre-gl';

/**
 * Opacity for any layer a map holds. A library layer control knows paint
 * properties only; a custom layer (a shader field) carries its own
 * `setOpacity`, and one without it cannot fade at all, so the list offers no
 * slider for it (`canSetOpacity`) rather than a slider that does nothing.
 */
type PaintName = Parameters<MapLibreMap['setPaintProperty']>[1];

const PAINT: Readonly<Record<string, readonly PaintName[]>> = {
  fill: ['fill-opacity'],
  line: ['line-opacity'],
  circle: ['circle-opacity', 'circle-stroke-opacity'],
  symbol: ['icon-opacity', 'text-opacity'],
  raster: ['raster-opacity'],
  heatmap: ['heatmap-opacity'],
  'fill-extrusion': ['fill-extrusion-opacity'],
  background: ['background-opacity'],
};

interface Fadeable {
  setOpacity(opacity: number): void;
}

type MapLike = Pick<
  MapLibreMap,
  'getLayer' | 'setPaintProperty' | 'triggerRepaint'
>;

function fadeable(value: unknown): value is Fadeable {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as { setOpacity?: unknown }).setOpacity === 'function'
  );
}

function implementationOf(map: MapLike, id: string): unknown {
  const layer = map.getLayer(id) as { implementation?: unknown } | undefined;
  return layer?.implementation;
}

/** Whether `id` can fade: a paint layer, or a custom layer with `setOpacity`. */
export function canSetOpacity(map: MapLike, id: string): boolean {
  const layer = map.getLayer(id);
  if (layer === undefined) return false;
  if (layer.type === 'custom') return fadeable(implementationOf(map, id));
  return PAINT[layer.type] !== undefined;
}

/**
 * Set `ids` to `opacity` (0–1). Returns the ids that took it; the rest are
 * absent or cannot fade.
 */
export function applyOpacity(
  map: MapLike,
  ids: readonly string[],
  opacity: number,
): string[] {
  const value = Math.min(1, Math.max(0, opacity));
  const done: string[] = [];
  for (const id of ids) {
    const layer = map.getLayer(id);
    if (layer === undefined) continue;
    if (layer.type === 'custom') {
      const implementation = implementationOf(map, id);
      if (!fadeable(implementation)) continue;
      implementation.setOpacity(value);
      map.triggerRepaint();
      done.push(id);
      continue;
    }
    const properties = PAINT[layer.type];
    if (properties === undefined) continue;
    for (const property of properties)
      map.setPaintProperty(id, property, value);
    done.push(id);
  }
  return done;
}

/** Show or hide `ids` (layout visibility works on every layer type). */
export function applyVisibility(
  map: Pick<MapLibreMap, 'getLayer' | 'setLayoutProperty'>,
  ids: readonly string[],
  visible: boolean,
): void {
  for (const id of ids)
    if (map.getLayer(id) !== undefined)
      map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
}
