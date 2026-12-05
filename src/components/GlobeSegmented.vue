<script setup lang="ts">
  import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui';

  /**
   * One choice out of a few, in one row: a segmented control. A segment is never
   * deselected (there is always a topic, a model), the row never wraps, and the
   * first word of a label can stand alone in a narrow bar (`Rain forecast` is
   * `Rain` on a phone) through the `data-globe-rest` span the stylesheet hides.
   */
  interface Segment {
    readonly id: string;
    readonly label: string;
    readonly disabled?: boolean;
  }

  const props = defineProps<{
    items: readonly Segment[];
    modelValue: string;
    /** The group's accessible name. */
    label: string;
    /** Show only a label's first word when the bar is narrow. */
    compact?: boolean;
  }>();

  const emit = defineEmits<{ 'update:modelValue': [id: string] }>();

  const onChange = (value: unknown): void => {
    if (typeof value === 'string' && value !== '' && value !== props.modelValue)
      emit('update:modelValue', value);
  };

  const first = (text: string): string => text.split(' ')[0] ?? text;
  const rest = (text: string): string => text.slice(first(text).length);
</script>

<template>
  <ToggleGroupRoot
    class="globe-seg"
    type="single"
    :model-value="modelValue"
    :aria-label="label"
    @update:model-value="onChange"
  >
    <ToggleGroupItem
      v-for="item in items"
      :key="item.id"
      class="globe-seg-item"
      :value="item.id"
      :disabled="item.disabled"
      :title="item.label"
      :aria-label="item.label"
    >
      <template v-if="compact"
        >{{ first(item.label)
        }}<span class="globe-seg-rest" data-globe-rest>{{
          rest(item.label)
        }}</span></template
      >
      <template v-else>{{ item.label }}</template>
    </ToggleGroupItem>
  </ToggleGroupRoot>
</template>
