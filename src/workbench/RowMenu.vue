<script setup lang="ts">
  import {
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuPortal,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuRoot,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
  } from 'reka-ui';
  import type { WorkbenchChoice, WorkbenchRowAction } from './types';

  /**
   * A layer row's ⋯ menu for the library's layer list (`VControlLayerGroup`
   * slot `layer-actions`): the layer's choices (a model, a measure) as radio
   * groups, then zoom to, show only this, download, remove. Words and ids
   * are the host's.
   */
  const props = defineProps<{
    title: string;
    choices?: readonly WorkbenchChoice[];
    /** The chosen value per choice set, in set order. */
    chosen: readonly string[];
    actions?: readonly WorkbenchRowAction[];
  }>();
  const emit = defineEmits<{
    /** Every choice set's value, dot-joined (`ecmwf.max`). */
    option: [value: string];
    action: [action: WorkbenchRowAction];
  }>();

  const LABELS: Readonly<Record<WorkbenchRowAction, string>> = {
    zoom: 'Zoom to',
    only: 'Show only this',
    download: 'Download',
    remove: 'Remove',
  };
  const choose = (set: number, value: string): void => {
    const next = [...props.chosen];
    next[set] = value;
    emit('option', next.join('.'));
  };
</script>

<template>
  <DropdownMenuRoot>
    <DropdownMenuTrigger class="wb-icon" :aria-label="`More for ${title}`">
      <svg viewBox="0 0 16 16" aria-hidden="true" class="wb-dots">
        <circle cx="3" cy="8" r="1.3" />
        <circle cx="8" cy="8" r="1.3" />
        <circle cx="13" cy="8" r="1.3" />
      </svg>
    </DropdownMenuTrigger>
    <DropdownMenuPortal>
      <DropdownMenuContent class="wb-menu" align="end" :side-offset="4">
        <template v-for="(set, index) in choices ?? []" :key="set.label">
          <DropdownMenuLabel class="wb-menu-label">{{
            set.label
          }}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            :model-value="chosen[index]"
            @update:model-value="choose(index, String($event))"
          >
            <DropdownMenuRadioItem
              v-for="option in set.options"
              :key="option.value"
              class="wb-menu-item"
              :value="option.value"
              :data-wb-choice="option.value"
            >
              {{ option.label }}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator class="wb-menu-sep" />
        </template>
        <DropdownMenuItem
          v-for="id in actions ?? ['zoom', 'only', 'download', 'remove']"
          :key="id"
          class="wb-menu-item"
          :data-wb-action="id"
          @select="emit('action', id)"
        >
          {{ LABELS[id] }}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenuPortal>
  </DropdownMenuRoot>
</template>
