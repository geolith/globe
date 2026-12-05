<script setup lang="ts">
  import type { GlobeLockProps } from '../types';

  /**
   * The locked state for a country whose district numbers the caller may not
   * show: one sentence in the catalogue's words, and a button the page answers
   * with its own unlock flow.
   */
  defineProps<GlobeLockProps>();

  const emit = defineEmits<{
    unlockRequest: [{ country: string }];
  }>();
</script>

<template>
  <div class="globe-lock" :data-globe-lock="country">
    <p class="globe-lock-copy">
      District data is not open for this country yet.
    </p>
    <button
      type="button"
      class="globe-lock-action"
      @click="emit('unlockRequest', { country })"
    >
      Unlock district data for 230 countries
    </button>
  </div>
</template>
