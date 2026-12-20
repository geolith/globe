<script setup lang="ts">
  import { useQueryClient } from '@tanstack/vue-query';
  import { fetchDemoStyle } from '~/utils/api/basemap';
  import { fetchFieldGrid, fetchFieldIndex } from '~/utils/api/fields';
  import { GlobeExperience } from '@geolith/globe';
  import type { GlobeLayer, GlobeModel } from '@geolith/globe';
  import type { StyleSpecification } from 'maplibre-gl';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import '@geolith/globe/style.css';

  // The experience exactly as a host mounts it: catalogue layers with topics
  // and variants, the host's model names, same-origin grid routes. Query:
  // ?scheme=light|dark &layout=dock|stack|rail &country=us|in|world
  // &basemap=demo (a live basemap, for looking) &layer= &model=
  const route = useRoute();
  const scheme = computed(() =>
    route.query.scheme === 'light' ? 'light' : 'dark',
  );
  const layout = computed(() => {
    const value = route.query.layout;
    return value === 'stack' || value === 'rail' ? value : 'dock';
  });
  const PLACES: Record<string, [number, number]> = {
    us: [-98.5, 39.8],
    in: [78.9, 22.6],
    de: [10.4, 51.1],
    br: [-52, -10],
    au: [134, -25],
  };
  const centroid = computed(
    () => picked.value ?? PLACES[String(route.query.country)] ?? null,
  );

  const both: GlobeModel[] = ['ecmwf-ifs', 'gfs'];
  const LAYERS: readonly GlobeLayer[] = [
    {
      id: 'forecast-rain',
      label: 'Rain forecast',
      kind: 'field',
      models: both,
      fields: ['rain'],
      topic: 'rain-forecast',
      topicLabel: 'Rain forecast',
    },
    {
      id: 'forecast-tmax',
      label: 'Temperature forecast',
      kind: 'field',
      models: both,
      fields: ['tmax'],
      topic: 'temperature-forecast',
      topicLabel: 'Temperature forecast',
      variant: 'Max',
    },
    {
      id: 'forecast-tmin',
      label: 'Temperature forecast',
      kind: 'field',
      models: both,
      fields: ['tmin'],
      topic: 'temperature-forecast',
      topicLabel: 'Temperature forecast',
      variant: 'Min',
    },
    {
      id: 'wind',
      label: 'Wind forecast',
      kind: 'field',
      models: both,
      fields: ['wind-u'],
      topic: 'wind-forecast',
      topicLabel: 'Wind forecast',
    },
  ];
  const MODEL_LABELS: Record<GlobeModel, string> = {
    'ecmwf-ifs': 'ECMWF',
    gfs: 'NOAA',
  };
  const SOURCE = {
    indexUrl: (model: string, field: string) =>
      `/data/fields/${model}/${field}/index.json`,
    gridUrl: (model: string, field: string, run: string, day: string) =>
      `/data/fields/${model}/${field}/${run}/${day}`,
  };
  const queryClient = useQueryClient();
  const fetchJson = (url: string): Promise<unknown> =>
    queryClient.fetchQuery({
      queryKey: ['fields', 'index', url],
      queryFn: () => fetchFieldIndex(url),
    });
  const fetchBytes = (url: string): Promise<Uint8Array> =>
    queryClient.fetchQuery({
      queryKey: ['fields', 'grid', url],
      queryFn: () => fetchFieldGrid(url),
      staleTime: Infinity,
    });

  const GROUND = { light: '#e9ece8', dark: '#10181d' } as const;
  const bare = (): StyleSpecification => ({
    version: 8,
    sources: {
      labels: {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
    },
    layers: [
      {
        id: 'ground',
        type: 'background',
        paint: { 'background-color': GROUND[scheme.value] },
      },
      // An empty label layer: the weather must be drawn before it.
      { id: 'labels', type: 'symbol', source: 'labels' },
    ],
  });

  const style = shallowRef<StyleSpecification>(bare());
  onMounted(async () => {
    if (route.query.basemap !== 'demo') return;
    const base = await queryClient.fetchQuery({
      queryKey: ['basemap', 'demo-style'],
      queryFn: () =>
        fetchDemoStyle('https://demotiles.maplibre.org/style.json'),
    });
    const dark = scheme.value === 'dark';
    style.value = {
      ...base,
      layers: base.layers.map((layer) => {
        const paint = {
          ...(layer.paint as Record<string, unknown> | undefined),
        };
        if (layer.type === 'background')
          paint['background-color'] = dark ? '#0c1318' : '#dfe6e8';
        if (layer.id === 'coastline')
          paint['line-color'] = dark ? '#566872' : '#7c8b92';
        if (layer.id === 'countries-boundary')
          paint['line-color'] = dark ? '#3a4a53' : '#a6b1b6';
        if (layer.id === 'countries-fill')
          paint['fill-color'] = dark ? '#16222a' : '#eef0ec';
        if (layer.type === 'symbol') {
          paint['text-color'] = dark ? '#d9dfe2' : '#26333b';
          paint['text-halo-color'] = dark ? '#0c1318' : '#f2f4f1';
          paint['text-halo-width'] = 1.4;
        }
        return { ...layer, paint } as typeof layer;
      }),
    };
  });
  const reduced = ref(false);
  onMounted(() => {
    reduced.value =
      route.query.motion === 'reduce' ||
      matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const COUNTRIES = [
    { code: 'in', name: 'India', note: 'districts' },
    { code: 'us', name: 'United States', note: 'districts' },
    { code: 'de', name: 'Germany' },
    { code: 'br', name: 'Brazil' },
    { code: 'au', name: 'Australia' },
  ];
  const exp = useTemplateRef<{ select: (id: string) => void }>('exp');
  const frame = computed(() => String(route.query.frame ?? ''));
  onMounted(() => {
    if (route.query.select === '1')
      setTimeout(
        () => exp.value?.select('demo-district'),
        Number(route.query.after ?? 4000),
      );
  });
  const late = route.query.late === '1';
  const enabledNow = ref(!late);
  onMounted(() => {
    if (late) setTimeout(() => (enabledNow.value = true), 1500);
  });
  const lastDay = ref(-1);
  const closed = ref(0);
  const told = ref<string[]>([]);
  const country = ref(String(route.query.country ?? 'in'));
  const picked = ref<readonly [number, number] | null>(null);
  const onCountry = (code: string): void => {
    country.value = code;
    picked.value = PLACES[code] ?? null;
  };
</script>

<template>
  <main
    class="exp-page"
    :data-frame="frame"
    :class="{ dark: scheme === 'dark' }"
    :data-scheme="scheme"
  >
    <ClientOnly>
      <div class="exp-frame">
        <GlobeExperience
          ref="exp"
          :layers="LAYERS"
          :model-labels="MODEL_LABELS"
          :data-source="SOURCE"
          :fetch-json="fetchJson"
          :fetch-bytes="fetchBytes"
          :style="style"
          :scheme="scheme"
          :centroid="centroid"
          :reduced-motion="reduced"
          :enabled="enabledNow"
          :start="{
            layerId: String($route.query.layer ?? 'forecast-rain'),
            day:
              route.query.day === undefined
                ? undefined
                : Number(route.query.day),
          }"
          :immersive="$route.query.immersive === '1'"
          :countries="COUNTRIES"
          :country="country"
          @country="onCountry"
          @day="lastDay = $event"
          @close="closed++"
          @interact="told.push($event)"
        >
          <template v-if="$route.query.cta === '1'" #cta>
            <a class="globe-cta-link" href="#free"
              ><strong>Get a free key</strong
              ><span>50,000 map tiles a month</span></a
            >
          </template>
          <template #credit
            >Forecasts: NOAA GFS (public domain), ECMWF IFS (CC BY
            4.0).</template
          >
          <template #panel="{ close }">
            <div class="demo-panel">
              <button type="button" class="demo-close" @click="close">
                Close
              </button>
              <h3>Nashik, Maharashtra</h3>
              <p class="demo-big">42 mm <span>rain, Mon 7 Dec</span></p>
              <ol class="demo-days">
                <li v-for="(v, i) in [42, 18, 6, 0, 0, 3, 11]" :key="i">
                  <span>{{
                    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]
                  }}</span>
                  <i :style="{ width: v * 2 + 'px' }"></i>{{ v }}
                </li>
              </ol>
              <button type="button" class="demo-dl">
                Download this district (JSON)
              </button>
            </div>
          </template>
          <template #more>
            <div class="demo-panel">
              <h3>Downloads</h3>
              <p>India · rainfall, greenness · CSV, Parquet, GeoJSON</p>
              <button type="button" class="demo-dl">
                Download country CSV
              </button>
            </div>
          </template>
        </GlobeExperience>
        <output hidden data-fixture-day>{{ lastDay }}</output>
        <output hidden data-fixture-closed>{{ closed }}</output>
        <output hidden data-fixture-told>{{ told.join(',') }}</output>
      </div>
    </ClientOnly>
  </main>
</template>

<style>
  .demo-panel {
    padding: 1rem;
    display: grid;
    gap: 0.5rem;
  }
  .demo-panel h3 {
    margin: 0;
    font-size: 1rem;
  }
  .demo-big {
    font-size: 2rem;
    font-weight: 700;
    margin: 0;
  }
  .demo-big span {
    font-size: 0.8rem;
    font-weight: 400;
    color: var(--muted-foreground);
  }
  .demo-days {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 4px;
    font-size: 0.8rem;
  }
  .demo-days li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .demo-days span {
    width: 2rem;
    color: var(--muted-foreground);
  }
  .demo-days i {
    display: block;
    height: 8px;
    background: var(--primary);
  }
  .demo-dl,
  .demo-close {
    min-height: 2.75rem;
    border: 1px solid var(--border);
    background: var(--foreground);
    color: var(--card);
    font: inherit;
  }
  .demo-close {
    justify-self: end;
    background: none;
    color: var(--foreground);
  }
  /* A console frame around the experience: sidebar, top bar, content bleed. */
  .exp-page[data-frame='console'] .exp-frame {
    display: grid;
    grid-template-columns: 15rem 1fr;
    grid-template-rows: 3.5rem 1fr;
    height: 100dvh;
  }
  .exp-page[data-frame='console'] .exp-frame::before {
    content: 'geolith cloud';
    grid-row: 1 / 3;
    padding: 1rem;
    font-size: 0.9rem;
    font-weight: 700;
    background: var(--card);
    border-right: 1px solid var(--border);
  }
  .exp-page[data-frame='console'] .exp-frame > * {
    grid-column: 2;
    grid-row: 2;
    min-height: 0;
  }
  .exp-page[data-frame='console'] .exp-frame::after {
    content: 'Data';
    grid-column: 2;
    grid-row: 1;
    display: flex;
    align-items: center;
    padding: 0 1rem;
    font-weight: 600;
    border-bottom: 1px solid var(--border);
    background: var(--background);
    order: -1;
  }
  @media (max-width: 760px) {
    .exp-page[data-frame='console'] .exp-frame {
      grid-template-columns: 1fr;
    }
    .exp-page[data-frame='console'] .exp-frame::before {
      display: none;
    }
    .exp-page[data-frame='console'] .exp-frame > *,
    .exp-page[data-frame='console'] .exp-frame::after {
      grid-column: 1;
    }
  }
  body {
    margin: 0;
  }
  .exp-page {
    --background: oklch(0.97 0.004 100);
    --foreground: oklch(0.22 0.012 250);
    --card: oklch(0.985 0.003 100);
    --border: oklch(0.84 0.006 250);
    --muted: oklch(0.93 0.005 250);
    --muted-foreground: oklch(0.48 0.01 250);
    --primary: oklch(0.56 0.1 175);
    --primary-foreground: oklch(0.98 0.004 100);
    --radius: 0px;
    font-family: system-ui, sans-serif;
    min-height: 100dvh;
    background: var(--background);
    color: var(--foreground);
  }
  .exp-page.dark {
    --background: oklch(0.2 0.012 240);
    --foreground: oklch(0.95 0.006 100);
    --card: oklch(0.25 0.014 240);
    --border: oklch(0.36 0.015 240);
    --muted: oklch(0.28 0.014 240);
    --muted-foreground: oklch(0.72 0.01 240);
    --primary: oklch(0.7 0.11 175);
    --primary-foreground: oklch(0.2 0.012 240);
  }
  .exp-frame {
    height: 100dvh;
  }
</style>
