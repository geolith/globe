import type { StackResult, WorkbenchLayer, WorkbenchSlot } from './types';

/**
 * Draw order, bottom first. Fixed so every combination reads: a smooth field,
 * then the coloured areas, then their outlines, then the moving flow on top.
 */
const SLOT_RANK: Readonly<Record<WorkbenchSlot, number>> = {
  field: 0,
  area: 1,
  outline: 2,
  flow: 3,
};

/** Slots that hold a colour: one layer each. */
const EXCLUSIVE: ReadonlySet<WorkbenchSlot> = new Set(['field', 'area']);

/**
 * The visible ids in draw order: unknown ids and repeats dropped, and in an
 * exclusive slot the first id named wins.
 */
export function drawOrder(
  layers: readonly WorkbenchLayer[],
  ids: readonly string[],
): string[] {
  const byId = new Map(layers.map((layer) => [layer.id, layer]));
  const taken = new Set<WorkbenchSlot>();
  const kept: WorkbenchLayer[] = [];
  for (const id of ids) {
    const layer = byId.get(id);
    if (layer === undefined || kept.includes(layer)) continue;
    if (EXCLUSIVE.has(layer.slot)) {
      if (taken.has(layer.slot)) continue;
      taken.add(layer.slot);
    }
    kept.push(layer);
  }
  return kept
    .map((layer, index) => ({ layer, index }))
    .sort(
      (a, b) =>
        SLOT_RANK[a.layer.slot] - SLOT_RANK[b.layer.slot] || a.index - b.index,
    )
    .map(({ layer }) => layer.id);
}

/** Switch a layer on; in an exclusive slot it replaces the one there. */
export function showLayer(
  layers: readonly WorkbenchLayer[],
  visible: readonly string[],
  id: string,
): StackResult {
  const layer = layers.find((entry) => entry.id === id);
  if (layer === undefined)
    return { visible: drawOrder(layers, visible), replaced: null };
  const replaced = EXCLUSIVE.has(layer.slot)
    ? (visible.find(
        (other) =>
          other !== id &&
          layers.find((entry) => entry.id === other)?.slot === layer.slot,
      ) ?? null)
    : null;
  const rest = visible.filter((other) => other !== replaced);
  return { visible: drawOrder(layers, [id, ...rest]), replaced };
}

/** Switch a layer off. */
export function hideLayer(visible: readonly string[], id: string): string[] {
  return visible.filter((other) => other !== id);
}

/** Only this layer on (the row menu's "show only this"). */
export function showOnly(
  layers: readonly WorkbenchLayer[],
  id: string,
): string[] {
  return drawOrder(layers, [id]);
}
