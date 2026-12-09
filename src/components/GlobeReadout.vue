<script setup lang="ts">
  import { computed, onBeforeUnmount, ref, watch } from 'vue';
  import type { GlobeReadoutProps } from '../types';
  import { formatHighLow } from '../utils/high-low';

  /** How long one cell must stay under the pointer before it is spoken. */
  const SETTLE_MS = 600;

  /**
   * Shows the field's value under the pointer, or at the last tap on a phone.
   * A cell with no data prints nothing — never `NaN`, never `0`, which a reader
   * would take for a measurement. `detail` carries what a second number adds
   * (`from NW` for wind).
   *
   * The printed value follows every cell the pointer crosses, so it is not a
   * live region: a screen reader would queue one announcement per cell. The
   * settled value is, and it is announced once.
   */
  const props = withDefaults(defineProps<GlobeReadoutProps>(), {
    value: null,
    low: undefined,
    detail: '',
  });

  const shown = computed((): string => {
    const value = props.value;
    if (value === null) return '';
    // A layer with a minimum reads `31° / 19°` (High / Low).
    if (props.low !== undefined) return formatHighLow(value, props.low);
    return `${Math.round(value * 10) / 10} ${props.unit}`;
  });
  const line = computed((): string => {
    const said =
      props.low !== undefined && shown.value !== ''
        ? `High / Low ${shown.value}`
        : shown.value;
    return said === '' || props.detail === ''
      ? said
      : `${said} ${props.detail}`;
  });

  const spoken = ref('');
  let settle: ReturnType<typeof setTimeout> | null = null;
  const announce = (text: string): void => {
    if (settle !== null) clearTimeout(settle);
    settle = null;
    if (text === '') {
      spoken.value = '';
      return;
    }
    // The first value (a tap, or the pointer entering the field) is said at
    // once; a later one only once the pointer has rested on it.
    if (spoken.value === '') {
      spoken.value = text;
      return;
    }
    settle = setTimeout(() => {
      spoken.value = text;
      settle = null;
    }, SETTLE_MS);
  };
  watch(line, announce, { immediate: true });
  onBeforeUnmount(() => {
    if (settle !== null) clearTimeout(settle);
  });
</script>

<template>
  <p v-if="shown !== ''" class="globe-readout" data-globe-readout>
    <span
      v-if="low !== undefined"
      class="globe-readout-label"
      aria-hidden="true"
      >High / Low</span
    >
    <span class="globe-readout-value" aria-hidden="true">{{ shown }}</span>
    <span v-if="detail" class="globe-readout-detail" aria-hidden="true">{{
      detail
    }}</span>
    <span class="globe-readout-live" aria-live="polite">{{ spoken }}</span>
  </p>
</template>
