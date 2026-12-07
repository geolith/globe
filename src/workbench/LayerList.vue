<script setup lang="ts">
  import { computed, ref } from 'vue';
  import LayerRow from './LayerRow.vue';
  import type { WorkbenchLayer, WorkbenchRowAction } from './types';

  /**
   * The layers on the map, in named groups. A group's eye combines with each
   * row's (as in CARTO): off hides the whole group, on brings back the rows
   * that were on. `notice` is one quiet line (a layer that made room for
   * another). "Add data" sits at the end of the list, where a reader looks
   * for more.
   */
  const props = defineProps<{
    layers: readonly WorkbenchLayer[];
    visible: readonly string[];
    /** 0–100 per layer; a missing id uses the layer's own opacity. */
    opacity: Readonly<Record<string, number>>;
    /** Chosen values per layer, dot-joined per choice set. */
    options: Readonly<Record<string, string>>;
    notice?: string | null;
    addLabel?: string;
  }>();

  const emit = defineEmits<{
    toggle: [id: string];
    'toggle-group': [group: string, on: boolean];
    opacity: [id: string, value: number];
    option: [id: string, value: string];
    action: [id: string, action: WorkbenchRowAction];
    add: [];
  }>();

  const open = ref<string | null>(null);
  const groups = computed(() => {
    const names = [...new Set(props.layers.map((layer) => layer.group))];
    return names.map((name) => ({
      name,
      layers: props.layers.filter((layer) => layer.group === name),
    }));
  });
  const shown = (id: string): boolean => props.visible.includes(id);
  const groupOn = (layers: readonly WorkbenchLayer[]): boolean =>
    layers.some((layer) => shown(layer.id));
  const percent = (layer: WorkbenchLayer): number =>
    props.opacity[layer.id] ?? Math.round((layer.opacity ?? 1) * 100);
  const chosen = (layer: WorkbenchLayer): string[] => {
    const set = props.options[layer.id]?.split('.') ?? [];
    return (layer.choices ?? []).map(
      (choice, index) => set[index] ?? choice.options[0]?.value ?? '',
    );
  };
  const select = (id: string): void => {
    open.value = open.value === id ? null : id;
  };
</script>

<template>
  <div class="wb-list" data-wb-layers>
    <section v-for="group in groups" :key="group.name" class="wb-group">
      <header class="wb-group-head">
        <button
          type="button"
          class="wb-icon"
          :aria-pressed="groupOn(group.layers)"
          :aria-label="`${groupOn(group.layers) ? 'Hide' : 'Show'} the ${group.name} group`"
          @click="emit('toggle-group', group.name, !groupOn(group.layers))"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path
              d="M8 3C4.5 3 1.5 5.5.5 8c1 2.5 4 5 7.5 5s6.5-2.5 7.5-5C14.5 5.5 11.5 3 8 3Z"
            />
            <circle v-if="groupOn(group.layers)" cx="8" cy="8" r="2.5" />
            <path v-else d="M2 2l12 12" />
          </svg>
        </button>
        <h3 class="wb-group-name">{{ group.name }}</h3>
      </header>
      <ul class="wb-rows">
        <LayerRow
          v-for="layer in group.layers"
          :key="layer.id"
          :layer="layer"
          :visible="shown(layer.id)"
          :opacity="percent(layer)"
          :chosen="chosen(layer)"
          :open="open === layer.id"
          @toggle="emit('toggle', layer.id)"
          @select="select(layer.id)"
          @opacity="emit('opacity', layer.id, $event)"
          @option="emit('option', layer.id, $event)"
          @action="emit('action', layer.id, $event)"
        />
      </ul>
    </section>
    <p v-if="notice" class="wb-notice" role="status">{{ notice }}</p>
    <button type="button" class="wb-add" data-wb-add @click="emit('add')">
      <span aria-hidden="true">+</span> {{ addLabel ?? 'Add data' }}
    </button>
  </div>
</template>
