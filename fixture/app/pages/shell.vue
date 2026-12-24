<script setup lang="ts">
  const CREDIT_LIST = [
    '© OpenStreetMap contributors',
    'NOAA · ECMWF (CC BY 4.0)',
  ];
  const creditsOpen = ref(false);
  import { useQueryClient } from '@tanstack/vue-query';
  import ModelPicker from '~/components/ModelPicker.vue';
  import { fetchDemoStyle } from '~/utils/api/basemap';
  import { fetchFieldGrid, fetchFieldIndex } from '~/utils/api/fields';
  import {
    GlobeCountryChip,
    GlobeSegmented,
    GlobeShell,
    WorkbenchBasemap,
    dayLabel,
  } from '@geolith/globe';
  import '@geolith/globe/workbench.css';
  import {
    VControlLayerGroup,
    VControlTime,
    useLayerControl,
  } from '@geoql/v-maplibre';
  import '@geoql/v-maplibre/style.css';
  import type { GlobeLayer, GlobeModel } from '@geolith/globe';
  import type { StyleSpecification } from 'maplibre-gl';
  import 'maplibre-gl/dist/maplibre-gl.css';
  import '@geolith/globe/style.css';

  // The experience exactly as a host mounts it: catalogue layers with topics
  // and variants, the host's model names, same-origin grid routes. Query:
  // ?scheme=light|dark &layout=dock|stack|rail &country=us|in|world
  // &basemap=demo (a live basemap, for looking) &layer= &model=
  const route = useRoute();
  const segBase = ref('light');
  const segGlobe = ref(true);
  // How often the shell renders its slots (window.__shellRenders): the place
  // slot below calls this on every render of GlobeShell.
  // and the days it showed (window.__shellDays).
  const countRender = (day: number): string => {
    if (import.meta.client) {
      const w = window as unknown as {
        __shellRenders?: number;
        __shellDays?: number[];
      };
      w.__shellRenders = (w.__shellRenders ?? 0) + 1;
      const days = (w.__shellDays ??= []);
      if (days.at(-1) !== day) days.push(day);
    }
    return '';
  };
  // ?layers=1: the library's layer list in the panel (one row on, one off),
  // for the checks on its eye icons.
  const listShown = ref(['rows-on']);
  const listLayers = computed(() =>
    ['rows-on', 'rows-off'].map((id) => ({
      id,
      title: id === 'rows-on' ? 'Rain forecast' : 'Greenness',
      group: 'demo',
      type: 'custom' as const,
      visible: listShown.value.includes(id),
      adapter: {
        setVisible: (on: boolean) => {
          listShown.value = on
            ? [...new Set([...listShown.value, id])]
            : listShown.value.filter((x) => x !== id);
        },
        setOpacity: () => {},
        getOpacity: () => 1,
      },
    })),
  );
  const layerList = useLayerControl({
    layers: listLayers,
    groups: [{ id: 'demo', title: 'Forecast' }],
    map: ref(null),
  });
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
  // ?countries=1: two country points as the planet tiles hold them, under the
  // Protomaps 5.7 `places_country` label (its text is `name:en` only, no
  // fallback), with the demo glyphs. One carries `name:en`, one only its
  // local name: the first is drawn in English, the second not at all (never
  // in its local script). Guards the world view's country names.
  const countryPoint = (
    lon: number,
    lat: number,
    properties: Record<string, string | number>,
  ) => ({
    type: 'Feature' as const,
    properties,
    geometry: { type: 'Point' as const, coordinates: [lon, lat] },
  });
  const COUNTRY_POINTS = {
    type: 'FeatureCollection' as const,
    features: [
      countryPoint(104, 35, {
        kind: 'country',
        name: '中国',
        'name:en': 'China',
        min_zoom: 2,
      }),
      countryPoint(78, 22, { kind: 'country', name: 'भारत', min_zoom: 2 }),
    ],
  };
  const countryLayers = (): StyleSpecification['layers'] =>
    route.query.countries === '1'
      ? [
          {
            id: 'places_country',
            type: 'symbol',
            source: 'places',
            filter: ['==', ['get', 'kind'], 'country'],
            layout: {
              'text-field': [
                'format',
                ['coalesce', ['get', 'name:en'], ['get', 'name:en']],
                {},
              ],
              'text-font': ['Open Sans Semibold'],
              'text-size': 14,
              'text-transform': 'uppercase',
            },
            paint: {
              'text-color': scheme.value === 'dark' ? '#c7cdd1' : '#4a5258',
            },
          },
        ]
      : [];
  const bare = (): StyleSpecification => ({
    version: 8,
    ...(route.query.countries === '1'
      ? {
          glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        }
      : {}),
    sources: {
      labels: {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      },
      ...(route.query.countries === '1'
        ? { places: { type: 'geojson' as const, data: COUNTRY_POINTS } }
        : {}),
    },
    layers: [
      {
        id: 'ground',
        type: 'background',
        paint: { 'background-color': GROUND[scheme.value] },
      },
      // An empty label layer: the weather must be drawn before it.
      { id: 'labels', type: 'symbol', source: 'labels' },
      ...countryLayers(),
    ],
  });

  const style = shallowRef<StyleSpecification>(bare());
  // ?host=deep: the style held deep-reactive by the host (a ref) and bound
  // to the deprecated `style` prop, and the host re-rendering on every day
  // the shell reports, as a page does: the worst case a host can build.
  const deepStyle = ref<StyleSpecification>(bare());
  const deep = route.query.host === 'deep';
  const hostDay = ref(-1);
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
  const exp = useTemplateRef<{
    select: (id: string) => void;
    map: import('maplibre-gl').Map | null;
  }>('exp');
  // The map, for the checks that read the camera and the chosen outline.
  watch(
    () => exp.value?.map,
    (map) => {
      if (map) (window as unknown as { __globeMap?: unknown }).__globeMap = map;
    },
  );
  const frame = computed(() => String(route.query.frame ?? ''));
  onMounted(() => {
    if (route.query.select === '1')
      setTimeout(
        () => exp.value?.select('demo-district'),
        Number(route.query.after ?? 4000),
      );
  });
  // ?districts=1: the synthetic district tiles (one area, `demo-district`).
  const districtSource = computed(() =>
    route.query.districts === '1' && import.meta.client
      ? {
          country: 'in',
          url: `${window.location.origin}/data/areas/{z}/{x}/{y}`,
        }
      : null,
  );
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
    :class="{ dark: scheme === 'dark' }"
    :data-scheme="scheme"
  >
    <ClientOnly>
      <div class="shell-frame">
        <GlobeShell
          ref="exp"
          :layers="LAYERS"
          :model-labels="MODEL_LABELS"
          :data-source="SOURCE"
          :fetch-json="fetchJson"
          :fetch-bytes="fetchBytes"
          :map-style="deep ? undefined : style"
          :style="deep ? deepStyle : undefined"
          :scheme="scheme"
          :centroid="centroid"
          :district="districtSource"
          :reduced-motion="reduced"
          :start="{ layerId: String($route.query.layer ?? 'forecast-rain') }"
          title="Forecast"
          :attribution="CREDIT_LIST"
          @credits="creditsOpen = true"
          @day="hostDay = $event"
        >
          <template #place="g">
            <span hidden data-fixture-render-count>{{
              countRender(Math.round(g.position))
            }}</span>
            <GlobeCountryChip
              :countries="COUNTRIES"
              :country="country"
              @pick="onCountry"
            />
          </template>
          <template #cta>
            <a class="globe-cta-link" href="#free"
              ><strong>Free plan, no card</strong
              ><span>Open this map in your console</span></a
            >
          </template>
          <template #controls="g">
            <GlobeSegmented
              :items="g.topics.map((t) => ({ id: t.id, label: t.label }))"
              :model-value="g.topicId"
              label="Topic"
              compact
              @update:model-value="g.selectTopic"
            />
          </template>
          <template #legend="g">
            <ModelPicker
              :model="g.model"
              :models="g.models"
              :model-labels="g.modelLabels"
              :set-model="g.setModel"
            />
          </template>
          <template #time="g">
            <VControlTime
              position="inline"
              title="Day (UTC)"
              :steps="
                g.days.map((iso: string) => ({
                  label: dayLabel(iso),
                  value: iso,
                }))
              "
              :model-value="Math.round(g.position)"
              :max-tick-labels="2"
              @update:model-value="g.setDay"
            />
          </template>
          <template #more>
            <VControlLayerGroup
              v-if="$route.query.layers === '1'"
              :control="layerList"
              position="inline"
              title="Layers"
              data-fixture-layer-list
            />
            <div v-if="$route.query.tall" class="demo-tall">
              A long layer list
            </div>
          </template>
          <template #detail-header>
            <h3 class="demo-detail-title" data-demo-detail-title>
              Nashik, Maharashtra
            </h3>
          </template>
          <template #detail="{ close }">
            <div class="demo-panel">
              <button type="button" class="demo-close" @click="close">
                Close
              </button>
              <h3>Nashik, Maharashtra</h3>
              <!-- ?tall=1: a long area panel, taller than the map. -->
              <template v-if="route.query.tall === '1'">
                <p v-for="n in 40" :key="n" data-demo-line>
                  Day {{ n }}: a line of the area's numbers.
                </p>
              </template>
            </div>
          </template>
        </GlobeShell>
        <span hidden data-host-day>{{ hostDay }}</span>
        <!-- The host's full source list ("Credits" on the map opens it). -->
        <ul v-if="creditsOpen" class="fixture-credits" data-fixture-credits>
          <li v-for="line in CREDIT_LIST" :key="line">{{ line }}</li>
        </ul>
      </div>
    </ClientOnly>
    <!-- ?seg=1: the workbench's segmented choice (the tab style). -->
    <div
      v-if="$route.query.seg === '1'"
      class="wb fixture-seg"
      data-fixture-seg
    >
      <WorkbenchBasemap
        :styles="[
          { id: 'light', label: 'Light' },
          { id: 'dark', label: 'Dark' },
        ]"
        :basemap="segBase"
        :globe="segGlobe"
        @update:basemap="segBase = $event"
        @update:globe="segGlobe = $event"
      />
    </div>
  </main>
