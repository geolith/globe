<script setup lang="ts">
  import type { GalleryItem } from './types';

  /**
   * One dataset as a gallery card: a real thumbnail when one exists (never a
   * stand-in), the name, one line, the coverage, a tag, then Preview and the
   * one primary action.
   */
  defineProps<{ item: GalleryItem; previewing: boolean }>();
  const emit = defineEmits<{ preview: []; add: [] }>();
</script>

<template>
  <article
    class="wb-card"
    :class="{ 'has-image': item.image }"
    :data-wb-card="item.id"
  >
    <img
      v-if="item.image"
      :src="item.image"
      alt=""
      class="wb-card-image"
      loading="lazy"
      width="640"
      height="420"
    />
    <div class="wb-card-body">
      <div class="wb-card-title">
        <h3>{{ item.title }}</h3>
        <span v-if="item.badge" class="wb-badge">{{ item.badge }}</span>
      </div>
      <p class="wb-card-line">{{ item.line }}</p>
      <p class="wb-card-coverage">{{ item.coverage }}</p>
      <div class="wb-card-actions">
        <button
          type="button"
          class="wb-button is-quiet"
          :aria-pressed="previewing"
          :disabled="item.added"
          @click="emit('preview')"
        >
          {{ previewing ? 'Stop preview' : 'Preview' }}
        </button>
        <button
          type="button"
          class="wb-button"
          :disabled="item.added"
          data-wb-card-add
          @click="emit('add')"
        >
          {{ item.added ? 'On the map' : 'Add to map' }}
        </button>
      </div>
    </div>
  </article>
</template>
