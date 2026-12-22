<script setup lang="ts">
  import { computed } from 'vue';
  import type { DayValue } from './types';
  import { dayValueText } from '../utils/day-value';

  /**
   * A small strip of daily values for a place: one bar per day scaled to the
   * week's largest, the value under it, the marked day outlined. A day without
   * a value draws no bar. Every day is one column of the same width and its
   * value is written here in at most four characters (`dayValueText`), so a
   * long number never runs over the next day; a strip with more days than fit
   * scrolls sideways instead of squeezing them. The host's `short` is not
   * used: its width was the host's to get right, and each host got it wrong.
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
  const said = (day: DayValue): string => dayValueText(day.value);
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
        :aria-label="`${day.label}: ${day.value === null ? 'no reading' : `${said(day)} ${unit}`}`"
      >
        <span class="wb-strip-bar"
          ><span :style="{ height: height(day.value) }"
        /></span>
        <span class="wb-strip-value" aria-hidden="true">{{ said(day) }}</span>
        <span class="wb-strip-name" aria-hidden="true">{{ day.weekday }}</span>
      </li>
    </ol>
  </figure>
</template>
