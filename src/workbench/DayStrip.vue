<script setup lang="ts">
  import { computed } from 'vue';
  import type { DayValue } from './types';

  /**
   * A small strip of daily values for a place: one bar per day scaled to the
   * week's largest, the value under it, the marked day outlined. Values and
   * labels are the host's; a day without a value draws no bar.
   */
  const props = defineProps<{
    days: readonly DayValue[];
    unit: string;
    /** The day to mark (`2026-12-07`), usually today. */
    marked: string | null;
    label: string;
  }>();
  const top = computed(() =>
    Math.max(0, ...props.days.map((d) => d.value ?? 0)),
  );
  const height = (value: number | null): string =>
    value === null || top.value <= 0
      ? '0%'
      : `${Math.max(4, Math.round((value / top.value) * 100))}%`;
</script>

<template>
  <figure class="wb-strip" data-wb-strip>
    <figcaption class="wb-strip-label">{{ label }}</figcaption>
    <ol class="wb-strip-days">
      <li
        v-for="day in days"
        :key="day.date"
        class="wb-strip-day"
        :class="{ 'is-marked': day.date === marked }"
        :aria-current="day.date === marked ? 'date' : undefined"
        :aria-label="`${day.label}: ${day.value === null ? 'no reading' : `${day.short} ${unit}`}`"
      >
        <span class="wb-strip-bar"
          ><span :style="{ height: height(day.value) }"
        /></span>
        <span class="wb-strip-value" aria-hidden="true">{{ day.short }}</span>
        <span class="wb-strip-name" aria-hidden="true">{{ day.weekday }}</span>
      </li>
    </ol>
  </figure>
</template>
