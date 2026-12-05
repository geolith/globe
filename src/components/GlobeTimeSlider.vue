<script setup lang="ts">
  import { computed } from 'vue';
  import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';
  import type { GlobeTimeSliderProps } from '../types';
  import { dayLabel, dayLong } from '../utils/dates';

  /**
   * The time axis of the globe: a play button, the slider, and the day in words
   * (`Sat 5 Dec`). The days are the run's own index days, UTC calendar days, so
   * a label is exact; the slider's `aria-valuetext` carries the long form that
   * names the clock. `modelValue` may be fractional while a play loop eases from
   * one day to the next.
   */
  const props = withDefaults(defineProps<GlobeTimeSliderProps>(), {
    playing: false,
  });

  const emit = defineEmits<{
    'update:modelValue': [value: number];
    toggle: [];
  }>();

  const shown = computed((): number =>
    Math.min(
      Math.round(props.modelValue),
      Math.max(props.labels.length - 1, 0),
    ),
  );
  const iso = computed((): string => props.labels[shown.value] ?? '');
  const short = computed((): string => (iso.value ? dayLabel(iso.value) : ''));
  const long = computed((): string => (iso.value ? dayLong(iso.value) : ''));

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
      data-globe-play
      @click="emit('toggle')"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" class="globe-slider-icon">
        <path v-if="playing" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
        <path v-else d="M8 5.5v13l11-6.5z" />
      </svg>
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
        :aria-valuetext="long"
      />
    </SliderRoot>
    <time
      class="globe-slider-label"
      data-globe-day
      :datetime="iso"
      :title="long"
      >{{ short }}</time
    >
  </div>
</template>
