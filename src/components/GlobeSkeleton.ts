import { defineComponent, h } from 'vue';
import type { Component } from 'vue';

/**
 * What the globe shows before a frame is ready: the planet's silhouette, not a
 * black rectangle. `data-globe-skeleton` is what the canvas test and the UI
 * sweep assert on.
 */
const GlobeSkeletonComponent = defineComponent({
  name: 'GlobeSkeleton',
  setup() {
    return () =>
      h('div', { 'data-globe-skeleton': '', class: 'globe-skeleton' }, [
        h('span', { class: 'globe-skeleton-ring', 'aria-hidden': 'true' }),
        h('span', { class: 'globe-skeleton-label' }, 'Loading the globe'),
      ]);
  },
});

export const GlobeSkeleton: Component = GlobeSkeletonComponent;
