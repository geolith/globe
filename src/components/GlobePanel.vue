<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref, watchEffect } from 'vue';

  /**
   * The map's one control panel, after mapcn-vue's `MapPanel` (the same props
   * and behaviour, written without its app-only dependencies so it can ship in
   * a package): a side panel at the top left from 768 px, a bottom sheet below.
   * One addition: on a phone the closed sheet is a one-row peek (the `peek`
   * slot) instead of a floating button, so the state of the map is always
   * readable and the map keeps at least 80 % of the stage.
   *
   * Slots: `default` (the panel's content), `header` (instead of `title`),
   * `peek` (the closed row on a phone).
   */
  const props = withDefaults(
    defineProps<{
      title?: string;
      defaultOpen?: boolean;
    }>(),
    { title: '', defaultOpen: true },
  );
  const open = defineModel<boolean | undefined>('open', { default: undefined });

  const narrow = ref(false);
  let query: MediaQueryList | null = null;
  const onChange = (): void => {
    narrow.value = query?.matches ?? false;
  };
  onMounted(() => {
    query = globalThis.matchMedia?.('(max-width: 767px)') ?? null;
    onChange();
    query?.addEventListener('change', onChange);
  });
  onBeforeUnmount(() => query?.removeEventListener('change', onChange));

  // A phone sees the map first (closed); a desktop sees the panel at once.
  const local = ref(false);
  let userOverride = false;
  watchEffect(() => {
    if (userOverride) return;
    local.value = narrow.value ? false : props.defaultOpen;
  });
  const isOpen = computed({
    get: () => (open.value === undefined ? local.value : open.value),
    set: (value: boolean) => {
      userOverride = true;
      if (open.value === undefined) local.value = value;
      else open.value = value;
    },
  });
  const toggle = (): void => {
    isOpen.value = !isOpen.value;
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && narrow.value && isOpen.value) toggle();
  };
  defineExpose({ narrow });
</script>

<template>
  <div
    class="globe-panel"
    :data-narrow="narrow ? 'true' : 'false'"
    :data-open="isOpen ? 'true' : 'false'"
    data-globe-panel-root
    @keydown="onKey"
  >
    <template v-if="narrow">
      <div
        v-if="isOpen"
        class="globe-panel-backdrop"
        aria-hidden="true"
        @click="toggle"
      ></div>
      <section
        class="globe-panel-sheet"
        :class="{ 'is-open': isOpen }"
        data-globe-sheet
        :data-detent="isOpen ? 'half' : 'collapsed'"
        aria-label="Map controls"
      >
        <button
          type="button"
          class="globe-panel-grip"
          :aria-expanded="isOpen"
          :aria-label="isOpen ? 'Close the controls' : 'Open the controls'"
          @click="toggle"
        >
          <span aria-hidden="true"></span>
        </button>
        <div v-if="!isOpen" class="globe-panel-peek" data-globe-collapsed-row>
          <slot name="peek" :open="() => (isOpen = true)" />
        </div>
        <template v-else>
          <div class="globe-panel-head">
            <slot name="header">
              <h3 v-if="title" class="globe-panel-title">{{ title }}</h3>
            </slot>
            <button
              type="button"
              class="globe-panel-close"
              aria-label="Close"
              @click="toggle"
            >
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" />
              </svg>
            </button>
          </div>
          <div class="globe-panel-body"><slot /></div>
        </template>
      </section>
    </template>
    <section
      v-else-if="isOpen"
      class="globe-panel-side"
      aria-label="Map controls"
    >
      <div v-if="title || $slots['header']" class="globe-panel-head">
        <slot name="header">
          <h3 class="globe-panel-title">{{ title }}</h3>
        </slot>
      </div>
      <slot />
    </section>
  </div>
</template>
