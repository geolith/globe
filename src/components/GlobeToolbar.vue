<script setup lang="ts">
  import { computed } from 'vue';
  import type { GlobeModel } from '../types';
  import type { GlobeTopic } from '../utils/topics';
  import GlobeSegmented from './GlobeSegmented.vue';

  /**
   * What is on the globe: the topic (Rain, Temperature, Wind) and the model that
   * made it. Two short rows of segments, each in one line at 393 px. The names
   * are the catalogue's own; the model names arrive from the page.
   */
  const props = defineProps<{
    topics: readonly GlobeTopic[];
    topicId: string;
    models: readonly GlobeModel[];
    modelId: GlobeModel;
    modelLabels: Readonly<Record<GlobeModel, string>>;
  }>();

  const emit = defineEmits<{
    topic: [id: string];
    model: [model: GlobeModel];
  }>();

  const topicItems = computed(() =>
    props.topics.map((topic) => ({ id: topic.id, label: topic.label })),
  );
  const modelItems = computed(() =>
    props.models.map((id) => ({ id, label: props.modelLabels[id] })),
  );

  const isModel = (value: string): value is GlobeModel =>
    props.models.some((id) => id === value);
</script>

<template>
  <div class="globe-toolbar" data-globe-toolbar>
    <GlobeSegmented
      :items="topicItems"
      :model-value="topicId"
      label="Layer"
      compact
      data-globe-topics
      @update:model-value="emit('topic', $event)"
    />
    <GlobeSegmented
      v-if="modelItems.length > 1"
      :items="modelItems"
      :model-value="modelId"
      label="Forecast model"
      data-globe-models
      @update:model-value="(id) => isModel(id) && emit('model', id)"
    />
  </div>
</template>
