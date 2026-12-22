<script setup lang="ts">
  import { computed, onBeforeUnmount, onMounted, ref, toRaw, watch } from 'vue';
  import { sameStyle } from '../utils/same-style';
  import { readoutPlace } from '../utils/readout-place';
  import { sheetParts } from '../utils/sheet';
  import {
    VControlLegend,
    VControlNavigation,
    VControlScale,
    VControlAttribution,
    VMap,
    VSky,
    VMapPanel,
  } from '@geoql/v-maplibre';
  import type { GradientLegendItem } from '@geoql/v-maplibre';
  import type {
    Map as MapLibreMap,
    MapOptions,
    StyleSpecification,
  } from 'maplibre-gl';
  import type { GlobePoint } from '../composables/use-globe-map';
  import { useGlobeMap } from '../composables/use-globe-map';
  import { useGlobeExperience } from '../composables/use-globe-experience';
  import { immersiveOpening } from '../utils/camera';
  import {
    initialLayers,
    setLayer,
    setOpacity,
    setVisible,
    showTopic,
  } from '../utils/layer-model';
  import type { GlobeLayers, GlobeLayerSlot, GlobeShellProps } from '../types';
  import { englishLabels } from '../utils/labels';
  import {
    CREDITS_HREF,
    SHORT_CREDIT,
    withoutSourceCredits,
  } from '../utils/credit';
  import { dayLabel, runLabel } from '../utils/dates';
  import GlobeLegend from './GlobeLegend.vue';
  import GlobeReadout from './GlobeReadout.vue';

  /**
   * The map as the page: `VMap` from `@geoql/v-maplibre` with the globe
   * projection and its sky, the library's own controls (navigation, scale, a
   * gradient legend), and the weather drawn as custom layers inside it. What a
   * host shows on top is slots: a place picker, a call to action, the controls
   * of its choice, the time bar and the detail of an area. On a narrow pane the
   * controls, the time and the detail live in one bottom sheet whose collapsed
   * row keeps the map at least 80 % of the stage; on a wide one they float.
   */
  const props = withDefaults(defineProps<GlobeShellProps>(), {
    scheme: 'light',
    centroid: null,
    district: null,
    reducedMotion: false,
    enabled: true,
    start: undefined,
    navigation: true,
    peekTopics: true,
    attribution: undefined,
  });

  const emit = defineEmits<{
    layer: [layerId: string];
    model: [model: string];
    day: [index: number];
    select: [areaId: string];
    close: [];
    ready: [];
    interact: [kind: 'topic' | 'model' | 'day' | 'play' | 'district'];
    /** The peek row's day was tapped: the sheet opens on the time control. */
    time: [];
    /** "Credits" on the map was tapped: the host opens its full source list. */
    credits: [];
  }>();

  // The host's style: `mapStyle`, or the deprecated `style` (Vue copies a
  // reactive object bound to `style` on every render of the host).
  const hostStyle = (): StyleSpecification =>
    (props.mapStyle ?? props.style) as StyleSpecification;
  // With a credit (attribution) the map shows one short line; the sources'
  // own credit lines move behind "Credits" (the host's list), also after a
  // theme change. Built once per style: the same style (or a copy of it)
  // gives back the same object, so the map is never reloaded for it.
  let creditInput: StyleSpecification | null = null;
  let creditOutput: StyleSpecification | null = null;
  const mapStyle = (): StyleSpecification => {
    const style = hostStyle();
    if (!props.attribution || props.attribution.length === 0) return style;
    if (creditOutput === null || !sameStyle(style, creditInput)) {
      creditInput = style;
      creditOutput = withoutSourceCredits(toRaw(style));
    }
    return creditOutput;
  };

  const globe = useGlobeExperience({
    layers: props.layers,
    source: props.dataSource,
    fetchJson: props.fetchJson,
    fetchBytes: props.fetchBytes,
    reducedMotion: props.reducedMotion,
    enabled: () => props.enabled,
    start: props.start,
  });

  const host = ref<HTMLElement | null>(null);

  // What is drawn: one field (the topic on screen), one district layer (a host
  // draws its own colours and names it here), particles and outlines, each with
  // its own visibility and opacity. The topic choice drives the field; Wind
  // brings its particles, another topic takes them away.
  const topicField = (): string =>
    globe.windTopic.value ? 'wind' : (globe.topic.value?.id ?? 'none');
  const look = ref<GlobeLayers>(showTopic(initialLayers(null), topicField()));
  watch(
    () => topicField(),
    (field) => {
      look.value = showTopic(look.value, field);
    },
  );
  // The wind grids load while particles are on, whatever the field is.
  watch(
    () => look.value.particles.visible,
    (on) => {
      if (!globe.windTopic.value) globe.overlay.value = on;
    },
    { immediate: true },
  );
  const point = ref<GlobePoint | null>(null);
  // Where the hover chip goes, and which side of the pointer it opens on. The
  // room is the map's own box, not the shell's (a phone's dock and a desktop's
  // panel row are part of the shell, not of the map the pointer is on).
  const chip = computed(() => {
    const box =
      host.value?.querySelector<HTMLElement>('.maplibregl-map') ?? host.value;
    return readoutPlace(
      { x: point.value?.x ?? 0, y: point.value?.y ?? 0 },
      { width: box?.clientWidth ?? 0, height: box?.clientHeight ?? 0 },
    );
  });
  const selected = ref<string | null>(null);
  const panelOpen = ref<boolean | undefined>(undefined);
  // The library panel's breakpoint (768 px): below it the panel is a bottom
  // sheet, and an open area is the sheet's whole state.
  const narrow = ref(false);
  let narrowQuery: MediaQueryList | null = null;
  const onNarrow = (): void => {
    narrow.value = narrowQuery?.matches ?? false;
  };
  onMounted(() => {
    narrowQuery = globalThis.matchMedia?.('(max-width: 767px)') ?? null;
    onNarrow();
    narrowQuery?.addEventListener('change', onNarrow);
  });
  onBeforeUnmount(() => narrowQuery?.removeEventListener('change', onNarrow));
  // A desktop pointer (hover and a fine pointer) reads the value under it in a
  // chip; a touch screen never shows one (a tap opens the district).
  const hoverChip = ref(false);
  let hoverQuery: MediaQueryList | null = null;
  const onHover = (): void => {
    hoverChip.value = hoverQuery?.matches ?? false;
  };
  onMounted(() => {
    hoverQuery =
      globalThis.matchMedia?.('(hover: hover) and (pointer: fine)') ?? null;
    onHover();
    hoverQuery?.addEventListener('change', onHover);
  });
  onBeforeUnmount(() => hoverQuery?.removeEventListener('change', onHover));

  /**
   * What covers the map once an area is open: on a phone the sheet (from its
   * top edge down), on a desktop the panel on the left and the area's card on
   * the right. Measured on screen, after the sheet or card has opened.
   */
  const coverOf = (): {
    top: number;
    right: number;
    bottom: number;
    left: number;
  } => {
    const shell = host.value;
    const canvas = shell
      ?.querySelector('.maplibregl-canvas')
      ?.getBoundingClientRect();
    if (!shell || !canvas) return { top: 0, right: 0, bottom: 0, left: 0 };
    const rect = (selector: string): DOMRect | null => {
      const box = shell.querySelector(selector)?.getBoundingClientRect();
      return box && box.width > 0 && box.height > 0 ? box : null;
    };
    const sheet = rect('.v-map-panel.is-sheet');
    const side = rect('.v-map-panel.is-side');
    const card = rect('.globe-shell-card');
    const top = rect('.globe-shell-top');
    return {
      top: top ? Math.max(top.bottom - canvas.top, 0) : 0,
      bottom: sheet ? Math.max(canvas.bottom - sheet.top, 0) : 0,
      left: side ? Math.max(side.right - canvas.left, 0) : 0,
      right: card ? Math.max(canvas.right - card.left, 0) : 0,
    };
  };
  let focusTimer: ReturnType<typeof setTimeout> | null = null;
  const pick = (areaId: string): void => {
    selected.value = areaId;
    interacted('district');
    emit('select', areaId);
    if (narrow.value) panelOpen.value = true;
    // Once the sheet or card has finished opening, the area comes into the free
    // part: the cover is read until it holds still (a sheet still sliding up
    // gave a cover too short, and the area ran under the sheet), at most 1.5 s.
    if (focusTimer) clearTimeout(focusTimer);
    let last = '';
    let still = 0;
    let waited = 0;
    const settle = (): void => {
      focusTimer = null;
      if (selected.value !== areaId) return;
      const cover = coverOf();
      const key = `${cover.top},${cover.right},${cover.bottom},${cover.left}`;
      still = key === last ? still + 1 : 0;
      last = key;
      waited += 100;
      if (still >= 2 || waited >= 1500) {
        if (narrow.value) map.inset(sheetInset(cover));
        map.focusArea(areaId, cover);
        return;
      }
      focusTimer = setTimeout(settle, 100);
    };
    focusTimer = setTimeout(settle, 150);
  };
  /**
   * On a phone the top bar and the sheet become the camera's inset: the
   * globe's centre is the centre of the part between them.
   */
  const sheetInset = (cover: ReturnType<typeof coverOf>) => ({
    top: cover.top,
    right: 0,
    bottom: cover.bottom,
    left: 0,
  });
  // On a phone the globe stays in the free part above the sheet in every
  // sheet state (open on its tabs, middle or full, or closed to its bar):
  // whenever the sheet moves, its height is read once it holds still and
  // becomes the camera's inset. An open area does its own fit (pick).
  let sheetTimer: ReturnType<typeof setTimeout> | null = null;
  const followSheet = (): void => {
    if (sheetTimer) clearTimeout(sheetTimer);
    let last = '';
    let still = 0;
    let waited = 0;
    const settle = (): void => {
      sheetTimer = null;
      if (selected.value !== null) return;
      const cover = narrow.value
        ? sheetInset(coverOf())
        : { top: 0, right: 0, bottom: 0, left: 0 };
      const key = `${cover.top},${cover.bottom}`;
      still = key === last ? still + 1 : 0;
      last = key;
      waited += 100;
      if (still >= 2 || waited >= 1500) {
        map.inset(cover);
        return;
      }
      sheetTimer = setTimeout(settle, 100);
    };
    sheetTimer = setTimeout(settle, 100);
  };
  onMounted(() => {
    // The sheet's own moves (a drag between its stops) end in a transition.
    host.value?.addEventListener('transitionend', followSheet);
  });
  onBeforeUnmount(() => {
    host.value?.removeEventListener('transitionend', followSheet);
    if (sheetTimer) clearTimeout(sheetTimer);
  });
  function closeDetail(): void {
    if (selected.value === null) return;
    selected.value = null;
    if (focusTimer) clearTimeout(focusTimer);
    focusTimer = null;
    map.releaseArea();
    if (narrow.value) panelOpen.value = false;
    emit('close');
  }
  // On a phone an open area is the sheet's whole state: the sheet's one ×
  // (or its grip) closes the area, not just the sheet.
  watch(panelOpen, (open) => {
    if (open === false && selected.value !== null && narrow.value)
      closeDetail();
    followSheet();
  });
  watch(narrow, followSheet);
  /** On a phone, the sheet shows the area alone, titled by the host. */
  const detailSheet = computed(() => narrow.value && selected.value !== null);

  const map = useGlobeMap({
    host,
    style: () => mapStyle(),
    scheme: () => props.scheme,
    centroid: () => props.centroid,
    reducedMotion: props.reducedMotion,
    immersive: true,
    source: props.dataSource,
    frames: globe.frames,
    mix: globe.mix,
    palette: () => globe.palette.value,
    wind: globe.wind,
    particles: () => look.value.particles.visible && !props.reducedMotion,
    look: () => look.value,
    district: computed(() => props.district),
    // VMap makes the map; this composable only adopts and wires it.
    mountWhen: computed(() => false),
    onIdle: () => undefined,
    onSelect: pick,
    onPoint: (p) => (point.value = p),
  });

  // The map is made once, at the camera the page opens on; the style is
  // English-labelled like every map of the product.
  const width = (): number =>
    host.value?.clientWidth ?? globalThis.innerWidth ?? 1024;
  const opening = immersiveOpening(props.centroid, width());
  const options = {
    // With a credit (attribution) the map shows one short line; the sources'
    // own credit lines move behind "Credits" (the host's list).
    style: englishLabels(mapStyle()),
    center: opening.center,
    zoom: opening.zoom,
    pitch: opening.pitch,
    minZoom: 0,
    attributionControl: false,
  } as unknown as MapOptions;
  // The side panel stops above the bottom-left controls (the legend): their
  // height is measured, so a taller legend lowers the panel's ceiling.
  let corner: ResizeObserver | null = null;
  // The district card does the same over the bottom-right controls (zoom,
  // scale, credit button): it never covers a control.
  const watchCorner = (instance: MapLibreMap): void => {
    if (typeof ResizeObserver === 'undefined') return;
    const corners = [
      ['.maplibregl-ctrl-bottom-left', '--globe-corner-bl'],
      ['.maplibregl-ctrl-bottom-right', '--globe-corner-br'],
    ] as const;
    const els = corners.flatMap(([selector, name]) => {
      const el = instance.getContainer().querySelector<HTMLElement>(selector);
      return el ? [[el, name] as const] : [];
    });
    const set = (): void => {
      for (const [el, name] of els) {
        const px = `${Math.ceil(el.getBoundingClientRect().height)}px`;
        // Writing the same value again would resize nothing but still wake the
        // observer on some engines: skip it.
        if (host.value?.style.getPropertyValue(name) === px) continue;
        host.value?.style.setProperty(name, px);
      }
    };
    // The write moves the panel, which can resize the controls it measures.
    // Writing inside the observer callback is therefore a self-observing loop
    // (the "ResizeObserver loop completed with undelivered notifications"
    // notice). The write runs in the next frame instead, once per frame.
    let frame = 0;
    const schedule = (): void => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        set();
      });
    };
    corner = new ResizeObserver(schedule);
    for (const [el] of els) corner.observe(el);
    set();
    onBeforeUnmount(() => {
      if (frame !== 0) cancelAnimationFrame(frame);
    });
  };
  onBeforeUnmount(() => corner?.disconnect());
  // The credit (OSMF Attribution Guidelines): open on load so nobody has to
  // interact to see it, collapsed to its (i) button after five seconds or at
  // once on the first map interaction, reopened by that button.
  const CREDIT_OPEN_MS = 5000;
  let creditTimer: ReturnType<typeof setTimeout> | null = null;
  const showCredit = (instance: MapLibreMap): void => {
    const find = (): HTMLElement | null =>
      instance
        .getContainer()
        .querySelector<HTMLElement>(
          '.maplibregl-ctrl-attrib.maplibregl-compact',
        );
    const setOpen = (el: HTMLElement, open: boolean): void => {
      el.classList.toggle('maplibregl-compact-show', open);
      if (open) el.setAttribute('open', '');
      else el.removeAttribute('open');
    };
    const collapse = (): void => {
      if (creditTimer !== null) clearTimeout(creditTimer);
      creditTimer = null;
      const el = find();
      if (el) setOpen(el, false);
      instance.off('dragstart', collapse);
      instance.off('zoomstart', onZoom);
      instance.off('click', collapse);
    };
    // A zoom the shell makes itself (the opening, fly-to) is not the reader's.
    const onZoom = (event: { originalEvent?: unknown }): void => {
      if (event.originalEvent) collapse();
    };
    const start = (): boolean => {
      const el = find();
      if (!el) return false;
      setOpen(el, true);
      creditTimer = setTimeout(collapse, CREDIT_OPEN_MS);
      instance.on('dragstart', collapse);
      instance.on('zoomstart', onZoom);
      instance.on('click', collapse);
      return true;
    };
    if (!start()) instance.once('idle', () => void start());
  };
  onBeforeUnmount(() => {
    if (creditTimer !== null) clearTimeout(creditTimer);
  });
  // "Credits" in the map's credit line: the host opens its own source list.
  const creditsClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    if (
      !event.target.closest(`.maplibregl-ctrl-attrib a[href="${CREDITS_HREF}"]`)
    )
      return;
    event.preventDefault();
    emit('credits');
  };
  const loaded = (instance: MapLibreMap): void => {
    map.adopt(instance, true);
    watchCorner(instance);
    showCredit(instance);
    instance.getContainer().addEventListener('click', creditsClick);
  };
  onBeforeUnmount(() => map.dispose());

  // The sky behind the planet: dark space with a thin atmosphere at the rim.
  const sky = computed(() =>
    props.scheme === 'dark'
      ? {
          'sky-color': '#0b1020',
          'horizon-color': '#1d2a4a',
          'atmosphere-blend': 0.9,
        }
      : {
          'sky-color': '#9cc3e6',
          'horizon-color': '#e8f1f8',
          'atmosphere-blend': 0.8,
        },
  );

  // The library's gradient legend, fed with the field's own ramp and unit.
  const legendItem = computed<GradientLegendItem | null>(() => {
    const legend = globe.legend.value;
    if (legend === null) return null;
    const first = legend.ticks[0];
    const last = legend.ticks.at(-1);
    return {
      min: 0,
      max: 1,
      colors: legend.stops.map((s) => s.color),
      stops: legend.stops.map((s) => s.at),
      minLabel: first ? `${first.label} ${legend.unit}` : legend.unit,
      maxLabel: last?.label ?? '',
    };
  });

  /** The phone's one-line legend: the colours as a CSS gradient, min, max. */
  const stripGradient = computed((): string => {
    const legend = globe.legend.value;
    if (legend === null) return '';
    const stops = legend.stops.map(
      (s) => `${s.color} ${Math.round(s.at * 100)}%`,
    );
    return `linear-gradient(to right, ${stops.join(', ')})`;
  });

  let readyTold = false;
  watch(
    map.status,
    (status) => {
      if (status !== 'ready' || readyTold) return;
      readyTold = true;
      emit('ready');
    },
    { immediate: true },
  );
  watch(globe.layerId, (id) => emit('layer', id));
  watch(globe.model, (id) => emit('model', id));
  watch(
    () => Math.floor(globe.position.value + 1e-6),
    (index) => {
      if (!globe.playback.playing.value) emit('day', index);
    },
  );
  const told = new Set<string>();
  function interacted(
    kind: 'topic' | 'model' | 'day' | 'play' | 'district',
  ): void {
    if (told.has(kind)) return;
    told.add(kind);
    emit('interact', kind);
  }

  const reading = computed(() =>
    point.value ? globe.reading(point.value.lon, point.value.lat) : null,
  );
  // The day on screen, whole. Play moves `position` every animation frame;
  // the slot object reads this instead, so the shell (and every slot) renders
  // once per day while playing, not once per frame. The field still blends
  // per frame: the map reads `globe.mix` directly.
  const dayOnScreen = computed(() => Math.round(globe.position.value));
  const shortDay = computed(() => {
    const iso = globe.days.value[dayOnScreen.value];
    return iso ? dayLabel(iso) : '';
  });
  const stamp = computed(() =>
    globe.run.value
      ? `${props.modelLabels[globe.model.value]} · ${runLabel(globe.run.value)}`
      : '',
  );

  /** What every slot receives: the state and the actions of the globe. */
  const api = computed(() => ({
    /** The MapLibre map VMap made (null until it is ready), for a host's own layers. */
    map: map.map.value,
    /** Visibility and opacity per slot: field, district, particles, outlines. */
    layers: look.value,
    setVisible: (slot: GlobeLayerSlot, visible: boolean) => {
      look.value = setVisible(look.value, slot, visible);
    },
    setOpacity: (slot: GlobeLayerSlot, opacity: number) => {
      look.value = setOpacity(look.value, slot, opacity);
    },
    /** Name the host's district layer (one at a time); null empties the slot. */
    setDistrictLayer: (id: string | null) => {
      look.value = setLayer(look.value, 'district', id);
    },
    topics: globe.topics,
    topicId: globe.topic.value?.id ?? '',
    topicLabel: globe.topic.value?.label ?? '',
    variants: globe.topic.value?.layers ?? [],
    layerId: globe.layerId.value,
    models: globe.models.value,
    model: globe.model.value,
    modelLabels: props.modelLabels,
    days: globe.days.value,
    /** The day on screen, whole (an index into `days`). */
    position: dayOnScreen.value,
    playing: globe.playback.playing.value,
    shortDay: shortDay.value,
    stamp: stamp.value,
    legend: globe.legend.value,
    reading: reading.value,
    status: globe.status.value,
    selectTopic: (id: string) => {
      interacted('topic');
      globe.selectTopic(id);
    },
    selectLayer: (id: string) => {
      interacted('topic');
      globe.selectLayer(id);
    },
    setModel: (id: string) => {
      interacted('model');
      globe.setModel(id as never);
    },
    setDay: (index: number) => {
      interacted('day');
      globe.setDay(index);
    },
    togglePlay: () => {
      interacted('play');
      globe.playback.toggle();
    },
  }));

  defineExpose({
    select: pick,
    closeDetail: () => closeDetail(),
    map: map.map,
    layers: look,
  });
