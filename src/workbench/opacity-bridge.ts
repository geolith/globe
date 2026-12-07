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
  'getLayer' | 'getPaintProperty' | 'setPaintProperty' | 'triggerRepaint'
>;

/** What `setPaintProperty` takes: a number or an expression. */
type PaintValue = Parameters<MapLibreMap['setPaintProperty']>[2];

/** The paint each layer had before the first fade, per map. */
const FIRST = new WeakMap<object, Map<string, unknown>>();

/**
 * `value` times `k`, keeping a zoom ramp or a feature-state rule: the outputs
 * of `interpolate`, `step` and `case` are scaled, their inputs kept. Any other
 * expression is replaced by `k` (the layer's own rule cannot be scaled).
 */
function scaled(value: unknown, k: number): unknown {
  if (value === undefined || value === null) return k;
  if (typeof value === 'number') return value * k;
  if (!Array.isArray(value)) return k;
  const [op] = value as unknown[];
  const out = [...(value as unknown[])];
  const at = (index: number): void => {
    out[index] = scaled(out[index], k);
  };
  if (op === 'interpolate') for (let i = 4; i < out.length; i += 2) at(i);
  else if (op === 'step') for (let i = 2; i < out.length; i += 2) at(i);
  else if (op === 'case') {
    for (let i = 2; i < out.length - 1; i += 2) at(i);
    at(out.length - 1);
  } else return k;
  return out;
}

function firstPaint(map: MapLike, id: string, property: PaintName): unknown {
  let table = FIRST.get(map);
  if (table === undefined) {
    table = new Map();
    FIRST.set(map, table);
  }
  const key = `${id}\u0000${property}`;
  if (!table.has(key)) table.set(key, map.getPaintProperty(id, property));
  return table.get(key);
}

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
      map.setPaintProperty(
        id,
        property,
        scaled(firstPaint(map, id, property), value) as PaintValue,
      );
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
