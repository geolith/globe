import { ref } from 'vue';
import type { Ref } from 'vue';
import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type {
  FieldIndexDto,
  GlobeDataSource,
  GlobeField,
  GlobeSelection,
} from '../types';

/** What the field layer is doing, as the page reports it. */
export type GlobeStatus = 'idle' | 'loading' | 'ready' | 'empty' | 'error';

/** Everything `useGlobeFields` reads. */
export interface GlobeFieldsInput {
  readonly source: GlobeDataSource;
  readonly selection: Ref<GlobeSelection>;
  /** The catalogue layer's fields; the first one is drawn and blended. */
  readonly fields?: readonly GlobeField[];
  readonly fetchJson: (url: string) => Promise<unknown>;
  /** The grid's decoded bytes: the transport un-gzips, never the shader. */
  readonly fetchBytes: (url: string) => Promise<Uint8Array>;
}

/** The field frames and their state. */
export interface GlobeFields {
  readonly index: Ref<FieldIndexDto | null>;
  readonly frames: Ref<readonly Grid[]>;
  /** `0` shows `frames[0]`, `1` shows `frames[1]`. */
  readonly mix: Ref<number>;
  readonly status: Ref<GlobeStatus>;
  /** The index's own day labels, in order. */
  readonly labels: Ref<readonly string[]>;
  load(): Promise<void>;
}

const isIndex = (value: unknown): value is FieldIndexDto => {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<FieldIndexDto>;
  return (
    typeof candidate.run === 'string' &&
    Array.isArray(candidate.days) &&
    typeof candidate.width === 'number' &&
    typeof candidate.height === 'number' &&
    typeof candidate.step === 'number'
  );
};

/** A 404 is a country or run with no data, not a broken globe. */
const isMissing = (error: unknown): boolean => {
  const status = (error as { status?: unknown } | null)?.status;
  if (status === 404) return true;
  return /404|not found/i.test(String(error));
};

/** `'forecast-rain'` → `'rain'`, for a caller that passes no field list. */
const fieldFromLayer = (layerId: string): GlobeField => {
  const tail = layerId.split('-').pop() ?? '';
  if (tail === 'rain') return 'rain';
  if (tail === 'temperature' || tail === 'tmax' || tail === 'tmin')
    return 'tmax';
  return 'wind-u';
};

/**
 * Loads one field's index, then the selected day and the day after it, so the
 * shader can blend. The composable never invents a zero field: no data is
 * `'empty'` and a failed grid after a good index keeps the frames it had.
 */
export function useGlobeFields(input: GlobeFieldsInput): GlobeFields {
  const index = ref<FieldIndexDto | null>(null);
  const frames = ref<readonly Grid[]>([]);
  const mix = ref(0);
  const status = ref<GlobeStatus>('idle');
  const labels = ref<readonly string[]>([]);

  let run = 0;

  const meta = (dto: FieldIndexDto, day: string) => ({
    field: dto.field,
    run: dto.run,
    day,
    width: dto.width,
    height: dto.height,
    lonMin: dto.lon_min,
    latMax: dto.lat_max,
    step: dto.step,
    scale: dto.scale,
    offset: dto.offset,
    unit: dto.unit,
  });

  const load = async (): Promise<void> => {
    const ticket = ++run;
    const { source, selection } = input;
    const field = input.fields?.[0] ?? fieldFromLayer(selection.value.layerId);
    const model = selection.value.model;
    status.value = 'loading';

    let dto: FieldIndexDto;
    try {
      const raw = await input.fetchJson(source.indexUrl(model, field));
      if (!isIndex(raw)) throw new Error('field index is not an index');
      dto = raw;
    } catch (error) {
      if (ticket !== run) return;
      frames.value = [];
      index.value = null;
      labels.value = [];
      mix.value = 0;
      status.value = isMissing(error) ? 'empty' : 'error';
      return;
    }

    if (ticket !== run) return;
    index.value = dto;
    labels.value = dto.days;

    const at = Math.min(
      Math.max(selection.value.dayIndex, 0),
      dto.days.length - 1,
    );
    const day = dto.days[at];
    if (day === undefined) {
      frames.value = [];
      status.value = 'empty';
      return;
    }
    const nextDay = dto.days[at + 1] ?? day;

    try {
      const first = await input.fetchBytes(
        source.gridUrl(model, field, dto.run, day),
      );
      const second =
        nextDay === day
          ? first
          : await input.fetchBytes(
              source.gridUrl(model, field, dto.run, nextDay),
            );
      if (ticket !== run) return;
      frames.value = [
        decodeGrid(first, meta(dto, day)),
        decodeGrid(second, meta(dto, nextDay)),
      ];
      mix.value = 0;
      status.value = 'ready';
    } catch (error) {
      if (ticket !== run) return;
      status.value = isMissing(error) ? 'empty' : 'error';
    }
  };

  return { index, frames, mix, status, labels, load };
}
