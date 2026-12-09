import { computed, ref, shallowRef, toValue, watch } from 'vue';
import type { ComputedRef, MaybeRefOrGetter, Ref } from 'vue';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type {
  GlobeDataSource,
  GlobeLayer,
  GlobeModel,
  WindPair,
} from '../types';
import { createGlobeGrids } from './use-globe-grids';
import { useGlobePlayback } from './use-globe-playback';
import type { Playback } from './use-globe-playback';
import type { GlobeStatus } from './use-globe-fields';
import { compass, windFrom } from '../utils/wind-speed';
import { firstFullDay, partialFrom } from '../utils/dates';
import { legendFor, valuePalette } from '../utils/ramps';
import type { Legend } from '../utils/ramps';
import { topicsOf } from '../utils/topics';
import type { GlobeTopic } from '../utils/topics';

/** Everything the experience reads from its page. */
export interface GlobeExperienceInput {
  readonly layers: readonly GlobeLayer[];
  readonly source: GlobeDataSource;
  readonly fetchJson: (url: string) => Promise<unknown>;
  readonly fetchBytes: (url: string) => Promise<Uint8Array>;
  readonly reducedMotion: boolean;
  /** False holds every read (a page that has no pass yet). */
  readonly enabled?: MaybeRefOrGetter<boolean>;
  readonly start?: {
    readonly layerId?: string;
    readonly model?: GlobeModel;
    /** The day on screen, as an index into the run's days. */
    readonly day?: number;
  };
}

/** A value read from the field, with the words to show it. */
export interface GlobeReading {
  readonly value: number;
  /** The layer's `lowField` at the same point and day, when it has one. */
  readonly low: number | null;
  readonly unit: string;
  /** `'from NW'` for wind, nothing otherwise. */
  readonly detail: string;
}

/** The experience's state, for the components and the map. */
export interface GlobeExperience {
  readonly topics: readonly GlobeTopic[];
  readonly layerId: Ref<string>;
  readonly model: Ref<GlobeModel>;
  readonly overlay: Ref<boolean>;
  readonly topic: ComputedRef<GlobeTopic | null>;
  readonly layer: ComputedRef<GlobeLayer | null>;
  readonly models: ComputedRef<readonly GlobeModel[]>;
  readonly windTopic: ComputedRef<boolean>;
  /** True when the wind particles are drawn. */
  readonly particles: ComputedRef<boolean>;
  readonly days: Ref<readonly string[]>;
  readonly run: Ref<string>;
  readonly position: Ref<number>;
  /** The UTC hour the day on screen starts at, or null for a whole day. */
  readonly partial: ComputedRef<number | null>;
  readonly dayIndex: ComputedRef<number>;
  readonly frames: Ref<readonly Grid[]>;
  readonly mix: Ref<number>;
  readonly wind: Ref<WindPair | null>;
  readonly status: Ref<GlobeStatus>;
  readonly palette: ComputedRef<readonly string[] | null>;
  readonly legend: ComputedRef<Legend | null>;
  readonly playback: Playback;
  selectTopic(id: string): void;
  selectLayer(id: string): void;
  setModel(model: GlobeModel): void;
  setDay(index: number): void;
  reading(lon: number, lat: number): GlobeReading | null;
  reload(): Promise<void>;
}

const isWind = (layer: GlobeLayer | null): boolean =>
  layer?.fields[0]?.startsWith('wind') ?? false;

/**
 * The globe's whole behaviour in one place: which topic, variant, model and
 * day are showing; the grids for them, kept for the session; the two frames the
 * shader blends and where it is between them; the wind pair; the legend; the
 * play loop; and the value at a point. Pages and tests share it.
 *
 * What is on screen is replaced only when its replacement is ready, so a model
 * switch or a scrub never flashes an empty globe.
 */
