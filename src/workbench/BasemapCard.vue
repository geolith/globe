<script setup lang="ts">
  /**
   * The basemap: one of the host's styles (its names) and globe or flat. Only
   * what the host really has is offered; nothing is drawn here.
   */
  defineProps<{
    styles: readonly { readonly id: string; readonly label: string }[];
    basemap: string;
    globe: boolean;
  }>();
  const emit = defineEmits<{
    'update:basemap': [id: string];
    'update:globe': [on: boolean];
  }>();
</script>

<template>
  <div class="wb-basemap" data-wb-basemap>
    <div class="wb-seg" role="radiogroup" aria-label="Basemap">
      <button
        v-for="option in styles"
        :key="option.id"
        type="button"
        role="radio"
        class="wb-seg-item"
        :aria-checked="basemap === option.id"
        @click="emit('update:basemap', option.id)"
      >
        {{ option.label }}
      </button>
    </div>
    <div class="wb-seg" role="radiogroup" aria-label="Projection">
      <button
        type="button"
        role="radio"
        class="wb-seg-item"
        :aria-checked="globe"
        @click="emit('update:globe', true)"
      >
        Globe
      </button>
      <button
        type="button"
        role="radio"
        class="wb-seg-item"
        :aria-checked="!globe"
        @click="emit('update:globe', false)"
      >
        Flat
      </button>
    </div>
  </div>
</template>
