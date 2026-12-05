import { defineComponent, h } from 'vue';
import type { Component } from 'vue';

/** The locked country and the hook a page uses to open its own ask. */
export interface GlobeLockProps {
  readonly country: string;
}

/**
 * The locked state for a country whose district numbers the caller may not
 * show: one sentence in the catalogue's words, and a button the page answers
 * with its own unlock flow.
 */
const GlobeLockComponent = defineComponent({
  name: 'GlobeLock',
  props: {
    country: { type: String, required: true },
  },
  emits: ['unlock-request'],
  setup(props, { emit }) {
    return () =>
      h('div', { class: 'globe-lock', 'data-globe-lock': props.country }, [
        h(
          'p',
          { class: 'globe-lock-copy' },
          'District data is not open for this country yet.',
        ),
        h(
          'button',
          {
            type: 'button',
            class: 'globe-lock-action',
            onClick: () => emit('unlock-request', { country: props.country }),
          },
          'Unlock district data for 230 countries',
        ),
      ]);
  },
});

export const GlobeLock: Component = GlobeLockComponent;
