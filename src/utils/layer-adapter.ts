import type { LayerControlAdapter } from '@geoql/v-maplibre';
import type { GlobeLayers, GlobeLayerSlot } from '../types';

/** The part of the shell's slot object a layer adapter drives. */
export interface ShellSlotActions {
  readonly layers: GlobeLayers;
  setVisible(slot: GlobeLayerSlot, visible: boolean): void;
  setOpacity(slot: GlobeLayerSlot, opacity: number): void;
}

/**
 * A `LayerControlAdapter` for one slot of the shell (field, district,
 * particles, outlines): the library's layer list and legend drive our custom
 * layers through it instead of a paint property they cannot reach.
 */
export function slotAdapter(
  shell: () => ShellSlotActions | null,
  slot: GlobeLayerSlot,
): LayerControlAdapter {
  return {
    setVisible: (visible) => shell()?.setVisible(slot, visible),
    setOpacity: (opacity) => shell()?.setOpacity(slot, opacity),
    getOpacity: () => shell()?.layers[slot].opacity ?? 1,
  };
}
