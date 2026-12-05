import { shallowRef, watch } from 'vue';
import type { Ref } from 'vue';
import type { Map as MapLibreMap, StyleSpecification } from 'maplibre-gl';
import {
  WeatherFieldLayer,
  WindParticleLayer,
} from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type { GlobeDataSource } from '../types';
import {
  ROTATE_DEGREES_PER_SECOND,
  openingCamera,
  shouldRotate,
} from '../utils/camera';
import { fieldOpacity, particleCount } from '../utils/handover';
import type { WindPair } from './use-globe-particles';
import { paletteFor } from '../utils/palette';

/** A district source the map may draw. */
export interface DistrictSource {
  readonly country: string;
  readonly url: string;
}

/** Everything the map needs from the component. */
export interface UseGlobeMapInput {
  readonly host: Ref<HTMLElement | null>;
  readonly style: StyleSpecification;
  readonly centroid: readonly [number, number] | null;
  readonly reducedMotion: boolean;
  readonly source: GlobeDataSource;
  readonly frames: Ref<readonly Grid[]>;
  readonly mix: Ref<number>;
  readonly palette: readonly string[] | null;
  readonly wind: Ref<WindPair | null>;
  readonly district: Ref<DistrictSource | null>;
  /** True once the caller's data is ready; the map mounts then. */
  readonly mountWhen: Ref<boolean>;
  readonly onIdle: () => void;
}

/** The map handle and its lifecycle. */
export interface GlobeMap {
  readonly map: Ref<MapLibreMap | null>;
  mount(): Promise<void>;
  dispose(): void;
}

const DEFAULT_FIELD_OPACITY = 0.85;

/**
 * The map's lifecycle and its layers. Mounts only when its host measures non
 * zero in both axes, so a hidden page (or a test with no layout) mounts
 * nothing and logs nothing.
 */
export function useGlobeMap(input: UseGlobeMapInput): GlobeMap {
  const map = shallowRef<MapLibreMap | null>(null);
  let field: WeatherFieldLayer | null = null;
  let particles: WindParticleLayer | null = null;
  let frame = 0;
  let interacted = false;
  let wired = false;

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

  const addField = (instance: MapLibreMap): void => {
    const frames = input.frames.value;
    if (frames.length === 0 || field) return;
    const first = frames[0];
    const palette = input.palette ?? paletteFor(first?.meta.field ?? 'rain');
    field = new WeatherFieldLayer({
      frames,
      mix: input.mix.value,
      palette,
      opacity: DEFAULT_FIELD_OPACITY,
    });
    instance.addLayer(field);
    instance.on('zoom', () => {
      field?.setOpacity(
        DEFAULT_FIELD_OPACITY * fieldOpacity(instance.getZoom()),
      );
    });
  };

  const addParticles = (instance: MapLibreMap): void => {
    const wind = input.wind.value;
    if (!wind || particles) return;
    const width = input.host.value?.clientWidth ?? 0;
    const dpr = globalThis.devicePixelRatio ?? 1;
    particles = new WindParticleLayer({
      u: wind.u,
      v: wind.v,
      count: particleCount(width, dpr, input.reducedMotion),
      animated: !input.reducedMotion,
    });
    instance.addLayer(particles);
  };

  const addDistricts = (instance: MapLibreMap): void => {
    const district = input.district.value;
    if (!district) return;
    const sourceId = `globe-districts-${district.country}`;
    if (instance.getSource(sourceId)) return;
    instance.addSource(sourceId, { type: 'vector', tiles: [district.url] });
    instance.addLayer({
      id: `${sourceId}-fill`,
      type: 'fill',
      source: sourceId,
      paint: {
        'fill-color': paletteFor('rain')[3] ?? '#4292c6',
        // The handover ramp, read by MapLibre at paint time.
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 6.5, 0, 8, 1],
      },
    });
  };

  const wire = (): void => {
    const instance = map.value;
    if (!instance || !wired) return;
    addField(instance);
    addParticles(instance);
    addDistricts(instance);
  };

  const mount = async (): Promise<void> => {
    if (map.value) return;
    const host = input.host.value;
    if (!host || typeof window === 'undefined') return;
    const rect = host.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const { Map } = await import('maplibre-gl');
    const camera = openingCamera(input.centroid);
    const created = new Map({
      container: host,
      style: input.style,
      center: camera.center,
      zoom: camera.zoom,
      pitch: camera.pitch,
      attributionControl: false,
    });
    // MapLibre 6 sets the projection on the map, not in its options: a globe
    // draws with projectTile(), the mercator prelude never runs.
    created.setProjection({ type: 'globe' });
    map.value = created;
    created.once('idle', () => {
      wired = true;
      wire();
      input.onIdle();
    });
    const stop = (): void => {
      interacted = true;
      stopRotation();
    };
    const canvas = created.getCanvas();
    canvas.addEventListener('pointerdown', stop, { once: true });
    canvas.addEventListener('wheel', stop, { once: true });
    canvas.addEventListener('touchstart', stop, { once: true });
    if (shouldRotate(input.reducedMotion, interacted)) {
      frame = requestAnimationFrame(rotate);
    }
  };

  watch(input.frames, () => {
    if (field) field.setFrames(input.frames.value, input.mix.value);
    else wire();
  });
  watch(input.mix, (value) => field?.setMix(value));
  watch(input.wind, () => wire());
  watch(input.district, () => wire());
  watch(input.mountWhen, (ready) => {
    if (ready) void mount();
  });

  const dispose = (): void => {
    stopRotation();
    field = null;
    particles = null;
    wired = false;
    map.value?.remove();
    map.value = null;
  };

  return { map, mount, dispose };
}
