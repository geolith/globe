import { computed, ref } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import type { GlobeLayer, GlobeModel, GlobeSelection } from '../types';

/** What the visitor has explored: which layers, and since when (epoch ms). */
export interface Explored {
  readonly layers: ReadonlySet<string>;
  readonly startedAt: number;
}

/** Everything a globe page drives from one place. */
export interface GlobeState {
  readonly selection: Ref<GlobeSelection>;
  readonly playing: Ref<boolean>;
  readonly explored: Ref<Explored>;
  /** The layer the selection names, or null when the catalogue has no match. */
  readonly layer: ComputedRef<GlobeLayer | null>;
  /** The last frame index the caller's run published. */
  readonly lastDay: ComputedRef<number>;
  select(layerId: string): void;
  setModel(model: GlobeModel): void;
  setDay(index: number): void;
  togglePlaying(value?: boolean): void;
  /** False when `country` may show district numbers. */
  lockFor(country: string): boolean;
}

const clamp = (value: number, max: number): number => {
  if (!Number.isFinite(value)) return 0;
  const whole = Math.trunc(value);
  if (whole < 0) return 0;
  // A run with no day has no last frame; the index a consumer reads stays 0
  // rather than -1, which would name `days[-1]` (undefined).
  if (max < 0) return 0;
  return whole > max ? max : whole;
};

/**
 * The globe's state machine: which layer, model and day are showing, whether it
 * plays, and which countries may show district numbers.
 *
 * Pure Vue reactivity — no browser API and no HTTP — so a page and a test share
 * one behaviour. `now` is injected so a test can advance the exploration clock
 * without sleeping.
 */
export function useGlobeState(initial: {
  readonly layers: readonly GlobeLayer[];
  readonly days: number;
  readonly unlocked: boolean;
  readonly unlockedCountries: readonly string[];
  readonly now?: () => number;
}): GlobeState {
  const { layers, unlocked, unlockedCountries } = initial;
  const now = initial.now ?? (() => Date.now());
  const dayCount = clamp(initial.days, Number.MAX_SAFE_INTEGER);
  const opening = layers[0];

  const selection = ref<GlobeSelection>({
    layerId: opening?.id ?? '',
    // A field layer opens on its first published model; a district layer has
    // none, and the model of the opening layer stays for the readout.
    model: opening?.models[0] ?? 'ecmwf-ifs',
    dayIndex: 0,
  });

  const playing = ref(false);

  // The opening layer counts as explored: the visitor is looking at it.
  const explored = ref<Explored>({
    layers: new Set(opening ? [opening.id] : []),
    startedAt: now(),
  });
  const lastDay = computed(() => Math.max(0, dayCount - 1));

  const layer = computed<GlobeLayer | null>(
    () => layers.find((entry) => entry.id === selection.value.layerId) ?? null,
  );

  const remember = (layerId: string): void => {
    if (explored.value.layers.has(layerId)) return;
    explored.value = {
      layers: new Set([...explored.value.layers, layerId]),
      startedAt: explored.value.startedAt,
    };
  };

  const select = (layerId: string): void => {
    const next = layers.find((entry) => entry.id === layerId);
    if (!next) return;
    const model = next.models.includes(selection.value.model)
      ? selection.value.model
      : (next.models[0] ?? selection.value.model);
    selection.value = { ...selection.value, layerId, model };
    remember(layerId);
  };

  const setModel = (model: GlobeModel): void => {
    if (!layer.value?.models.includes(model)) return;
    selection.value = { ...selection.value, model };
  };

  const setDay = (index: number): void => {
    selection.value = {
      ...selection.value,
      dayIndex: clamp(index, lastDay.value),
    };
  };

  const togglePlaying = (value?: boolean): void => {
    playing.value = value ?? !playing.value;
  };

  const lockFor = (country: string): boolean => {
    if (unlocked) return false;
    const key = country.trim().toLowerCase();
    return !unlockedCountries.some((entry) => entry.toLowerCase() === key);
  };

  return {
    selection,
    playing,
    explored,
    layer,
    lastDay,
    select,
    setModel,
    setDay,
    togglePlaying,
    lockFor,
  };
}
