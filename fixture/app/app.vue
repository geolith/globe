<script setup lang="ts">
  // A template expression cannot hold `import.meta`, and the devtools node
  // must be absent on BOTH sides in production: a node that only one side
  // renders is a hydration mismatch.
  const showDevtools = import.meta.dev;
</script>

<template>
  <NuxtPage />
  <!-- Development only; the component imports the devtools inside a
       `import.meta.dev` branch, so the production bundle has none. -->
  <DevtoolsPanel v-if="showDevtools" />
</template>
