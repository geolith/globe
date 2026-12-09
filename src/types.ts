import type { Grid } from '@geoql/maplibre-gl-weather';
import type { StyleSpecification } from 'maplibre-gl';
import type { Ref } from 'vue';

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
  /**
   * The catalogue's topic id. Layers that share one are variants of a topic
   * (Max and Min of the temperature forecast); a layer with none is a topic
   * of its own.
   */
  readonly topic?: string;
  /** The topic's own name, the one a control shows. */
  readonly topicLabel?: string;
  /** The variant's name inside its topic (`'Max'`, `'Min'`). */
  readonly variant?: string;
  /**
   * A second field read beside the drawn one for the same day and model, and
   * shown with it (Temperature: the minimum, `31° / 19°`). Loaded only while
   * this layer is on.
   */
  readonly lowField?: GlobeField;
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
  readonly lon_min: number;
  readonly lat_max: number;
  readonly step: number;
  readonly scale: number;
  readonly offset: number;
  readonly unit: string;
  readonly built_at: string;
  /** The source's own credit line, verbatim from the builder. */
  readonly credit?: string;
  /** The licence the source's terms name. */
  readonly licence?: string;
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

/** The wind pair the particle layer advects through. */
export interface WindPair {
  readonly u: Grid;
  readonly v: Grid;
}

/** A district source the map may draw. */
export interface DistrictSource {
  readonly country: string;
  readonly url: string;
}

/** Everything the globe draws; the page supplies all of it. */
export interface GlobeCanvasProps {
  readonly layers: readonly GlobeLayer[];
  readonly dataSource: GlobeDataSource;
  readonly style: StyleSpecification;
  readonly status: 'loading' | 'ready' | 'empty' | 'error';
  readonly scheme?: 'light' | 'dark';
  readonly centroid?: readonly [number, number] | null;
  readonly reducedMotion?: boolean;
  readonly frames?: readonly Grid[];
  /**
   * Where the field is between its two frames, 0–1. Pass the ref itself while
   * it plays: it changes every animation frame, and a ref read here does not
   * re-render the host each frame.
   */
  readonly mix?: number | Readonly<Ref<number>>;
  readonly palette?: readonly string[] | null;
  readonly wind?: WindPair | null;
  /** False keeps the wind grids but hides the particles. */
  readonly particles?: boolean;
  readonly district?: DistrictSource | null;
  /** The planet on a dark sky with an atmosphere, turning until first touch. */
  readonly immersive?: boolean;
}

/** A country the reader can fly to (the host's own list; never typed here). */
export interface GlobeCountry {
  readonly code: string;
  readonly name: string;
  /** A short note beside the name, e.g. 'districts' for an unlocked country. */
  readonly note?: string;
}

/** Everything the whole experience needs from its host. */
export interface GlobeExperienceProps {
  /** The catalogue's layers (a topic's variants share a `topic`). */
  readonly layers: readonly GlobeLayer[];
  /** How a model is written for a reader; the catalogue's words. */
  readonly modelLabels: Readonly<Record<GlobeModel, string>>;
  readonly dataSource: GlobeDataSource;
  readonly fetchJson: (url: string) => Promise<unknown>;
  readonly fetchBytes: (url: string) => Promise<Uint8Array>;
  readonly style: StyleSpecification;
  readonly scheme?: 'light' | 'dark';
  readonly centroid?: readonly [number, number] | null;
  readonly district?: DistrictSource | null;
  readonly reducedMotion?: boolean;
  /** False holds every read and the map (a page with no pass yet). */
  readonly enabled?: boolean;
  readonly start?: {
    readonly layerId?: string;
    readonly model?: GlobeModel;
    /** The day on screen, as an index into the run's days. */
    readonly day?: number;
  };
  /**
   * The immersive layout: the map is the page, one control cluster floats on it
   * (a bottom sheet on a phone, a rail and a time bar when wide) and the country
   * is a chip on the map. Off keeps the stacked layout of 0.2.x.
   */
  readonly immersive?: boolean;
  readonly countries?: readonly GlobeCountry[];
  readonly country?: string;
}

/** The pointer readout: a value and its unit, or nothing at all. */
export interface GlobeReadoutProps {
  readonly value?: number | null;
  /** The minimum beside the value (a layer with a `lowField`): `31° / 19°`. */
  readonly low?: number | null;
  readonly unit: string;
  /** A second fact about the point (`from NW` for wind). */
  readonly detail?: string;
}

/** The locked country and the hook a page uses to open its own ask. */
export interface GlobeLockProps {
  readonly country: string;
  /**
   * How many countries the caller's catalogue opens with one unlock. The
   * caller owns that catalogue, so it owns the number: absent or 0 promises no
   * count (house rule 37, "no catalogue list typed here").
   */
  readonly countries?: number;
}

/** The map's view as a page's address keeps it (country, layer, model, day, open area). */
export interface MapView {
  readonly country: string | null;
  readonly layer: string | null;
  readonly model: string | null;
  readonly day: number | null;
  /** The area whose detail is open, or null. */
  readonly area: string | null;
}

/** A change to some keys of the view; null removes a key. */
export type MapViewPatch = { readonly [K in keyof MapView]?: MapView[K] };

/** What a page gives the map shell (`GlobeShell`). */
export interface GlobeShellProps {
  readonly layers: readonly GlobeLayer[];
  readonly modelLabels: Readonly<Record<GlobeModel, string>>;
  readonly dataSource: GlobeDataSource;
  readonly fetchJson: GlobeExperienceProps['fetchJson'];
  readonly fetchBytes: GlobeExperienceProps['fetchBytes'];
  /**
   * The basemap style. Hold it plain (`shallowRef`/`markRaw`) and build it
   * once per theme: a new style (not a copy of the same one) reloads the map.
   */
  readonly mapStyle?: StyleSpecification;
  /**
   * @deprecated Use `mapStyle`. Vue copies a reactive object bound to a prop
   * named `style` on every render of the host; the shell treats a copy as
   * the same style, but `mapStyle` avoids the copy. Removed in 0.4.
   */
  readonly style?: StyleSpecification;
  readonly scheme?: GlobeExperienceProps['scheme'];
  /** The visitor's (or the chosen) country, `[lon, lat]`; the globe opens on it. */
  readonly centroid?: readonly [number, number] | null;
  readonly district?: DistrictSource | null;
  readonly reducedMotion?: boolean;
  /** False holds every data request (a host waiting for a pass). */
  readonly enabled?: boolean;
  readonly start?: GlobeExperienceProps['start'];
  /** The panel's title (a narrow pane shows it in the open sheet). */
  readonly title?: string;
  /** The library's zoom buttons; a phone pinches, so a host may turn them off. */
  readonly navigation?: boolean;
  /** A phone shows the topics as one-tap chips on the peek row (default on). */
  readonly peekTopics?: boolean;
  /** The map's sources, shown as a compact credit on the map (bottom-right). */
  readonly attribution?: readonly string[];
}

/** The four things the globe can draw at once. */
export type GlobeLayerSlot = 'field' | 'district' | 'particles' | 'outlines';

/** What is on the globe: one field, one district layer, particles, outlines. */
export interface GlobeLayers {
  readonly field: {
    readonly id: string | null;
    readonly visible: boolean;
    readonly opacity: number;
  };
  readonly district: {
    readonly id: string | null;
    readonly visible: boolean;
    readonly opacity: number;
  };
  readonly particles: { readonly visible: boolean; readonly opacity: number };
  readonly outlines: { readonly visible: boolean; readonly opacity: number };
}
