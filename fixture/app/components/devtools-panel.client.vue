<script setup lang="ts">
  // TanStack Devtools, development only. Every devtools import sits in the
  // `import.meta.dev` branch: a static import would ship the packages even
  // when the panel never renders. `tests/devtools-bundle.test.ts` greps the
  // built client output for them.
  //
  // The panel is a child of the Nuxt app, not a second Vue app, so the Query
  // panel finds the same query client the pages use.
  const panel = shallowRef<{
    component: object;
    plugins: object[];
  } | null>(null);

  onMounted(async () => {
    if (!import.meta.dev) return;
    const [{ TanStackDevtools }, { VueQueryDevtoolsPanel }] = await Promise.all(
      [
        import('@tanstack/vue-devtools'),
        import('@tanstack/vue-query-devtools'),
      ],
    );
    panel.value = {
      component: markRaw(TanStackDevtools),
      plugins: [{ name: 'TanStack Query', component: VueQueryDevtoolsPanel }],
    };
  });
</script>

<template>
  <component :is="panel?.component" v-if="panel" :plugins="panel.plugins" />
</template>
