<script setup lang="ts">
  import DataCard from './DataCard.vue';
  import type { GalleryItem } from './types';

  /**
   * "Add data": every dataset as a card. Preview puts one on the map without
   * adding it (a second Preview or closing the panel takes it off); Add keeps
   * it. The host places the gallery: a side panel on a desktop, the full
   * sheet on a phone.
   */
  defineProps<{
    items: readonly GalleryItem[];
    previewing: string | null;
  }>();
  const emit = defineEmits<{ preview: [id: string]; add: [id: string] }>();
</script>

<template>
  <div class="wb-gallery" data-wb-gallery>
    <DataCard
      v-for="item in items"
      :key="item.id"
      :item="item"
      :previewing="previewing === item.id"
      @preview="emit('preview', item.id)"
      @add="emit('add', item.id)"
    />
  </div>
</template>
