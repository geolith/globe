import { ref } from 'vue';
import type { Ref } from 'vue';
import type { Grid } from '@geoql/maplibre-gl-weather';
import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { FieldIndexDto, GlobeDataSource, GlobeSelection } from '../types';
import type { GlobeStatus } from './use-globe-fields';

/** The wind pair the particle layer advects through. */
export interface WindPair {
  readonly u: Grid;
  readonly v: Grid;
}

/** Everything `useGlobeParticles` reads. */
export interface GlobeParticlesInput {
  readonly source: GlobeDataSource;
  readonly selection: Ref<GlobeSelection>;
  readonly fetchJson: (url: string) => Promise<unknown>;
  readonly fetchBytes: (url: string) => Promise<Uint8Array>;
}

/** The wind grids and their state. */
export interface GlobeParticles {
  readonly wind: Ref<WindPair | null>;
  readonly status: Ref<GlobeStatus>;
  load(): Promise<void>;
}

const isIndex = (value: unknown): value is FieldIndexDto => {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<FieldIndexDto>;
  return (
    typeof candidate.run === 'string' &&
    Array.isArray(candidate.days) &&
    typeof candidate.width === 'number' &&
    typeof candidate.height === 'number'
  );
};

const dayOf = (dto: FieldIndexDto, index: number): string | null => {
  const at = Math.min(Math.max(index, 0), dto.days.length - 1);
  return dto.days[at] ?? null;
};

/**
 * Loads the 10 m wind pair (`u` east, `v` north) for the selected day. A layer
 * with no wind fields, or a run that published none, is `'empty'` — the globe
 * then draws the field alone, never particles advected by zero wind.
 */
export function useGlobeParticles(input: GlobeParticlesInput): GlobeParticles {
  const wind = ref<WindPair | null>(null);
  const status = ref<GlobeStatus>('idle');

  let run = 0;

  const one = async (
    model: GlobeSelection['model'],
    field: 'wind-u' | 'wind-v',
    dayIndex: number,
  ): Promise<Grid | null> => {
    const raw = await input.fetchJson(input.source.indexUrl(model, field));
    if (!isIndex(raw)) throw new Error('wind index is not an index');
    const day = dayOf(raw, dayIndex);
    if (day === null) return null;
    const bytes = await input.fetchBytes(
      input.source.gridUrl(model, field, raw.run, day),
    );
    return decodeGrid(bytes, {
      field,
      run: raw.run,
      day,
      width: raw.width,
      height: raw.height,
      lonMin: raw.lonMin,
      latMax: raw.latMax,
      step: raw.step,
      scale: raw.scale,
      offset: raw.offset,
      unit: raw.unit,
    });
  };

  const load = async (): Promise<void> => {
    const ticket = ++run;
    status.value = 'loading';
    const { model, dayIndex } = input.selection.value;
    try {
      const [u, v] = await Promise.all([
        one(model, 'wind-u', dayIndex),
        one(model, 'wind-v', dayIndex),
      ]);
      if (ticket !== run) return;
      if (!u || !v) {
        wind.value = null;
        status.value = 'empty';
        return;
      }
      wind.value = { u, v };
      status.value = 'ready';
    } catch (error) {
      if (ticket !== run) return;
      const missing = (error as { status?: unknown } | null)?.status === 404;
      status.value = missing ? 'empty' : 'error';
      if (missing) wind.value = null;
    }
  };

  return { wind, status, load };
}
