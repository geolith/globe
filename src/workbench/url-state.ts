import { drawOrder } from './stacking';
import type {
  QueryInput,
  WorkbenchLayer,
  WorkbenchPanel,
  WorkbenchView,
} from './types';

const PANELS: ReadonlySet<string> = new Set<WorkbenchPanel>([
  'layers',
  'time',
  'legend',
  'add',
  'detail',
  'basemap',
]);

/** A day is an ISO date; a place and an area are plain slugs. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
/** A layer's choices, one value per set joined by dots: `ecmwf.max`. */
const OPTION = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;

function first(query: QueryInput, key: string): string | null {
  const value = query[key];
  if (Array.isArray(value)) return (value[0] as string | null) ?? null;
  return typeof value === 'string' ? value : null;
}

function list(value: string): string[] {
  return value
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '');
}

function pairs(value: string | null): [string, string][] {
  if (value === null) return [];
  return list(value).flatMap((part) => {
    const at = part.indexOf(':');
    return at > 0 ? [[part.slice(0, at), part.slice(at + 1)]] : [];
  });
}

function slug(value: string | null, pattern: RegExp): string | null {
  return value !== null && pattern.test(value) ? value : null;
}

/** Opacity a layer has when the address names none, 0–100. */
function ownOpacity(layer: WorkbenchLayer): number {
  return Math.round((layer.opacity ?? 1) * 100);
}

/**
 * The view an address names. Liberal in what it reads: `layer` is the same as
 * `layers`, an unknown id or panel is dropped, an opacity is clamped to 0–100,
 * and two layers of one exclusive slot keep the first.
 */
export function readWorkbenchView(
  query: QueryInput,
  layers: readonly WorkbenchLayer[],
  defaults: readonly string[],
): WorkbenchView {
  const known = new Set(layers.map((layer) => layer.id));
  const named = first(query, 'layers') ?? first(query, 'layer');
  const ids = named === null ? defaults : list(named);
  const opacity: Record<string, number> = {};
  for (const [id, raw] of pairs(first(query, 'opacity'))) {
    const value = Number(raw);
    if (!known.has(id) || raw === '' || !Number.isFinite(value)) continue;
    opacity[id] = Math.min(100, Math.max(0, Math.round(value)));
  }
  const options: Record<string, string> = {};
  for (const [id, value] of pairs(first(query, 'options')))
    if (known.has(id) && OPTION.test(value)) options[id] = value;
  const panel = first(query, 'panel');
  return {
    layers: drawOrder(layers, ids),
    opacity,
    options,
    place: slug(first(query, 'place'), SLUG),
    day: slug(first(query, 'day'), DAY),
    panel:
      panel !== null && PANELS.has(panel) ? (panel as WorkbenchPanel) : null,
    area: slug(first(query, 'area'), SLUG),
  };
}

/** The address of a view: only what differs from the defaults is written. */
export function writeWorkbenchView(
  view: WorkbenchView,
  layers: readonly WorkbenchLayer[],
  defaults: readonly string[],
): Record<string, string> {
  const query: Record<string, string> = {};
  const ids = drawOrder(layers, view.layers);
  if (ids.join(',') !== drawOrder(layers, defaults).join(','))
    query['layers'] = ids.join(',');
  const opacity = layers
    .filter((layer) => {
      const value = view.opacity[layer.id];
      return value !== undefined && value !== ownOpacity(layer);
    })
    .map((layer) => `${layer.id}:${view.opacity[layer.id]}`);
  if (opacity.length > 0) query['opacity'] = opacity.join(',');
  const options = layers
    .filter((layer) => view.options[layer.id] !== undefined)
    .map((layer) => `${layer.id}:${view.options[layer.id]}`);
  if (options.length > 0) query['options'] = options.join(',');
  if (view.place !== null) query['place'] = view.place;
  if (view.day !== null) query['day'] = view.day;
  if (view.panel !== null) query['panel'] = view.panel;
  if (view.area !== null) query['area'] = view.area;
  return query;
}
