<script setup lang="ts">
  import { onBeforeUnmount, onMounted, shallowRef, ref } from 'vue';
  import { decodeGrid } from '@geoql/maplibre-gl-weather';
  import type { Grid } from '@geoql/maplibre-gl-weather';
  import { GlobeCanvas, useGlobeMap } from '@geolith/globe';
  import type { GlobeDataSource, GlobeLayer, WindPair } from '@geolith/globe';
  import type { StyleSpecification } from 'maplibre-gl';

  const STYLE: StyleSpecification = {
    version: 8,
    sources: {},
    layers: [
      {
        id: 'ground',
        type: 'background',
        paint: { 'background-color': '#0b1216' },
      },
    ],
  };

  const LAYERS: readonly GlobeLayer[] = [
    {
      id: 'forecast-rain',
      label: 'Rain forecast',
      kind: 'field',
      models: ['ecmwf-ifs'],
      fields: ['rain'],
    },
  ];

  const SOURCE: GlobeDataSource = {
    indexUrl: (model, field) => `/data/fields/${model}/${field}/index.json`,
    gridUrl: (model, field, run, day) =>
      `/data/fields/${model}/${field}/${run}/${day}`,
  };

  const meta = {
    field: 'tmax' as const,
    run: '2026-12-05T00Z',
    day: '2026-12-05',
    width: 4,
    height: 2,
    lonMin: -180,
    latMax: 90,
    step: 90,
    scale: 0.5,
    offset: -20,
    unit: '°C',
  };

  const frame = (bytes: number[]): Grid =>
    decodeGrid(new Uint8Array(bytes), { ...meta, width: 4, height: 2 });

  // Two frames at different values, so a blend is visible if the layers wire.
  const frames = ref<readonly Grid[]>([
    frame([10, 40, 80, 120, 20, 50, 90, 130]),
    frame([20, 60, 100, 140, 30, 70, 110, 150]),
  ]);
  const wind = ref<WindPair | null>({
    u: frame([40, 50, 60, 70, 45, 55, 65, 75]),
    v: frame([80, 90, 100, 110, 85, 95, 105, 115]),
  });

  /** The console's shape: its own host div, its own composable call. */
  const consoleHost = ref<HTMLElement | null>(null);
  const consolePane = ref(0);
  const consoleStatus = ref<'loading' | 'ready' | 'error'>('loading');
  const consoleError = ref<string | null>(null);
  const consoleMounts = ref(0);
  const dataReady = ref(false);

  const globe = useGlobeMap({
    host: consoleHost,
    style: STYLE,
    centroid: null,
    reducedMotion: true,
    source: SOURCE,
    frames,
    mix: ref(0),
    palette: null,
    wind,
    district: shallowRef(null),
    mountWhen: dataReady,
    onIdle: () => undefined,
  });

  watch(globe.map, (map) => {
    if (map !== null) consoleMounts.value += 1;
  });

  // Data first (as the console's fetch does), then the grid sizes the pane a
  // beat later — the sequence that left the live console with 0 canvases.
  let timers: ReturnType<typeof setTimeout>[] = [];
  onMounted(() => {
    timers.push(
      setTimeout(() => {
        dataReady.value = true;
        consoleStatus.value = 'ready';
        void globe.mount();
      }, 150),
      setTimeout(() => {
        consolePane.value = 320;
      }, 600),
    );
  });
  onBeforeUnmount(() => {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    globe.dispose();
  });

  const componentStatus = ref<'loading' | 'ready'>('loading');
  onMounted(() => {
    setTimeout(() => {
      componentStatus.value = 'ready';
    }, 150);
  });
  const componentPane = ref(0);
  onMounted(() => {
    setTimeout(() => {
      componentPane.value = 320;
    }, 700);
  });
</script>

<template>
  <main>
    <h1>globe fixture</h1>

    <section id="console-shape">
      <p>console shape · mounts {{ consoleMounts }}</p>
      <div
        ref="consoleHost"
        data-console-host
        :data-globe-status="consoleStatus"
        :data-globe-mounts="consoleMounts"
        :data-globe-error="consoleError ?? ''"
        :style="{
          height: `${consolePane}px`,
          width: '100%',
          maxWidth: '640px',
        }"
      />
    </section>

    <section id="component-shape">
      <p>component shape</p>
      <div
        :style="{
          height: `${componentPane}px`,
          width: '100%',
          maxWidth: '640px',
        }"
      >
        <GlobeCanvas
          :layers="LAYERS"
          :data-source="SOURCE"
          :style="STYLE"
          :status="componentStatus"
          :frames="frames"
          :wind="wind"
          :reduced-motion="true"
          data-component-canvas
        />
      </div>
    </section>
  </main>
</template>
