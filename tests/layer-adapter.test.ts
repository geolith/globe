import { describe, expect, it } from 'vite-plus/test';
import {
  initialLayers,
  setOpacity,
  setVisible,
} from '../src/utils/layer-model';
import { slotAdapter } from '../src/utils/layer-adapter';
import type { ShellSlotActions } from '../src/utils/layer-adapter';
import type { GlobeLayers, GlobeLayerSlot } from '../src/types';

// A stand-in for the shell's slot object, built on the real layer model.
function shell(): ShellSlotActions & { state: GlobeLayers } {
  const box = {
    state: initialLayers('rain'),
    get layers(): GlobeLayers {
      return box.state;
    },
    setVisible(slot: GlobeLayerSlot, visible: boolean): void {
      box.state = setVisible(box.state, slot, visible);
    },
    setOpacity(slot: GlobeLayerSlot, opacity: number): void {
      box.state = setOpacity(box.state, slot, opacity);
    },
  };
  return box;
}

describe('slotAdapter', () => {
  it('drives one slot of the shell and reads its opacity back', () => {
    const s = shell();
    const particles = slotAdapter(() => s, 'particles');
    particles.setVisible?.(true);
    particles.setOpacity?.(0.35);
    expect(s.state.particles).toEqual({ visible: true, opacity: 0.35 });
    // The other slots are untouched (the opening state: field 0.9, outlines 0.6).
    expect(s.state.field.opacity).toBe(0.9);
    expect(s.state.outlines.opacity).toBe(0.6);
    expect(particles.getOpacity?.()).toBe(0.35);
  });

  it('does nothing and reads 1 before the shell is there', () => {
    const adapter = slotAdapter(() => null, 'field');
    expect(() => adapter.setVisible?.(false)).not.toThrow();
    expect(adapter.getOpacity?.()).toBe(1);
  });
});
