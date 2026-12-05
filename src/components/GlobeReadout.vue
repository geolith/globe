<script setup lang="ts">
  import { computed } from 'vue';
  import type { GlobeReadoutProps } from '../types';

  /**
   * Shows the field's value under the pointer, or at the last tap on a phone.
   * A cell with no data prints nothing — never `NaN`, never `0`, which a reader
   * would take for a measurement. `detail` carries what a second number adds
   * (`from NW` for wind).
   */
  const props = withDefaults(defineProps<GlobeReadoutProps>(), {
    value: null,
    detail: '',
  });

  const shown = computed((): string => {
    const value = props.value;
    if (value === null) return '';
    return `${Math.round(value * 10) / 10} ${props.unit}`;
  });
</script>

<template>
  <p
    v-if="shown !== ''"
    class="globe-readout"
    data-globe-readout
    aria-live="polite"
  >
    <span class="globe-readout-value">{{ shown }}</span>
    <span v-if="detail" class="globe-readout-detail">{{ detail }}</span>
  </p>
</template>
