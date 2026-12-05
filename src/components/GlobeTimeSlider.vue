<script setup lang="ts">
  import { computed } from 'vue';
  import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';
  import type { GlobeTimeSliderProps } from '../types';

  /**
   * The time axis of the globe. The label is the index's label (a UTC day),
   * never a date computed here, and it is the slider's `aria-valuetext`, so a
   * screen reader and the visible caption read the same value.
   */
  const props = withDefaults(defineProps<GlobeTimeSliderProps>(), {
    playing: false,
  });

  const emit = defineEmits<{
    'update:modelValue': [value: number];
    toggle: [];
  }>();

  const label = computed((): string => props.labels[props.modelValue] ?? '');

  const onUpdate = (value: number[] | undefined): void => {
    const next = value?.[0];
    if (typeof next === 'number') emit('update:modelValue', next);
  };
</script>

<template>
  <div class="globe-slider" data-globe-slider>
    <button
      type="button"
      class="globe-slider-play"
      :aria-label="playing ? 'Pause' : 'Play'"
      :aria-pressed="playing"
      @click="emit('toggle')"
    >
      {{ playing ? 'Pause' : 'Play' }}
    </button>
    <SliderRoot
      class="globe-slider-root"
      :model-value="[modelValue]"
      :max="Math.max(labels.length - 1, 0)"
      :step="1"
      @update:model-value="onUpdate"
    >
      <SliderTrack class="globe-slider-track">
        <SliderRange class="globe-slider-range" />
      </SliderTrack>
      <SliderThumb
        class="globe-slider-thumb"
        aria-label="Forecast day"
        :aria-valuetext="label"
      />
    </SliderRoot>
    <span class="globe-slider-label">{{ label }}</span>
  </div>
</template>
