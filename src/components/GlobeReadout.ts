import { defineComponent, h } from 'vue';
import type { Component } from 'vue';

/** The pointer readout: a value and its unit, or nothing at all. */
export interface GlobeReadoutProps {
  readonly value: number | null;
  readonly unit: string;
}

/**
 * Shows the field's value under the pointer. A cell with no data prints
 * nothing — never `NaN`, never `0`, which a reader would take for a measurement.
 */
const GlobeReadoutComponent = defineComponent({
  name: 'GlobeReadout',
  props: {
    value: { type: Number, default: null },
    unit: { type: String, required: true },
  },
  setup(props) {
    return () => {
      const value: number | null = props.value;
      if (value === null) return h('span', { class: 'globe-readout' });
      const shown = Math.round(value * 10) / 10;
      return h(
        'span',
        { class: 'globe-readout', 'data-globe-readout': '' },
        `${shown} ${props.unit}`,
      );
    };
  },
});

export const GlobeReadout: Component = GlobeReadoutComponent;
