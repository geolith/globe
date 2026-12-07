import type { GlobeLayers, GlobeLayerSlot } from '../types';

/**
 * The order the globe draws in, top first. Labels stay readable over all of
 * it; wind particles run over any field; outlines sit over the district colours;
 * the smooth field is under the districts, over the basemap.
 */
export const DRAW_ORDER = [
  'labels',
  'particles',
  'outlines',
  'district',
  'field',
  'basemap',
] as const;

const clamp = (value: number): number => Math.min(1, Math.max(0, value));

/** The opening state: one field on, no district layer, particles off, outlines on. */
export function initialLayers(field: string | null): GlobeLayers {
  return {
    field: { id: field, visible: true, opacity: 0.9 },
    district: { id: null, visible: true, opacity: 0.8 },
    particles: { visible: false, opacity: 0.9 },
    outlines: { visible: true, opacity: 0.6 },
  };
}

/**
 * Choose what a slot shows. There is one smooth field and one district layer at
 * a time, so a choice replaces the one before it; null empties the slot.
 */
export function setLayer(
  state: GlobeLayers,
  slot: 'field' | 'district',
  id: string | null,
): GlobeLayers {
  return { ...state, [slot]: { ...state[slot], id } };
}

/** Show or hide a slot; its opacity is kept for when it comes back. */
export function setVisible(
  state: GlobeLayers,
  slot: GlobeLayerSlot,
  visible: boolean,
): GlobeLayers {
  return { ...state, [slot]: { ...state[slot], visible } };
}

/** A slot's opacity, 0..1. */
export function setOpacity(
  state: GlobeLayers,
  slot: GlobeLayerSlot,
  opacity: number,
): GlobeLayers {
  return { ...state, [slot]: { ...state[slot], opacity: clamp(opacity) } };
}

/**
 * The showcase's one choice: a topic. Wind is the wind-speed colour with its
 * particles; any other topic is its field alone.
 */
export function showTopic(state: GlobeLayers, field: string): GlobeLayers {
  const wind = field === 'wind' || field.startsWith('wind-');
  return setVisible(setLayer(state, 'field', field), 'particles', wind);
}
