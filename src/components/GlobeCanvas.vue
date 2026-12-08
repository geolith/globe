<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref, toValue } from 'vue';
  import type { GlobeCanvasProps } from '../types';
  import type { GlobePoint } from '../composables/use-globe-map';
  import GlobeSkeleton from './GlobeSkeleton.vue';
  import { useGlobeMap } from '../composables/use-globe-map';

  /**
   * The globe itself: the skeleton until the caller's data is ready, then one
   * WebGL map, mounted only where its host has a size. `data-globe*` carries
   * what the map holds (its own status, zoom, layers): QA and the 2.5 s budget
   * read them, and nothing else does.
   */
  const props = withDefaults(defineProps<GlobeCanvasProps>(), {
    scheme: 'light',
    centroid: null,
    reducedMotion: false,
    frames: () => [],
    mix: 0,
    palette: null,
    wind: null,
    particles: true,
    district: null,
    immersive: false,
  });

  const emit = defineEmits<{
    idle: [];
    select: [areaId: string];
    point: [point: GlobePoint | null];
  }>();

  const host = ref<HTMLElement | null>(null);
  const frames = computed(() => props.frames);
  const mix = computed(() => toValue(props.mix));
  const wind = computed(() => props.wind);
  const district = computed(() => props.district);
  const mountWhen = computed(() => props.status === 'ready');

  const globe = useGlobeMap({
    host,
    style: () => props.style,
    scheme: () => props.scheme,
    centroid: () => props.centroid,
    reducedMotion: props.reducedMotion,
    immersive: props.immersive,
    source: props.dataSource,
    frames,
    mix,
    palette: () => props.palette,
    wind,
    particles: () => props.particles,
    district,
    mountWhen,
    onIdle: () => emit('idle'),
    onSelect: (areaId: string) => emit('select', areaId),
    onPoint: (point) => emit('point', point),
  });

  // A page can be laid out after the data arrives (a hidden pane, a font that
  // reflows the grid): the composable keeps watching the host's size and mounts
  // when it has one, so a pane that is laid out later still draws.
  onMounted(() => {
    if (props.status === 'ready') void globe.mount();
  });
  onBeforeUnmount(() => {
    emit('point', null);
    globe.dispose();
  });
</script>

<template>
  <div
    ref="host"
    class="globe-canvas"
    :data-globe="globe.status.value"
    :data-globe-status="globe.status.value"
    :data-globe-zoom="globe.zoom.value.toFixed(1)"
    :data-globe-layers="globe.layers.value"
    :data-globe-error="globe.error.value ?? ''"
    data-globe-host
    role="img"
    aria-label="The world with the chosen weather layer. Zoom in and choose a district for its numbers."
  >
    <GlobeSkeleton v-if="globe.status.value !== 'ready'" />
  </div>
</template>
