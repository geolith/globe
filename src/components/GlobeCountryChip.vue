<script setup lang="ts">
  import { computed, ref } from 'vue';
  import {
    ComboboxContent,
    ComboboxInput,
    ComboboxItem,
    ComboboxRoot,
    ComboboxTrigger,
    ComboboxViewport,
  } from 'reka-ui';
  import type { GlobeCountry } from '../types';
  import { matchCountries } from '../utils/countries';

  /**
   * The country on the globe, as a chip on the map ("India ▾"): it opens a
   * search, and choosing a country flies the camera there (the host moves the
   * centroid). A country is a place on the planet, not a form field above it.
   *
   * One combobox (reka-ui): the chip is the trigger, the search field takes the
   * arrows and Enter, Escape closes from anywhere inside it, a press outside
   * closes it, and the focus comes back to the chip.
   */
  const props = defineProps<{
    countries: readonly GlobeCountry[];
    country: string;
  }>();
  const emit = defineEmits<{ pick: [code: string] }>();

  const open = ref(false);
  const query = ref('');
  const current = computed(
    () => props.countries.find((c) => c.code === props.country)?.name ?? '',
  );
  const label = computed(() =>
    current.value === '' ? 'Choose a country' : `Country: ${current.value}`,
  );
  const shown = computed(() =>
    matchCountries(props.countries, query.value).slice(0, 40),
  );
  // The search field is a search field: it never prints the chosen code back.
  const noDisplay = (): string => '';

  const pick = (code: string): void => {
    open.value = false;
    query.value = '';
    emit('pick', code);
  };
</script>

<template>
  <ComboboxRoot
    v-model:open="open"
    :model-value="country"
    class="globe-country"
    data-globe-country
    ignore-filter
  >
    <ComboboxTrigger as-child>
      <button type="button" class="globe-chip" tabindex="0" :aria-label="label">
        <span class="globe-chip-label">{{ current }}</span>
        <svg viewBox="0 0 12 12" class="globe-chip-caret" aria-hidden="true">
          <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" />
        </svg>
      </button>
    </ComboboxTrigger>
    <ComboboxContent class="globe-country-pop" aria-label="Countries">
      <ComboboxInput
        v-model="query"
        class="globe-country-search"
        placeholder="Search a country"
        aria-label="Search a country"
        autocomplete="off"
        :display-value="noDisplay"
      />
      <ComboboxViewport class="globe-country-list">
        <ComboboxItem
          v-for="c in shown"
          :key="c.code"
          :value="c.code"
          :text-value="c.name"
          class="globe-country-item"
          @select="pick(c.code)"
        >
          {{ c.name }}
          <span v-if="c.note" class="globe-country-note">{{ c.note }}</span>
        </ComboboxItem>
        <p v-if="shown.length === 0" class="globe-country-empty">
          No such country
        </p>
      </ComboboxViewport>
    </ComboboxContent>
  </ComboboxRoot>
</template>
