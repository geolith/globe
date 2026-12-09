<script setup lang="ts">
  import { computed } from 'vue';
  import type { GlobeLockProps } from '../types';

  /**
   * The locked state for a country whose district numbers the caller may not
   * show: one sentence in the catalogue's words, and a button the page answers
   * with its own unlock flow. How many countries one unlock opens is the
   * caller's number; this component never types one.
   */
  const props = withDefaults(defineProps<GlobeLockProps>(), { countries: 0 });

  const emit = defineEmits<{
    unlockRequest: [{ country: string }];
  }>();

  const action = computed((): string => {
    const count = props.countries;
    if (count <= 0) return 'Unlock district data';
    return `Unlock district data for ${count} ${
      count === 1 ? 'country' : 'countries'
    }`;
  });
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
      {{ action }}
    </button>
  </div>
</template>
