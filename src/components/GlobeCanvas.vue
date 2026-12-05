<script setup lang="ts">
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import type { Grid } from '@geoql/maplibre-gl-weather';
  import type { DistrictSource, GlobeCanvasProps, WindPair } from '../types';
  import GlobeSkeleton from './GlobeSkeleton.vue';
  import { useGlobeMap } from '../composables/use-globe-map';

  /**
   * The globe itself. It draws the skeleton until the caller's data is ready,
   * mounts a WebGL map only where its host has a size, and rotates slowly until
   * the visitor touches it. `data-globe` carries the caller's status: it is what
   * the 2.5 s budget waits for.
   */
  const props = withDefaults(defineProps<GlobeCanvasProps>(), {
    centroid: null,
    reducedMotion: false,
    frames: () => [],
    mix: 0,
    palette: null,
    wind: null,
    district: null,
  });

  const emit = defineEmits<{
    idle: [];
    select: [areaId: string];
  }>();

  const host = ref<HTMLElement | null>(null);
  const frames = ref<readonly Grid[]>(props.frames);
  const mix = ref<number>(props.mix);
  const wind = ref<WindPair | null>(props.wind);
  const district = ref<DistrictSource | null>(props.district);
  const mountWhen = ref(props.status === 'ready');

  const globe = useGlobeMap({
    host,
    style: props.style,
    centroid: props.centroid,
    reducedMotion: props.reducedMotion,
    source: props.dataSource,
    frames,
    mix,
    palette: props.palette,
    wind,
    district,
    mountWhen,
    onIdle: () => emit('idle'),
    onSelect: (areaId: string) => emit('select', areaId),
  });

  watch(
    () => props.frames,
    (value) => {
      frames.value = value;
    },
  );
  watch(
    () => props.mix,
    (value) => {
      mix.value = value;
    },
  );
  watch(
    () => props.wind,
    (value) => {
      wind.value = value;
    },
  );
  watch(
    () => props.district,
    (value) => {
      district.value = value;
    },
  );
  watch(
    () => props.status,
    (value) => {
      mountWhen.value = value === 'ready';
    },
  );

  onMounted(() => {
    if (props.status === 'ready') void globe.mount();
  });
  onBeforeUnmount(() => globe.dispose());
</script>

<template>
  <div ref="host" class="globe-canvas" :data-globe="status" data-globe-host>
    <GlobeSkeleton v-if="status === 'loading'" />
  </div>
</template>
