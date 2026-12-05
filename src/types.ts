/**
 * The forecast models the catalogue can publish a field for. The strings are the
 * dataset's own model keys, so a URL is never assembled from a display name.
 */
export type GlobeModel = 'gfs' | 'ecmwf-ifs';

/** A quantised field the weather layers know how to draw. */
export type GlobeField = 'rain' | 'tmax' | 'tmin' | 'wind-u' | 'wind-v';

/** One catalogue layer, as the caller's catalogue defines it. */
export interface GlobeLayer {
  /** Catalogue id: `'forecast-rain'`, `'wind'`, `'flood-risk'`. */
  readonly id: string;
  /** The catalogue's own label; never typed by the app. */
  readonly label: string;
  /** A global field, or a district dataset drawn when zoomed in. */
  readonly kind: 'field' | 'district';
  /** Models that publish this layer; empty for a district layer. */
  readonly models: readonly GlobeModel[];
  /** Fields this layer draws; empty for a district layer. */
  readonly fields: readonly GlobeField[];
}

/**
 * Where a globe reads its data. The component names no host, bucket or key: the
 * caller supplies every URL, and a locked country has no district URL at all.
 */
export interface GlobeDataSource {
  /** The run/day index for one model and field. */
  indexUrl(model: GlobeModel, field: string): string;
  /** The quantised grid for one run and day. */
  gridUrl(model: GlobeModel, field: string, run: string, day: string): string;
  /** A district MVT template; absent when the caller may show no districts. */
  districtUrl?(dataset: string, country: string): string;
}

/** What the globe is showing right now. */
export interface GlobeSelection {
  readonly layerId: string;
  readonly model: GlobeModel;
  readonly dayIndex: number;
}

/**
 * The index a builder writes beside a field's grids. Mirrors the API contract;
 * every number a shader needs to place a cell is here.
 */
export interface FieldIndexDto {
  readonly model: GlobeModel;
  readonly field: GlobeField;
  readonly run: string;
  readonly days: readonly string[];
  readonly width: number;
  readonly height: number;
  readonly lonMin: number;
  readonly latMax: number;
  readonly step: number;
  readonly scale: number;
  readonly offset: number;
  readonly unit: string;
  readonly builtAt: string;
}

/** A pointer value read from the field, or null where the grid has no data. */
export interface GlobeHover {
  readonly lon: number;
  readonly lat: number;
  readonly value: number | null;
  readonly unit: string;
}

/** A district the visitor clicked. */
export interface GlobeSelect {
  readonly areaId: string;
}

/** A click on a country whose numbers the caller may not show. */
export interface GlobeLockedClick {
  readonly country: string;
}
