<script setup lang="ts">
  import { computed, nextTick, ref, useTemplateRef } from 'vue';
  import type { GlobeCountry } from '../types';

  /**
   * The country on the globe, as a chip on the map ("India ▾"): it opens a
   * search, and choosing a country flies the camera there (the host moves the
   * centroid). A country is a place on the planet, not a form field above it.
   */
  const props = defineProps<{
    countries: readonly GlobeCountry[];
    country: string;
  }>();
  const emit = defineEmits<{ pick: [code: string] }>();

  const open = ref(false);
  const query = ref('');
  const input = useTemplateRef<HTMLInputElement>('input');
  const current = computed(
    () => props.countries.find((c) => c.code === props.country)?.name ?? '',
  );
  const shown = computed(() => {
    const q = query.value.trim().toLowerCase();
    const all = props.countries;
    return (
      q === ''
        ? all
        : all.filter(
            (c) =>
              c.name.toLowerCase().includes(q) || c.code.toLowerCase() === q,
          )
    ).slice(0, 40);
  });

  const show = async (): Promise<void> => {
    open.value = true;
    query.value = '';
    await nextTick();
    input.value?.focus();
  };
  const pick = (code: string): void => {
    open.value = false;
    emit('pick', code);
  };
</script>

<template>
  <div class="globe-country" data-globe-country>
    <button
      type="button"
      class="globe-chip"
      :aria-expanded="open"
      aria-haspopup="listbox"
      @click="open ? (open = false) : show()"
    >
      <span class="globe-chip-label">{{ current }}</span>
      <svg viewBox="0 0 12 12" class="globe-chip-caret" aria-hidden="true">
        <path d="M2 4.5 6 8.5 10 4.5" fill="none" stroke="currentColor" />
      </svg>
    </button>
    <div
      v-if="open"
      class="globe-country-pop"
      role="dialog"
      aria-label="Country"
    >
      <input
        ref="input"
        v-model="query"
        type="search"
        class="globe-country-search"
        placeholder="Search a country"
        aria-label="Search a country"
        autocomplete="off"
        @keydown.escape="open = false"
        @keydown.enter.prevent="shown[0] && pick(shown[0].code)"
      />
      <ul class="globe-country-list" role="listbox">
        <li
          v-for="c in shown"
          :key="c.code"
          role="option"
          :aria-selected="c.code === country"
        >
          <button
            type="button"
            class="globe-country-item"
            @click="pick(c.code)"
          >
            {{ c.name }}
            <span v-if="c.note" class="globe-country-note">{{ c.note }}</span>
          </button>
        </li>
        <li v-if="shown.length === 0" class="globe-country-empty">
          No such country
        </li>
      </ul>
    </div>
  </div>
</template>
