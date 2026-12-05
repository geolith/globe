<script setup lang="ts">
  import { onBeforeUnmount, ref, watch } from 'vue';

  /**
   * The dock's last line: which model run is on screen (and a first day that
   * starts part way through), and a Sources button that opens the credits in a
   * card of their own. The credits never sit on the map: they need a place a
   * thumb can reach and a reader can read.
   */
  defineProps<{ stamp: string; note: string }>();

  const open = ref(false);

  // Escape closes the card wherever focus is: Safari does not focus a button
  // that was clicked, so a key handler on the card would never hear it.
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') open.value = false;
  };
  watch(open, (on) => {
    if (on) document.addEventListener('keydown', onKey);
    else document.removeEventListener('keydown', onKey);
  });
  onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
</script>

<template>
  <div class="globe-foot" data-globe-foot>
    <div v-if="open" class="globe-sources" role="region" aria-label="Sources">
      <slot name="credit" />
    </div>
    <div class="globe-foot-row">
      <p class="globe-exp-stamp" data-globe-stamp>
        {{ stamp }}<span v-if="note" data-globe-partial> · {{ note }}</span>
      </p>
      <button
        type="button"
        class="globe-sources-btn"
        :aria-expanded="open"
        @click="open = !open"
      >
        Sources
      </button>
    </div>
  </div>
</template>
