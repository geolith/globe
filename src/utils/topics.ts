import type { GlobeLayer } from '../types';

/** A topic as a reader meets it: one entry, its variants inside. */
export interface GlobeTopic {
  readonly id: string;
  /** The catalogue's own name for the topic. */
  readonly label: string;
  /** One layer per variant (Max, Min); a single layer for most topics. */
  readonly layers: readonly GlobeLayer[];
}

/**
 * Folds the catalogue's layers into topics, in the catalogue's order. A layer
 * that names no topic is a topic of its own, so a caller that never heard of
 * topics gets the list it passed. Max and Min are variants inside one topic,
 * never two entries (Hick's law: three choices, not four).
 */
export function topicsOf(layers: readonly GlobeLayer[]): readonly GlobeTopic[] {
  const order: string[] = [];
  const byId = new Map<string, { label: string; layers: GlobeLayer[] }>();
  for (const layer of layers) {
    const id = layer.topic ?? layer.id;
    const found = byId.get(id);
    if (found) {
      found.layers.push(layer);
      continue;
    }
    order.push(id);
    byId.set(id, { label: layer.topicLabel ?? layer.label, layers: [layer] });
  }
  return order.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [{ id, label: entry.label, layers: entry.layers }] : [];
  });
}
