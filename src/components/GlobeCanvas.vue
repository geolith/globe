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

  // A page can be laid out after the data arrives (a hidden pane, a font that
  // reflows the grid): keep watching the host's size and mount when it has one.
  let resize: ResizeObserver | null = null;

  onMounted(() => {
    // The composable mounts when mountWhen flips (and keeps watching the host's
    // size), so a pane that is laid out later still draws.
    if (typeof ResizeObserver === 'undefined') return;
    resize = new ResizeObserver(() => {
      if (props.status !== 'ready' || globe.map.value !== null) return;
      const rect = host.value?.getBoundingClientRect();
      if (rect === undefined || rect.width === 0 || rect.height === 0) return;
      void globe.mount();
    });
    if (host.value !== null) resize.observe(host.value);
  });
  onBeforeUnmount(() => {
    resize?.disconnect();
    resize = null;
    globe.dispose();
  });
</script>

<template>
  <div
    ref="host"
    class="globe-canvas"
    :style="{ position: 'relative', width: '100%', height: '100%' }"
    :data-globe="globe.status.value"
    :data-globe-error="globe.error.value ?? ''"
    data-globe-host
  >
    <GlobeSkeleton v-if="globe.status.value !== 'ready'" />
  </div>
</template>
