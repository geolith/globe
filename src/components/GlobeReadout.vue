<script setup lang="ts">
  import { computed } from 'vue';
  import type { GlobeReadoutProps } from '../types';

  /**
   * Shows the field's value under the pointer. A cell with no data prints
   * nothing — never `NaN`, never `0`, which a reader would take for a
   * measurement.
   */
  const props = withDefaults(defineProps<GlobeReadoutProps>(), { value: null });

  const shown = computed((): string => {
    const value = props.value;
    if (value === null) return '';
    return `${Math.round(value * 10) / 10} ${props.unit}`;
  });
</script>

<template>
  <span
    class="globe-readout"
    :data-globe-readout="shown === '' ? undefined : ''"
    >{{ shown }}</span
  >
</template>