</template>

<style>
  .fixture-credits {
    position: fixed;
    top: 4rem;
    left: 1rem;
    z-index: 100;
    padding: 0.5rem 1rem;
    background: #fafafa;
    color: #111;
    font-size: 12px;
  }
  .shell-frame {
    position: fixed;
    inset: 0;
  }
  .shell-model {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    margin-top: 0.5rem;
    font-size: 0.75rem;
  }
  /* The model select follows the host theme (it was the browser's white
     control in dark) and is the control height with the brand type. */
  .shell-model select {
    min-height: var(--control-height, 2.75rem);
    padding: 0 0.5rem 0 var(--control-padding, 1rem);
    border: 1px solid var(--border, oklch(0.84 0.005 250));
    border-radius: 0;
    background-color: var(--card, oklch(0.985 0.003 100));
    color: var(--foreground, oklch(0.22 0.012 250));
    font-family: var(--control-font, inherit);
    font-size: var(--control-text, 0.875rem);
    font-weight: var(--control-weight, 500);
  }
  .exp-page.dark .shell-model select {
    color-scheme: dark;
  }
  .demo-panel {
    padding: 1rem;
  }
  /* A dark host's tokens (the console's dark scheme, in oklch): the shell
     reads --card / --foreground / --border / --muted-foreground. */
  .exp-page.dark {
    --card: oklch(0.225 0.009 70);
    --foreground: oklch(0.96 0.008 85);
    --border: oklch(0.33 0.01 240);
    --muted-foreground: oklch(0.7 0.012 240);
    --primary: oklch(0.6 0.11 180);
  }
  .fixture-seg {
    position: fixed;
    left: 0.75rem;
    right: 0.75rem;
    top: 4.5rem;
    z-index: 50;
    max-width: 20rem;
  }
</style>
