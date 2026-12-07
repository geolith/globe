import type { Map as MapLibreMap } from 'maplibre-gl';
import { AREA_SOURCE_LAYER } from './districts';

/** West, south, east, north. */
export type Bounds = readonly [number, number, number, number];

/** The part of the map a panel or a sheet covers, in px from each edge. */
export interface Cover {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

type Position = readonly number[];
interface GeometryLike {
  readonly type: string;
  readonly coordinates?: unknown;
}

const collect = (value: unknown, out: Position[]): void => {
  if (!Array.isArray(value)) return;
  if (typeof value[0] === 'number' && typeof value[1] === 'number') {
    out.push(value as Position);
    return;
  }
  for (const item of value) collect(item, out);
};

/**
 * The box around every fragment of one area. A district comes in tile pieces
 * (one per tile it crosses): the union of their boxes is the district's.
 */
export function boundsOf(geometries: readonly GeometryLike[]): Bounds | null {
  const points: Position[] = [];
  for (const geometry of geometries) collect(geometry.coordinates, points);
  if (points.length === 0) return null;
  let west = Infinity;
  let south = Infinity;
  let east = -Infinity;
  let north = -Infinity;
  for (const [lon = 0, lat = 0] of points) {
    west = Math.min(west, lon);
    east = Math.max(east, lon);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [west, south, east, north];
}

/**
 * The camera padding that keeps an area in the part of the map nothing
 * covers: what the panel or sheet covers, plus a margin, never more than the
 * map can give (a cover taller than the map leaves a 120 px window).
 */
export function focusPadding(
  cover: Cover,
  size: { readonly width: number; readonly height: number },
  margin = 24,
): Cover {
  const fit = (a: number, b: number, total: number): [number, number] => {
    if (total - a - b >= 120) return [a, b];
    const scale = Math.max(total - 120, 0) / Math.max(a + b, 1);
    return [Math.floor(a * scale), Math.floor(b * scale)];
  };
  const [top, bottom] = fit(
    cover.top + margin,
    cover.bottom + margin,
    size.height,
  );
  const [left, right] = fit(
    cover.left + margin,
    cover.right + margin,
    size.width,
  );
  return { top, right, bottom, left };
}

/** The pieces of one area in the tiles the map has, by its UUID. */
export function areaGeometries(
  map: MapLibreMap,
  sourceId: string,
  areaId: string,
): GeometryLike[] {
  if (!map.getSource(sourceId)) return [];
  return map
    .querySourceFeatures(sourceId, {
      sourceLayer: AREA_SOURCE_LAYER,
      filter: ['==', ['get', 'id'], areaId],
    })
    .map((feature) => feature.geometry as GeometryLike);
}
