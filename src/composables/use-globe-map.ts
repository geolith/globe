import { shallowRef, toValue, watch } from 'vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type {
  Map as MapLibreMap,
  MapMouseEvent,
  StyleSpecification,
} from 'maplibre-gl';
import {
  WeatherFieldLayer,
  WindParticleLayer,
} from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type {
  DistrictSource,
  GlobeDataSource,
  GlobeLayers,
  WindPair,
} from '../types';
import {
  immersiveCountryZoom,
  immersiveOpening,
  tapZoom,
  turnsOnOpen,
  ROTATE_DEGREES_PER_SECOND,
  openingCamera,
  shouldRotate,
} from '../utils/camera';
import { paletteFor } from '../utils/palette';
import { particleStyle } from '../utils/particles';
import {
  addDistrictLayers,
  bindDistrictClicks,
  markChosen,
  removeDistrictLayers,
} from '../utils/districts';
import { areaGeometries, boundsOf, focusPadding } from '../utils/area-focus';
import type { Cover } from '../utils/area-focus';
import type { DistrictLayerIds, GlobeScheme } from '../utils/districts';
import { beforeFirstOf } from '../utils/layer-order';
import { englishLabels } from '../utils/labels';
import { sameStyle } from '../utils/same-style';
import { isOnEarth } from '../utils/readout-place';

export type { DistrictSource } from '../types';

/** A point the pointer (or a tap) is on. */
export interface GlobePoint {
  readonly lon: number;
  readonly lat: number;
  /** Where on the map, in CSS px from its top left (the hover chip's place). */
  readonly x?: number;
  readonly y?: number;
}

/** Everything the map needs from the component. */
export interface UseGlobeMapInput {
  readonly host: Ref<HTMLElement | null>;
  readonly style: MaybeRefOrGetter<StyleSpecification>;
  readonly scheme?: MaybeRefOrGetter<GlobeScheme>;
  readonly centroid: MaybeRefOrGetter<readonly [number, number] | null>;
  readonly reducedMotion: boolean;
  /** Dark sky, atmosphere and an opening turn: the immersive globe. */
  readonly immersive?: boolean;
  readonly source?: GlobeDataSource;
  readonly frames: Readonly<Ref<readonly Grid[]>>;
  readonly mix: Readonly<Ref<number>>;
  /** Stops for the field; null draws the family ramp of the first frame. */
  readonly palette: MaybeRefOrGetter<readonly string[] | null>;
  readonly wind: Readonly<Ref<WindPair | null>>;
  /** False hides the particles without losing the wind grids. */
  readonly particles?: MaybeRefOrGetter<boolean>;
  /** Visibility and opacity per slot (field, particles, outlines); none = the defaults. */
  readonly look?: MaybeRefOrGetter<GlobeLayers | null>;
  readonly district: Readonly<Ref<DistrictSource | null>>;
  /** True once the caller's data is ready; the map mounts then. */
  readonly mountWhen: Readonly<Ref<boolean>>;
  readonly onIdle: () => void;
  /** A district click, by the area's own UUID. */
  readonly onSelect?: (areaId: string) => void;
  /** The pointer over the globe (a tap on a phone); null when it leaves. */
  readonly onPoint?: (point: GlobePoint | null) => void;
}

/** The map's own state, never the caller's data state. */
export type MapStatus = 'loading' | 'ready' | 'error';

/** The map handle and its lifecycle. */
export interface GlobeMap {
  readonly map: Ref<MapLibreMap | null>;
  /** `ready` only after the style loaded and the layers were added. */
  readonly status: Ref<MapStatus>;
  /** The reason, when `status` is `'error'`. */
  readonly error: Ref<string | null>;
  /** The map's zoom, for a host that wants to show or hide something. */
  readonly zoom: Ref<number>;
  /** The ids of the style's layers, space-separated; what the map holds. */
  readonly layers: Ref<string>;
  mount(): Promise<void>;
  /** Take over a map someone else made (VMap), and wire it as `mount` would. */
  adopt(map: MapLibreMap, loadedAlready?: boolean): void;
  dispose(): void;
  /**
   * Marks an area and eases the camera so it sits in the part of the map that
   * `cover` (px a sheet, panel or card covers from each edge) leaves free.
   */
  focusArea(areaId: string, cover: Cover): void;
  /** Unmarks the area and goes back to the view before it was focused. */
  releaseArea(): void;
  /** Keeps the globe in the part of the map a cover (a sheet) leaves free. */
  inset(cover: Cover): void;
}