export function useGlobeExperience(
  input: GlobeExperienceInput,
): GlobeExperience {
  const topics = topicsOf(input.layers);
  const opening =
    input.layers.find((layer) => layer.id === input.start?.layerId) ??
    input.layers[0] ??
    null;
  const layerId = ref(opening?.id ?? '');
  const model = ref<GlobeModel>(
    input.start?.model && opening?.models.includes(input.start.model)
      ? input.start.model
      : (opening?.models[0] ?? 'ecmwf-ifs'),
  );
  const overlay = ref(false);
  const days = shallowRef<readonly string[]>([]);
  const run = ref('');
  const position = ref(0);
  const frames = shallowRef<readonly Grid[]>([]);
  /** The `lowField`'s pair for the same days, when the layer has one. */
  const lowFrames = shallowRef<readonly Grid[]>([]);
  const mix = ref(0);
  const wind = shallowRef<WindPair | null>(null);
  const status = ref<GlobeStatus>('idle');
  const grids = createGlobeGrids(input);
  /** The variant last chosen in each topic, so Rain → Temp → Rain is stable. */
  const variants = new Map<string, string>();

  const layer = computed(
    () => input.layers.find((entry) => entry.id === layerId.value) ?? null,
  );
  const topic = computed(
    () =>
      topics.find((entry) =>
        entry.layers.some((candidate) => candidate.id === layerId.value),
      ) ?? null,
  );
  const models = computed(() => layer.value?.models ?? []);
  const windTopic = computed(() => isWind(layer.value));
  const particles = computed(
    () => !input.reducedMotion && (windTopic.value || overlay.value),
  );
  const last = computed(() => Math.max(days.value.length - 1, 0));
  const dayIndex = computed(() =>
    Math.min(Math.floor(position.value + 1e-6), last.value),
  );
  const partial = computed(() => {
    const day = days.value[dayIndex.value];
    return day === undefined ? null : partialFrom(run.value, day);
  });
  const palette = computed(() => {
    const first = frames.value[0];
    return first ? valuePalette(first.meta) : null;
  });
  const legend = computed<Legend | null>(() => {
    const first = frames.value[0];
    return first ? legendFor(first.meta.field, first.meta.unit) : null;
  });
  const enabled = (): boolean => toValue(input.enabled) ?? true;

  let ticket = 0;
  /** The layer and model of the frames on screen (`id model`), or null. */
  let shown: string | null = null;

  /**
   * Loads the pair of frames for a day, and swaps them in together. `day` is an
   * index, or a UTC date (kept across a model switch: the other model's list may
   * start on another date), or nothing for the opening day: the first whole one.
   */
  const show = async (day?: number | string): Promise<void> => {
    if (!enabled() || layer.value === null) return;
    const mine = ++ticket;
    const field = layer.value.fields[0];
    if (field === undefined) return;
    const current = model.value;
    const needWind = particles.value || windTopic.value;
    // The frames on screen belong to another layer or model: they may stay
    // while these load (no empty flash), but the globe says it is loading.
    const key = `${layer.value.id} ${current}`;
    const switching = shown !== null && shown !== key;
    if (frames.value.length === 0 || switching) status.value = 'loading';
    try {
      const dto = await grids.index(
        current,
        windTopic.value ? 'wind-u' : field,
      );
      const wanted =
        typeof day === 'number'
          ? day
          : typeof day === 'string' && dto.days.includes(day)
            ? dto.days.indexOf(day)
            : firstFullDay(dto.run, dto.days);
      const whole = Math.min(Math.max(wanted, 0), dto.days.length - 1);
      const first = dto.days[whole];
      const second = dto.days[Math.min(whole + 1, dto.days.length - 1)];
      if (first === undefined || second === undefined) {
        if (mine === ticket) status.value = 'empty';
        return;
      }
      const low = layer.value.lowField;
      // The minimum is a reading, not a picture: a missing grid leaves it out.
      const lowOf = (day: string): Promise<Grid | null> =>
        low === undefined
          ? Promise.resolve(null)
          : grids.frame(current, low, day).catch(() => null);
      const [a, b, pair, la, lb] = await Promise.all([
        grids.frame(current, field, first),
        grids.frame(current, field, second),
        needWind ? grids.wind(current, first) : Promise.resolve(null),
        lowOf(first),
        lowOf(second),
      ]);
      if (mine !== ticket) return;
      days.value = dto.days;
      run.value = dto.run;
      position.value = whole;
      mix.value = 0;
      frames.value = [a, b];
      lowFrames.value = la !== null && lb !== null ? [la, lb] : [];
      wind.value = pair;
      shown = key;
      status.value = 'ready';
      // The next step is warm before the loop asks for it.
      const ahead = dto.days[Math.min(whole + 2, dto.days.length - 1)];
      if (ahead !== undefined) void grids.frame(current, field, ahead);
    } catch (cause) {
      if (mine !== ticket) return;
      const missing = (cause as { status?: unknown } | null)?.status === 404;
      // Another layer's frames never stay under this layer's name.
      if (frames.value.length === 0 || missing || shown !== key) {
        frames.value = [];
        lowFrames.value = [];
        wind.value = null;
        shown = null;
      }
      status.value = missing ? 'empty' : 'error';
    }
  };

  const playback = useGlobePlayback({
    position,
    mix,
    last,
    reducedMotion: input.reducedMotion,
    show,
  });

  // A link can carry the day on screen (`?day=3`): used once, on the first load.
  let startDay = input.start?.day;
  const reload = (): Promise<void> => {
    // Consumed only by a load that can run: a host that starts the globe late
    // (a pass that takes a second) must not lose the day its link carried.
    if (days.value.length === 0 && startDay !== undefined && enabled()) {
      const first = startDay;
      startDay = undefined;
      return show(first);
    }
    return show(days.value[Math.floor(position.value)]);
  };

  const selectLayer = (id: string): void => {
    const next = input.layers.find((entry) => entry.id === id);
    if (!next || next.id === layerId.value) return;
    playback.stop();
    if (next.topic !== undefined) variants.set(next.topic, next.id);
    layerId.value = next.id;
    if (!next.models.includes(model.value)) {
      model.value = next.models[0] ?? model.value;
    }
  };

  const selectTopic = (id: string): void => {
    const next = topics.find((entry) => entry.id === id);
    if (!next) return;
    const remembered = variants.get(id);
    const target =
      next.layers.find((entry) => entry.id === remembered) ?? next.layers[0];
    if (target) selectLayer(target.id);
  };

  const setModel = (next: GlobeModel): void => {
    if (!models.value.includes(next) || next === model.value) return;
    playback.stop();
    model.value = next;
  };

  const setDay = (index: number): void => {
    playback.stop();
    void show(index);
  };

  /** The field's value at a point, blended exactly as the shader blends. */
  const reading = (lon: number, lat: number): GlobeReading | null => {
    const blend = (pair: readonly Grid[]): number | null => {
      const [a, b] = pair;
      if (a === undefined) return null;
      const va = a.valueAt(lon, lat);
      const vb = (b ?? a).valueAt(lon, lat);
      return va === null
        ? vb
        : vb === null
          ? va
          : va * (1 - mix.value) + vb * mix.value;
    };
    const a = frames.value[0];
    if (a === undefined) return null;
    const value = blend(frames.value);
    if (value === null) return null;
    const low = blend(lowFrames.value);
    const pair = wind.value;
    let detail = '';
    if (windTopic.value && pair) {
      const east = pair.u.valueAt(lon, lat);
      const north = pair.v.valueAt(lon, lat);
      if (east !== null && north !== null) {
        detail = `from ${compass(windFrom(east, north))}`;
      }
    }
    return { value, low, unit: legend.value?.unit ?? a.meta.unit, detail };
  };

  watch([layerId, model, overlay, () => enabled()], () => void reload(), {
    immediate: true,
  });

  return {
    topics,
    layerId,
    model,
    overlay,
    topic,
    layer,
    models,
    windTopic,
    particles,
    days,
    run,
    position,
    partial,
    dayIndex,
    frames,
    mix,
    wind,
    status,
    palette,
    legend,
    playback,
    selectTopic,
    selectLayer,
    setModel,
    setDay,
    reading,
    reload,
  };
}
