<script setup lang="ts">
  import { computed } from 'vue';
  import {
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuPortal,
    DropdownMenuRoot,
    DropdownMenuTrigger,
    SliderRange,
    SliderRoot,
    SliderThumb,
    SliderTrack,
  } from 'reka-ui';
  import type { WorkbenchLayer, WorkbenchRowAction } from './types';

  /**
   * One layer: eye, name, opacity with its %, and a ⋯ menu. Selecting the
   * name opens the layer's choices in place (a model, a measure). The eye is a
   * toggle button (`aria-pressed`), the slider a labelled slider.
   */
  const props = defineProps<{
    layer: WorkbenchLayer;
    visible: boolean;
    /** 0–100. */
    opacity: number;
    /** The chosen value per choice set, in set order. */
    chosen: readonly string[];
    open: boolean;
  }>();

  const emit = defineEmits<{
    toggle: [];
    select: [];
    opacity: [value: number];
    /** Every choice set's value, dot-joined (`ecmwf.max`). */
    option: [value: string];
    action: [action: WorkbenchRowAction];
  }>();

  const ACTIONS: readonly { id: WorkbenchRowAction; label: string }[] = [
    { id: 'zoom', label: 'Zoom to' },
    { id: 'only', label: 'Show only this' },
    { id: 'download', label: 'Download' },
    { id: 'remove', label: 'Remove' },
  ];
  const fades = computed(() => props.layer.fadeable !== false);
  const choose = (set: number, value: string): void => {
    const next = [...props.chosen];
    next[set] = value;
    emit('option', next.join('.'));
  };
  const onSlide = (value: number[] | undefined): void => {
    if (typeof value?.[0] === 'number') emit('opacity', value[0]);
  };
</script>

<template>
  <li
    class="wb-row"
    :class="{ 'is-off': !visible, 'is-open': open }"
    :data-wb-layer="layer.id"
  >
    <div class="wb-row-head">
      <button
        type="button"
        class="wb-icon"
        :aria-pressed="visible"
        :aria-label="`${visible ? 'Hide' : 'Show'} ${layer.title}`"
        @click="emit('toggle')"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path
            d="M8 3C4.5 3 1.5 5.5.5 8c1 2.5 4 5 7.5 5s6.5-2.5 7.5-5C14.5 5.5 11.5 3 8 3Z"
          />
          <circle v-if="visible" cx="8" cy="8" r="2.5" />
          <path v-else d="M2 2l12 12" />
        </svg>
      </button>
      <button
        type="button"
        class="wb-row-name"
        :aria-expanded="layer.choices ? open : undefined"
        @click="emit('select')"
      >
        {{ layer.title }}
      </button>
      <span v-if="fades && visible" class="wb-row-pct">{{ opacity }}%</span>
      <DropdownMenuRoot>
        <DropdownMenuTrigger
          class="wb-icon"
          :aria-label="`More for ${layer.title}`"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" class="wb-dots">
            <circle cx="3" cy="8" r="1.3" />
            <circle cx="8" cy="8" r="1.3" />
            <circle cx="13" cy="8" r="1.3" />
          </svg>
        </DropdownMenuTrigger>
        <DropdownMenuPortal>
          <DropdownMenuContent class="wb-menu" align="end" :side-offset="4">
            <DropdownMenuItem
              v-for="item in ACTIONS"
              :key="item.id"
              class="wb-menu-item"
              :data-wb-action="item.id"
              @select="emit('action', item.id)"
            >
              {{ item.label }}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenuPortal>
      </DropdownMenuRoot>
    </div>
    <SliderRoot
      v-if="fades && visible"
      class="wb-slider"
      :model-value="[opacity]"
      :max="100"
      :step="5"
      :disabled="!visible"
      @update:model-value="onSlide"
    >
      <SliderTrack class="wb-slider-track">
        <SliderRange class="wb-slider-range" />
      </SliderTrack>
      <SliderThumb
        class="wb-slider-thumb"
        :aria-label="`Opacity of ${layer.title}`"
        :aria-valuetext="`${opacity}%`"
      />
    </SliderRoot>
    <div v-if="open && layer.choices" class="wb-choices">
      <div
        v-for="(set, index) in layer.choices"
        :key="set.label"
        class="wb-seg"
        role="radiogroup"
        :aria-label="set.label"
      >
        <button
          v-for="option in set.options"
          :key="option.value"
          type="button"
          role="radio"
          class="wb-seg-item"
          :aria-checked="chosen[index] === option.value"
          @click="choose(index, option.value)"
        >
          {{ option.label }}
        </button>
      </div>
    </div>
  </li>
</template>
