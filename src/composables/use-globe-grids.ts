import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { Grid } from '@geoql/maplibre-gl-weather';
import type { FieldIndexDto, GlobeDataSource, GlobeModel } from '../types';
import { speedGrid } from '../utils/wind-speed';

/** How long an index (a pointer to the newest run) is trusted in a session. */
const INDEX_TTL_MS = 5 * 60_000;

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

/** What the grid loaders need from the page. */
export interface GlobeGridsInput {
  readonly source: GlobeDataSource;
  readonly fetchJson: (url: string) => Promise<unknown>;
  readonly fetchBytes: (url: string) => Promise<Uint8Array>;
}

/** The grids of a session: indexes, days and wind speed, each fetched once. */
export interface GlobeGrids {
  index(model: GlobeModel, field: string): Promise<FieldIndexDto>;
  /** One field on one day. `'wind'` is the speed, computed from u and v. */
  frame(model: GlobeModel, field: string, day: string): Promise<Grid>;
  /** The wind components of a day, for the particles. */
  wind(model: GlobeModel, day: string): Promise<{ u: Grid; v: Grid }>;
}

/**
 * Loads and keeps the decoded grids. A day of a run never changes, so a grid is
 * fetched once per session and a play loop or a scrub back is free. The index is
 * a pointer to the newest run and is read again after a few minutes. A failed
 * load is forgotten, so a retry asks again.
 */
export function createGlobeGrids(input: GlobeGridsInput): GlobeGrids {
  const indexes = new Map<
    string,
    { at: number; promise: Promise<FieldIndexDto> }
  >();
  const grids = new Map<string, Promise<Grid>>();

  const remember = <T>(
    cache: Map<string, Promise<T>>,
    key: string,
    load: () => Promise<T>,
  ): Promise<T> => {
    const known = cache.get(key);
    if (known) return known;
    const promise = load().catch((cause: unknown) => {
      cache.delete(key);
      throw cause;
    });
    cache.set(key, promise);
    return promise;
  };

  const index = (model: GlobeModel, field: string): Promise<FieldIndexDto> => {
    const key = `${model}|${field}`;
    const known = indexes.get(key);
    if (known && Date.now() - known.at < INDEX_TTL_MS) return known.promise;
    const promise = input
      .fetchJson(input.source.indexUrl(model, field))
      .then((raw) => {
        if (!isIndex(raw)) throw new Error('field index is not an index');
        return raw;
      })
      .catch((cause: unknown) => {
        indexes.delete(key);
        throw cause;
      });
    indexes.set(key, { at: Date.now(), promise });
    return promise;
  };

  const component = (
    model: GlobeModel,
    field: string,
    day: string,
  ): Promise<Grid> => {
    return index(model, field).then((dto) =>
      remember(grids, `${model}|${field}|${dto.run}|${day}`, async () => {
        const bytes = await input.fetchBytes(
          input.source.gridUrl(model, field, dto.run, day),
        );
        return decodeGrid(bytes, {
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
      }),
    );
  };

  const wind = async (
    model: GlobeModel,
    day: string,
  ): Promise<{ u: Grid; v: Grid }> => {
    const [u, v] = await Promise.all([
      component(model, 'wind-u', day),
      component(model, 'wind-v', day),
    ]);
    return { u, v };
  };

  const frame = async (
    model: GlobeModel,
    field: string,
    day: string,
  ): Promise<Grid> => {
    if (field !== 'wind-u' && field !== 'wind-v') {
      return component(model, field, day);
    }
    const pair = await wind(model, day);
    const dto = await index(model, 'wind-u');
    return remember(grids, `${model}|speed|${dto.run}|${day}`, () =>
      Promise.resolve(speedGrid(pair.u, pair.v)),
    );
  };

  return { index, frame, wind };
}
