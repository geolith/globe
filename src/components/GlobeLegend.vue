<script setup lang="ts">
  import { computed } from 'vue';
  import { SwitchRoot, SwitchThumb } from 'reka-ui';
  import type { GlobeLayer } from '../types';
  import type { Legend } from '../utils/ramps';
  import GlobeSegmented from './GlobeSegmented.vue';

  /**
   * The key to the colours: the unit, the ramp as a bar with its numbers, and
   * the choices that change what the colours mean. Max and Min of a temperature
   * sit inside it (they are a measure of the same field), and so does the wind
   * overlay for a topic that is not wind. All of it in one compact block.
   */
  const props = defineProps<{
    legend: Legend;
    /** The layers of the topic: more than one means a variant control. */
    variants: readonly GlobeLayer[];
    layerId: string;
    /** Offer the wind overlay (a topic that is not wind, with wind published). */
    overlayLabel: string | null;
    overlay: boolean;
  }>();

  const emit = defineEmits<{
    layer: [id: string];
    overlay: [on: boolean];
  }>();

  const bar = computed(
    () =>
      `linear-gradient(to right, ${props.legend.stops
        .map((stop) => `${stop.color} ${Math.round(stop.at * 100)}%`)
        .join(', ')})`,
  );
  const items = computed(() =>
    props.variants.map((layer) => ({
      id: layer.id,
      label: layer.variant ?? layer.label,
    })),
  );
</script>

<template>
  <div class="globe-legend" data-globe-legend>
    <div class="globe-legend-head">
      <GlobeSegmented
        v-if="items.length > 1"
        :items="items"
        :model-value="layerId"
        label="Daily value"
        data-globe-variants
        @update:model-value="emit('layer', $event)"
      />
      <span class="globe-legend-unit" data-globe-unit>{{ legend.unit }}</span>
      <label v-if="overlayLabel" class="globe-switch" data-globe-overlay>
        <SwitchRoot
          class="globe-switch-root"
          :model-value="overlay"
          @update:model-value="emit('overlay', $event)"
        >
          <SwitchThumb class="globe-switch-thumb" />
        </SwitchRoot>
        <span>{{ overlayLabel }}</span>
      </label>
    </div>
    <div class="globe-legend-bar" :style="{ background: bar }" />
    <ol class="globe-legend-ticks">
      <li
        v-for="tick in legend.ticks"
        :key="tick.label"
        :style="{ left: `${tick.at * 100}%` }"
      >
        {{ tick.label }}
      </li>
    </ol>
  </div>
</template>
