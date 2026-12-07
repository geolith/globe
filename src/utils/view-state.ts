import type { MapView, MapViewPatch } from '../types';

type Query = Readonly<Record<string, unknown>>;

const COUNTRY = /^[a-z]{2}$/;
const LAYER = /^[a-z][a-z0-9-]{0,31}$/;
const AREA = /^[\w.-]{1,64}$/;

const one = (value: unknown): string | null =>
  typeof value === 'string' ? value : null;

/**
 * The map's view as an address keeps it (`?country=&layer=&model=&day=&panel=
 * detail&area=`). A value that is not one of its own shape is null, never a
 * guess; `area` counts only with `panel=detail`.
 */
export function readView(query: Query, models: readonly string[]): MapView {
  const country = one(query['country']);
  const layer = one(query['layer']);
  const model = one(query['model']);
  const day = one(query['day']);
  const area = one(query['area']);
  return {
    country: country !== null && COUNTRY.test(country) ? country : null,
    layer: layer !== null && LAYER.test(layer) ? layer : null,
    model: model !== null && models.includes(model) ? model : null,
    day: day !== null && /^\d$/.test(day) ? Number(day) : null,
    area:
      query['panel'] === 'detail' && area !== null && AREA.test(area)
        ? area
        : null,
  };
}

/** The address with `patch` written over it; a null removes the key. */
export function writeView(
  query: Query,
  patch: MapViewPatch,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(query))
    if (typeof value === 'string') out[key] = value;
  for (const [key, value] of Object.entries(patch)) {
    if (key === 'area') continue;
    if (value === null || value === undefined) delete out[key];
    else out[key] = String(value);
  }
  if ('area' in patch) {
    if (patch.area === null || patch.area === undefined) {
      delete out['panel'];
      delete out['area'];
    } else {
      out['panel'] = 'detail';
      out['area'] = patch.area;
    }
  }
  return out;
}

/**
 * How a change of view enters the history: a new place or a district opened
 * is a step Back should undo (`push`); a layer, model or day only refines the
 * view, and closing a district is itself the undo (`replace`).
 */
export function historyStep(
  before: MapViewPatch,
  after: MapViewPatch,
): 'push' | 'replace' | 'none' {
  const changed = (key: keyof MapViewPatch): boolean =>
    key in after && (after[key] ?? null) !== (before[key] ?? null);
  if (changed('country')) return 'push';
  if (changed('area') && (after.area ?? null) !== null) return 'push';
  if (changed('area') || changed('layer') || changed('model') || changed('day'))
    return 'replace';
  return 'none';
}