</script>

<template>
  <div
    ref="host"
    class="globe-shell"
    :class="{ dark: scheme === 'dark', 'is-area-sheet': detailSheet }"
    :data-globe-state="globe.status.value"
    :data-globe-status="map.status.value"
    :data-globe-layer="globe.layerId.value"
    :data-globe-model="globe.model.value"
    :data-globe-frames="globe.frames.value.length"
    :data-globe-zoom="map.zoom.value.toFixed(1)"
    :data-globe-layers="map.layers.value"
    data-globe-experience
    data-globe-host
    data-globe-shell
  >
    <VMap
      class="globe-shell-map"
      :options="options"
      projection="globe"
      @loaded="loaded"
    >
      <VSky :sky="sky" />
      <VControlNavigation
        v-if="navigation"
        position="bottom-right"
        :options="{ showCompass: false }"
      />
      <VControlScale position="bottom-right" />
      <!-- The sources, named on the map (compact: one tap shows the text). -->
      <VControlAttribution
        v-if="attribution && attribution.length > 0"
        position="bottom-right"
        :options="{ compact: true, customAttribution: [SHORT_CREDIT] }"
      />
      <!-- A phone has the legend strip and the sheet's legend instead. -->
      <VControlLegend
        v-if="legendItem && !narrow"
        type="gradient"
        position="bottom-left"
        :layer-ids="['globe-field']"
        :items="[legendItem]"
        :title="api.topicLabel"
      >
        <slot name="legend" v-bind="api" />
      </VControlLegend>
    </VMap>

    <!-- A phone never shows the colours without their meaning: one slim line
         above the peek row (the full legend is in the sheet). -->
    <div
      v-if="narrow && legendItem && !detailSheet"
      class="globe-legend-strip"
      data-globe-legend-strip
    >
      <span class="globe-legend-strip-end">{{ legendItem.minLabel }}</span>
      <span
        class="globe-legend-strip-bar"
        aria-hidden="true"
        :style="{ backgroundImage: stripGradient }"
      />
      <span class="globe-legend-strip-end">{{ legendItem.maxLabel }}</span>
    </div>
    <!-- The value under a desktop pointer, beside it: rain, temperature as
         High / Low, wind with its direction (the same reading slots get). -->
    <GlobeReadout
      v-if="hoverChip && reading && point && point.x !== undefined"
      class="globe-shell-readout"
      :class="{ 'is-flip-x': chip.flipX, 'is-flip-y': chip.flipY }"
      :style="{ left: `${chip.left}px`, top: `${chip.top}px` }"
      :value="reading.value"
      :low="globe.layer.value?.lowField ? reading.low : undefined"
      :unit="reading.unit"
      :detail="reading.detail"
    />
    <div class="globe-shell-top">
      <div class="globe-shell-place"><slot name="place" v-bind="api" /></div>
      <div v-if="$slots['cta']" class="globe-cta" data-globe-cta>
        <slot name="cta" v-bind="api" />
      </div>
    </div>
    <div class="globe-exp-lock"><slot name="lock" v-bind="api" /></div>
    <p
      v-if="globe.status.value === 'error' || globe.status.value === 'empty'"
      class="globe-exp-note"
      data-globe-note
    >
      {{
        globe.status.value === 'error'
          ? 'The forecast did not load.'
          : 'No forecast for this layer yet.'
      }}
      <button
        v-if="globe.status.value === 'error'"
        type="button"
        class="globe-exp-retry"
        @click="globe.reload()"
      >
        Try again
      </button>
    </p>

    <VMapPanel
      v-model:open="panelOpen"
      class="globe-shell-panel"
      :title="detailSheet ? '' : title"
      peek
      width="18rem"
      :open-label="title ? `Open ${title}` : 'Open the map controls'"
      close-label="Close"
    >
      <template v-if="detailSheet && selected" #header>
        <slot name="detail-header" :area-id="selected">
          <h3 class="v-map-panel-title">{{ title }}</h3>
        </slot>
      </template>
      <!-- The one-row bar: the library makes the whole row the open button,
           so it carries words only (topic and day); play is in the sheet. -->
      <template #peek>
        <span
          class="globe-peek-topic"
          :class="{ 'is-covered': narrow && peekTopics }"
          data-globe-collapsed-row
          >{{ api.topicLabel }}</span
        >
      </template>
      <!-- The sheet's parts (utils/sheet.ts): an open area adds its detail on
           top; the topic tabs, the day control and the legend stay, for every
           topic. -->
      <template
        v-for="part in sheetParts(selected !== null && narrow)"
        :key="part"
      >
        <div
          v-if="part === 'detail'"
          class="globe-shell-detail"
          data-globe-panel
        >
          <slot name="detail" :area-id="selected" :close="closeDetail" />
        </div>
        <div v-else-if="part === 'controls'" class="globe-shell-controls">
          <slot name="controls" v-bind="api" />
        </div>
        <div v-else-if="part === 'time'" class="globe-shell-time">
          <slot name="time" v-bind="api" />
        </div>
        <GlobeLegend
          v-else-if="part === 'legend' && narrow && globe.legend.value"
          class="globe-shell-sheet-legend"
          :legend="globe.legend.value"
          :variants="[]"
          :layer-id="globe.layerId.value"
          :overlay-label="null"
          :overlay="false"
        />
      </template>
      <slot name="more" v-bind="api" />
    </VMapPanel>
    <!-- The topics in one tap from the first screen (a phone): the three
         choices over the peek row's left end, as separate 44 px buttons. -->
    <div
      v-if="narrow && peekTopics && panelOpen !== true && !detailSheet"
      class="globe-peek-topics"
      role="radiogroup"
      aria-label="What the globe shows"
      data-globe-peek-topics
    >
      <button
        v-for="t in api.topics"
        :key="t.id"
        type="button"
        role="radio"
        class="globe-peek-chip"
        :aria-checked="t.id === api.topicId"
        :data-active="t.id === api.topicId ? '' : undefined"
        @click="api.selectTopic(t.id)"
      >
        {{ t.label.split(' ')[0] }}
      </button>
    </div>
    <!-- The peek row's own actions. The library's peek row is one button
         (it opens the sheet), so play and the day sit over its right end as
         separate buttons: play in one tap, the time control in one tap. -->
    <div
      v-if="
        narrow &&
        panelOpen !== true &&
        !detailSheet &&
        globe.days.value.length > 1
      "
      class="globe-peek-actions"
      data-globe-peek-actions
    >
      <button
        type="button"
        class="globe-peek-day"
        data-globe-day-short
        :aria-label="`Day ${shortDay}: choose a day`"
        @click="
          panelOpen = true;
          emit('time');
        "
      >
        {{ shortDay }}
      </button>
      <button
        type="button"
        class="globe-peek-play"
        data-globe-play
        :aria-label="api.playing ? 'Pause' : 'Play the days'"
        :aria-pressed="api.playing"
        @click="api.togglePlay()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="api.playing" d="M7 5h4v14H7zM13 5h4v14h-4z" />
          <path v-else d="M8 5v14l11-7z" />
        </svg>
      </button>
    </div>
    <aside
      v-if="selected && !narrow"
      class="globe-shell-card"
      data-globe-panel
      aria-label="Area"
    >
      <slot name="detail" :area-id="selected" :close="closeDetail" />
    </aside>
  </div>
</template>
