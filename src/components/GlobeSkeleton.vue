<script setup lang="ts">
  // No props: the skeleton is the same everywhere the globe has not drawn yet.
</script>

<template>
  <div data-globe-skeleton class="globe-skeleton">
    <span class="globe-skeleton-ring" aria-hidden="true" />
    <span class="globe-skeleton-label">Loading the globe</span>
  </div>
</template>
