<script setup lang="ts">
  import type { PointRow } from './types';

  /**
   * A clicked place: one row per visible layer with its value there, then the
   * host's own actions (a download, or the line that says why it is locked).
   * Close, Esc and Back are the host's (it owns the address). `headless`
   * drops the title and the close when the host's own sheet carries both.
   */
  defineProps<{
    title: string;
    subtitle?: string;
    rows: readonly PointRow[];
    loading?: boolean;
    headless?: boolean;
  }>();
  const emit = defineEmits<{ close: [] }>();
</script>

<template>
  <section class="wb-point" aria-live="polite">
    <header v-if="!headless" class="wb-point-head">
      <div>
        <h2 class="wb-point-title">{{ title }}</h2>
        <p v-if="subtitle" class="wb-point-sub">{{ subtitle }}</p>
      </div>
      <button
        type="button"
        class="wb-icon"
        aria-label="Close"
        @click="emit('close')"
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3l10 10M13 3 3 13" />
        </svg>
      </button>
    </header>
    <dl class="wb-point-rows" :aria-busy="loading">
      <div v-for="row in rows" :key="row.id" class="wb-point-row">
        <dt>
          <span
            v-if="row.swatch"
            class="wb-swatch"
            :style="{ background: row.swatch }"
            aria-hidden="true"
          />
          {{ row.title }}
        </dt>
        <dd>{{ loading ? '…' : (row.value ?? 'No reading') }}</dd>
      </div>
    </dl>
    <slot name="series" />
    <div class="wb-point-actions"><slot /></div>
  </section>
</template>