const FIELD_ID = 'globe-field';
const PARTICLES_ID = 'globe-particles';
const FIELD_OPACITY = 0.9;

/**
 * The map's lifecycle and its layers.
 *
 * MapLibre 6 refuses `setProjection` until a style is loaded, so the globe is
 * converted on `load` and again on `style.load` (a new style drops both the
 * projection and every custom layer). A mount can never run twice, and every
 * add is guarded by the layer's existence, so N mounts and any number of prop
 * changes leave exactly one map and one canvas.
 *
 * The weather sits before the basemap's first label, so place names stay
 * readable over it. A palette change rebuilds the field (the layer cannot swap
 * its ramp); new frames, a new wind pair and a hidden particle layer are
 * updates, not rebuilds.
 */
export function useGlobeMap(input: UseGlobeMapInput): GlobeMap {
  const map = shallowRef<MapLibreMap | null>(null);
  const status = shallowRef<MapStatus>('loading');
  const error = shallowRef<string | null>(null);
  const zoom = shallowRef(0);
  const layers = shallowRef('');
  let field: WeatherFieldLayer | null = null;
  let fieldKey = '';
  let particles: WindParticleLayer | null = null;
  let districtIds: DistrictLayerIds | null = null;
  /** An area asked for before the map or its districts were ready. */
  let pendingFocus: { areaId: string; cover: Cover } | null = null;
  let districtKey = '';
  let districtCountry = '';
  let unbindDistricts: (() => void) | null = null;
  let frame = 0;
  let interacted = false;
  let mounting = false;
  // The style's own JSON is in (not its tiles): layers may be added. `isStyleLoaded()`
  // is false whenever any tile is in flight, which skipped every wire.
  let styleReady = false;
  let resize: ResizeObserver | null = null;
  let mountFrame = 0;

  const scheme = (): GlobeScheme => toValue(input.scheme) ?? 'light';
  const look = (): GlobeLayers | null => toValue(input.look) ?? null;
  /** The field's drawn opacity: hidden is 0, never a removed layer. */
  const fieldOpacity = (): number => {
    const l = look();
    if (l === null) return FIELD_OPACITY;
    return l.field.visible && l.field.id !== null ? l.field.opacity : 0;
  };
  const particleFade = (): number => look()?.particles.opacity ?? 1;
  let particlesFade = 1;
  /** Outlines: their own visibility and opacity, over the district colours. */
  const applyOutlines = (instance: MapLibreMap): void => {
    const l = look();
    if (l === null || districtIds === null) return;
    if (!instance.getLayer(districtIds.line)) return;
    instance.setLayoutProperty(
      districtIds.line,
      'visibility',
      l.outlines.visible ? 'visible' : 'none',
    );
    instance.setPaintProperty(
      districtIds.line,
      'line-opacity',
      l.outlines.opacity,
    );
  };

  const stopRotation = (): void => {
    if (frame !== 0) cancelAnimationFrame(frame);
    frame = 0;
  };

  const rotate = (): void => {
    const instance = map.value;
    if (!instance || !shouldRotate(input.reducedMotion, interacted)) return;
    const centre = instance.getCenter();
    const lng = centre.lng + ROTATE_DEGREES_PER_SECOND / 60;
    instance.setCenter([lng > 180 ? lng - 360 : lng, centre.lat]);
    frame = requestAnimationFrame(rotate);
  };

  /** The projection, once the style can take it. */
  const project = (instance: MapLibreMap): void => {
    if (!styleReady) return;
    instance.setProjection({ type: 'globe' });
    if (input.immersive) space(instance);
  };

  /** The planet's atmosphere and the dark space around it. */
  const space = (instance: MapLibreMap): void => {
    const dark = scheme() === 'dark';
    instance.setSky({
      'sky-color': dark ? '#0a1224' : '#9db9d6',
      'horizon-color': dark ? '#27406b' : '#d9e6f2',
      'fog-color': dark ? '#0d1830' : '#e8eef5',
      'sky-horizon-blend': 0.55,
      'horizon-fog-blend': 0.6,
      'fog-ground-blend': 0.2,
      'atmosphere-blend': [
        'interpolate',
        ['linear'],
        ['zoom'],
        0,
        1,
        5,
        1,
        7,
        0,
      ],
    });
  };

  const paletteOf = (frames: readonly Grid[]): readonly string[] =>
    toValue(input.palette) ?? paletteFor(frames[0]?.meta.field ?? 'rain');

  const addField = (instance: MapLibreMap): void => {
    const frames = input.frames.value;
    if (frames.length === 0) {
      if (field && instance.getLayer(FIELD_ID)) instance.removeLayer(FIELD_ID);
      field = null;
      fieldKey = '';
      return;
    }
    const palette = paletteOf(frames);
    const key = `${palette[0]}${palette[128]}${palette[255]}${palette.length}`;
    if (field && instance.getLayer(FIELD_ID) && key === fieldKey) {
      field.setFrames(frames, input.mix.value);
      field.setOpacity(fieldOpacity());
      return;
    }
    if (instance.getLayer(FIELD_ID)) instance.removeLayer(FIELD_ID);
    field = new WeatherFieldLayer({
      id: FIELD_ID,
      frames,
      mix: input.mix.value,
      palette,
      opacity: fieldOpacity(),
    });
    fieldKey = key;
    // Under the districts and the particles, over the basemap.
    const overlays: string[] = [];
    if (districtIds) overlays.push(districtIds.fill, districtIds.line);
    overlays.push(PARTICLES_ID);
    instance.addLayer(field, beforeFirstOf(instance, overlays));
  };

  const addParticles = (instance: MapLibreMap): void => {
    const wind = input.wind.value;
    const show = toValue(input.particles) ?? true;
    if (!wind || !show || input.reducedMotion) {
      if (particles && instance.getLayer(PARTICLES_ID)) {
        instance.removeLayer(PARTICLES_ID);
      }
      particles = null;
      return;
    }
    const fadeNow = particleFade();
    // An opacity change keeps the layer and its trails (setOpacity, weather
    // 0.2.3): only a missing layer is built.
    if (particles && instance.getLayer(PARTICLES_ID)) {
      particles.setWind(wind.u, wind.v);
      if (fadeNow !== particlesFade) particles.setOpacity(fadeNow);
      particlesFade = fadeNow;
      return;
    }
    if (particles && instance.getLayer(PARTICLES_ID)) {
      instance.removeLayer(PARTICLES_ID);
      particles = null;
    }
    const width = input.host.value?.clientWidth ?? 0;
    const dpr = globalThis.devicePixelRatio ?? 1;
    const style = particleStyle(width, dpr, scheme());
    particles = new WindParticleLayer({
      id: PARTICLES_ID,
      u: wind.u,
      v: wind.v,
      ...style,
    });
    particles.setOpacity(fadeNow);
    particlesFade = fadeNow;
    // Over the field and the districts, under the labels.
    instance.addLayer(particles, beforeFirstOf(instance, []));
  };

  const dropDistricts = (instance: MapLibreMap): void => {
    unbindDistricts?.();
    unbindDistricts = null;
    if (districtCountry !== '') removeDistrictLayers(instance, districtCountry);
    districtIds = null;
    districtKey = '';
    districtCountry = '';
  };

  /** A district source is its country and its tile template, both. */
  const addDistricts = (instance: MapLibreMap): void => {
    const district = input.district.value;
    const key = district ? `${district.country}|${district.url}` : '';
    if (key === districtKey) return;
    if (districtCountry !== '') dropDistricts(instance);
    if (!district) return;
    districtIds = addDistrictLayers(
      instance,
      district.country,
      district.url,
      scheme(),
      beforeFirstOf(instance, [PARTICLES_ID]),
    );
    applyOutlines(instance);
    districtCountry = district.country;
    districtKey = key;
    if (input.onSelect) {
      unbindDistricts = bindDistrictClicks(
        instance,
        districtIds.fill,
        input.onSelect,
      );
    }
  };

  const readLayers = (instance: MapLibreMap): void => {
    // `getStyle()` leaves custom layers out; `getLayersOrder()` does not.
    layers.value = instance.getLayersOrder().join(' ');
  };

  const wire = (): void => {
    const instance = map.value;
    if (!instance || !styleReady) return;
    try {
      addField(instance);
      addParticles(instance);
      addDistricts(instance);
    } catch (cause) {
      // A layer the GPU or the data refused is reported, never swallowed.
      error.value = String(cause).slice(0, 200);
      console.error('globe layers', cause);
    }
    readLayers(instance);
    runPendingFocus();
  };

  /**
   * A pane can be laid out after the data arrives (a grid, a font, a tab that
   * opens): keep watching the host and mount the moment it has a size. A host
   * that never gets one never mounts, which is the honest outcome.
   */
  const watchSize = (): void => {
    if (resize !== null || typeof ResizeObserver === 'undefined') return;
    const host = input.host.value;
    if (!host) return;
    resize = new ResizeObserver(() => {
      if (map.value !== null || mountFrame !== 0) return;
      const rect = host.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      // Mounting fills the host, which resizes it again: mount outside the
      // observer callback, once, or WebKit logs a ResizeObserver loop.
      mountFrame = requestAnimationFrame(() => {
        mountFrame = 0;
        void mount();
      });
    });
    resize.observe(host);
  };

  const wirePointer = (instance: MapLibreMap): void => {
    if (!input.onPoint) return;
    const report = input.onPoint;
    const touch = globalThis.matchMedia?.('(hover: none)').matches ?? false;
    // A phone has no hover: a tap is the reading, kept until the next one.
    instance.on(touch ? 'click' : 'mousemove', (event: MapMouseEvent) => {
      // Past the rim MapLibre answers with the rim's place: no value there.
      if (!touch && !isOnEarth(event.point, instance.project(event.lngLat))) {
        report(null);
        return;
      }
      report({
        lon: event.lngLat.lng,
        lat: event.lngLat.lat,
        x: event.point.x,
        y: event.point.y,
      });
    });
    if (!touch) instance.on('mouseout', () => report(null));
  };

  /**
   * Everything a map needs once it exists: the layers, the events, the camera.
   * `loadedAlready` is a map handed over after its `load` (VMap emits `loaded`
   * from that event), so the load step runs at once instead of waiting for it.
   */
  let adopted = false;
  const adopt = (created: MapLibreMap, loadedAlready = false): void => {
    if (map.value === created) return;
    adopted = loadedAlready;
    map.value = created;
    const width =
      input.host.value?.getBoundingClientRect().width ??
      created.getContainer().clientWidth;
    const centroid = toValue(input.centroid);
    const onLoad = (): void => {
      styleReady = true;
      project(created);
      wire();
      zoom.value = created.getZoom();
      status.value = 'ready';
      input.onIdle();
    };
    if (loadedAlready) onLoad();
    else created.on('load', onLoad);
    created.on('style.load', () => {
      // A new style drops every custom layer and the click bindings that
      // name them; wire them again, once.
      styleReady = true;
      field = null;
      fieldKey = '';
      particles = null;
      districtIds = null;
      districtKey = '';
      districtCountry = '';
      // Undo the old bindings before `wire()` binds again: dropping the
      // function left them on the map, one more set per style change.
      unbindDistricts?.();
      unbindDistricts = null;
      project(created);
      wire();
      // The layers are on the map: that is a map that can be looked at. The
      // `load` event also waits for every tile of the opening view, which on
      // a busy link can be many seconds.
      if (status.value === 'loading') {
        zoom.value = created.getZoom();
        status.value = 'ready';
      }
    });
    created.on('zoom', () => {
      zoom.value = created.getZoom();
    });
    created.on('idle', () => readLayers(created));
    wirePointer(created);
    // From far out a district is a few pixels: a tap that finds none flies
    // in to the place, so the next tap can open one.
    created.on('click', (event: MapMouseEvent) => {
      const fill = districtIds?.fill;
      const hit =
        fill !== undefined && created.getLayer(fill) !== undefined
          ? created.queryRenderedFeatures(event.point, { layers: [fill] })
              .length > 0
          : false;
      const next = tapZoom(created.getZoom(), hit);
      if (next === null) return;
      created.flyTo({
        center: event.lngLat,
        zoom: next,
        duration: input.reducedMotion ? 0 : 1200,
        essential: false,
      });
    });
    const stop = (): void => {
      interacted = true;
      stopRotation();
    };
    const canvas = created.getCanvas();
    canvas.addEventListener('pointerdown', stop, { once: true });
    canvas.addEventListener('wheel', stop, { once: true });
    canvas.addEventListener('touchstart', stop, { once: true });
    // A known country holds the globe still on it (the country stays under
    // the finger); with none the globe turns slowly until the first touch.
    if (
      !turnsOnOpen({
        reducedMotion: input.reducedMotion,
        country: centroid !== null,
      })
    )
      interacted = true;
    if (input.immersive && centroid !== null) {
      created.jumpTo(immersiveOpening(centroid, width));
    }
    if (shouldRotate(input.reducedMotion, interacted)) {
      frame = requestAnimationFrame(rotate);
    }
  };

  const mount = async (): Promise<void> => {
    if (map.value || mounting) return;
    const host = input.host.value;
    if (!host || typeof window === 'undefined') return;
    const rect = host.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      watchSize();
      return;
    }
    mounting = true;
    error.value = null;
    status.value = 'loading';
    try {
      const { Map } = await import('maplibre-gl');
      if (map.value) return;
      const centroid = toValue(input.centroid);
      const camera = input.immersive
        ? immersiveOpening(centroid, rect.width)
        : openingCamera(centroid);
      adopt(
        new Map({
          container: host,
          style: englishLabels(toValue(input.style)),
          center: camera.center,
          zoom: camera.zoom,
          // Below 0 a globe collapses to a point and MapLibre asks for a tile
          // at y = Infinity; the world view is zoom 0 and the floor.
          minZoom: 0,
          pitch: camera.pitch,
          attributionControl: false,
        }),
      );
    } catch (cause) {
      // A map that failed says so, with the cause; a host renders that instead
      // of a blank pane that claims to be ready.
      status.value = 'error';
      error.value = String(cause).slice(0, 200);
    } finally {
      mounting = false;
    }
  };

  // Mount when the caller says its data is ready, and again if the host ref
  // arrives later: a stage that mounts while its data is still loading must
  // still draw when the data lands. Nothing else calls mount().
  watch(
    input.mountWhen,
    (ready) => {
      if (ready) void mount();
    },
    { immediate: true },
  );
  watch(input.host, () => {
    if (input.mountWhen.value) void mount();
  });

  watch(
    () => toValue(input.look),
    () => {
      const instance = map.value;
      if (!instance || !styleReady) return;
      field?.setOpacity(fieldOpacity());
      applyOutlines(instance);
      wire();
    },
    { deep: true },
  );
  watch(input.frames, () => wire());
  watch(input.mix, (value) => field?.setMix(value));
  watch(input.wind, () => wire());
  watch(input.district, () => wire());
  watch(
    () => toValue(input.particles),
    () => wire(),
  );
  watch(
    () => toValue(input.palette),
    () => wire(),
  );
  // Only a style that really differs (a theme change) may reload the map. A
  // host can hand over the same style as a new copy on every render (Vue
  // copies a reactive object bound to a `style` prop each time it renders),
  // and a full reload drops every label and line until their tiles and
  // glyphs come back, under a field that stays: the whole map flickered on
  // every day step (9 Dec 2026). `sameStyle` compares by identity only.
  let applied: StyleSpecification | null = null;
  watch(
    () => toValue(input.style),
    (next, before) => {
      if (sameStyle(next, applied ?? before)) return;
      applied = next;
      // A theme change is a new style: MapLibre drops the custom layers and
      // `style.load` wires them again.
      styleReady = false;
      map.value?.setStyle(englishLabels(next), { diff: false });
    },
  );
  watch(
    () => toValue(input.centroid),
    (next) => {
      const instance = map.value;
      if (!instance || next === null) return;
      // A chosen country is looked at: the camera flies there, eased, and the
      // turn is over (the reader asked for this place).
      interacted = true;
      stopRotation();
      const camera = openingCamera(next);
      instance.flyTo({
        center: camera.center,
        zoom: input.immersive
          ? immersiveCountryZoom(instance.getContainer().clientWidth)
          : camera.zoom,
        speed: 0.8,
        curve: 1.4,
        essential: false,
      });
    },
  );

  const dispose = (): void => {
    status.value = 'loading';
    error.value = null;
    resize?.disconnect();
    resize = null;
    if (mountFrame !== 0) cancelAnimationFrame(mountFrame);
    mountFrame = 0;
    stopRotation();
    unbindDistricts?.();
    unbindDistricts = null;
    field = null;
    particles = null;
    districtIds = null;
    districtKey = '';
    districtCountry = '';
    pendingFocus = null;
    if (!adopted) map.value?.remove();
    map.value = null;
  };

  // The view before an area was brought into sight: closing the area goes
  // back to it (Back or ×), not to wherever the focus left the camera.
  let before: {
    center: [number, number];
    zoom: number;
    bearing: number;
    pitch: number;
  } | null = null;
  let focusTry: (() => void) | null = null;
  /** The camera inset in force: the part of the map a sheet covers. */
  let insetNow: Cover = { top: 0, right: 0, bottom: 0, left: 0 };

  /**
   * Keeps the globe in the part of the map that `cover` leaves free (a phone
   * sheet open on its tabs): the camera's padding moves its centre into that
   * part, so the place in view (and a country flown to later) sits above the
   * sheet, not under it. A zero cover gives the whole map back.
   */
  const inset = (cover: Cover): void => {
    const instance = map.value;
    insetNow = cover;
    if (!instance) return;
    const now = instance.getPadding();
    if (
      now.top === cover.top &&
      now.bottom === cover.bottom &&
      now.left === cover.left &&
      now.right === cover.right
    )
      return;
    instance.easeTo({
      padding: { ...cover },
      duration: input.reducedMotion ? 0 : 500,
      essential: false,
    });
  };

  /**
   * Marks an area and eases the camera so the whole area sits in the part of
   * the map that `cover` (a sheet, a panel, a card) leaves free. An area whose
   * tiles are not loaded yet is focused when they arrive.
   */
  const focusArea = (areaId: string, cover: Cover): void => {
    // A link that names an area can ask before the map exists or before its
    // district source is on it (a slow style, a late country list): the ask is
    // kept, and `wire()` runs it the moment the districts are there.
    pendingFocus = { areaId, cover };
    runPendingFocus();
  };

  function runPendingFocus(): void {
    const instance = map.value;
    const ids = districtIds;
    const ask = pendingFocus;
    if (!ask || !instance || ids === null) return;
    pendingFocus = null;
    const { areaId, cover } = ask;
    if (focusTry) instance.off('idle', focusTry);
    focusTry = null;
    markChosen(instance, ids.sourceId, areaId);
    stopRotation();
    interacted = true;
    if (before === null) {
      const c = instance.getCenter();
      before = {
        center: [c.lng, c.lat],
        zoom: instance.getZoom(),
        bearing: instance.getBearing(),
        pitch: instance.getPitch(),
      };
    }
    const go = (): boolean => {
      const bounds = boundsOf(areaGeometries(instance, ids.sourceId, areaId));
      if (bounds === null) return false;
      const canvas = instance.getCanvas();
      // MapLibre adds the camera's own inset to a fit's padding: take the
      // part the inset already keeps free off the fit's padding.
      const full = focusPadding(cover, {
        width: canvas.clientWidth,
        height: canvas.clientHeight,
      });
      const padding = {
        top: Math.max(full.top - insetNow.top, 0),
        right: Math.max(full.right - insetNow.right, 0),
        bottom: Math.max(full.bottom - insetNow.bottom, 0),
        left: Math.max(full.left - insetNow.left, 0),
      };
      instance.fitBounds(
        [
          [bounds[0], bounds[1]],
          [bounds[2], bounds[3]],
        ],
        {
          padding,
          maxZoom: 6.5,
          duration: input.reducedMotion ? 0 : 900,
          essential: false,
        },
      );
      return true;
    };
    if (go()) return;
    const retry = (): void => {
      if (go() && focusTry) {
        instance.off('idle', focusTry);
        focusTry = null;
      }
    };
    focusTry = retry;
    instance.on('idle', retry);
  }

  /** Unmarks the area and goes back to the view before it. */
  const releaseArea = (): void => {
    pendingFocus = null;
    const instance = map.value;
    if (!instance) return;
    if (focusTry) instance.off('idle', focusTry);
    focusTry = null;
    markChosen(instance, districtIds?.sourceId ?? '', null);
    if (before === null) return;
    instance.easeTo({
      ...before,
      duration: input.reducedMotion ? 0 : 700,
      essential: false,
    });
    before = null;
  };

  return {
    map,
    status,
    error,
    zoom,
    layers,
    mount,
    adopt,
    dispose,
    focusArea,
    releaseArea,
    inset,
  };
}
