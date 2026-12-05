import { defineComponent, h } from 'vue';
import type { Component, PropType } from 'vue';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack } from 'reka-ui';

/** The 7-day slider: the run's own day labels, a play toggle, and a thumb. */
export interface GlobeTimeSliderProps {
  /** Day labels from the field index, in the run's order. */
  readonly labels: readonly string[];
  readonly modelValue: number;
  readonly playing: boolean;
}

/**
 * The time axis of the globe. The label is the index's label (a UTC day), never
 * a date computed here, and it is the slider's `aria-valuetext`, so a screen
 * reader and the visible caption read the same value.
 */
const GlobeTimeSliderComponent = defineComponent({
  name: 'GlobeTimeSlider',
  props: {
    labels: { type: Array as PropType<readonly string[]>, required: true },
    modelValue: { type: Number, required: true },
    playing: { type: Boolean, default: false },
  },
  emits: ['update:modelValue', 'toggle'],
  setup(props, { emit }) {
    const label = (): string => props.labels[props.modelValue] ?? '';

    const update = (value: number[] | undefined): void => {
      const next = value?.[0];
      if (typeof next === 'number') emit('update:modelValue', next);
    };

    return () =>
      h('div', { class: 'globe-slider', 'data-globe-slider': '' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'globe-slider-play',
            'aria-label': props.playing ? 'Pause' : 'Play',
            'aria-pressed': props.playing ? 'true' : 'false',
            onClick: () => emit('toggle'),
          },
          props.playing ? 'Pause' : 'Play',
        ),
        h(
          SliderRoot,
          {
            class: 'globe-slider-root',
            modelValue: [props.modelValue],
            max: Math.max(props.labels.length - 1, 0),
            step: 1,
            'onUpdate:modelValue': update,
          },
          () => [
            h(SliderTrack, { class: 'globe-slider-track' }, () => [
              h(SliderRange, { class: 'globe-slider-range' }),
            ]),
            h(SliderThumb, {
              class: 'globe-slider-thumb',
              'aria-valuetext': label(),
              'aria-label': 'Forecast day',
            }),
          ],
        ),
        h('span', { class: 'globe-slider-label' }, label()),
      ]);
  },
});

export const GlobeTimeSlider: Component = GlobeTimeSliderComponent;
