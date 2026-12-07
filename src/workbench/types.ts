/**
 * The workbench's own words: a layer list with slots, a view in the address,
 * a time control. Nothing here names a product, a host or a plan, so the
 * parts can move to a map library as they are.
 */

/**
 * Where a layer draws. `field` and `area` hold a colour each and take one
 * layer at a time; `outline` and `flow` stack freely over them.
 */
export type WorkbenchSlot = 'field' | 'area' | 'outline' | 'flow';

/** One layer the workbench can list. */
export interface WorkbenchLayer {
  readonly id: string;
  readonly title: string;
  /** The group the list shows it under. */
  readonly group: string;
  readonly slot: WorkbenchSlot;
  /** Opacity 0–1 when it is switched on without one. */
  readonly opacity?: number;
  /** False when the drawn layer cannot fade: the row shows no slider. */
  readonly fadeable?: boolean;
  /** Choices inside the layer (a model, a measure), each set of one kind. */
  readonly choices?: readonly WorkbenchChoice[];
}

/** One set of choices inside a layer: `Model: ECMWF | NOAA`. */
export interface WorkbenchChoice {
  readonly label: string;
  readonly options: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}

/** One card of the "Add data" gallery. */
export interface GalleryItem {
  readonly id: string;
  readonly title: string;
  /** One plain line of what it is for. */
  readonly line: string;
  /** Where it has data, in words. */
  readonly coverage: string;
  /** A short tag (the plan that reads its files), or none. */
  readonly badge?: string;
  /** A real rendered thumbnail; without one the card has no image. */
  readonly image?: string;
  /** Already on the map: the card offers "On the map" instead of adding. */
  readonly added: boolean;
}

/** One row of a point readout: a visible layer's value there. */
export interface PointRow {
  readonly id: string;
  readonly title: string;
  /** The value in words, its unit included; null is "No reading". */
  readonly value: string | null;
  /** A colour swatch from the layer's ramp, or none. */
  readonly swatch?: string;
}

/** An action of a row's ⋯ menu. */
export type WorkbenchRowAction = 'zoom' | 'only' | 'download' | 'remove';

/** What a stacking step changed. */
export interface StackResult {
  /** The visible ids after the step, in draw order (bottom first). */
  readonly visible: readonly string[];
  /** The layer that was switched off to make room, or null. */
  readonly replaced: string | null;
}

/** Which panel is open. `null` is the map alone. */
export type WorkbenchPanel =
  | 'layers'
  | 'time'
  | 'legend'
  | 'add'
  | 'detail'
  | 'basemap';

/** The whole view, as the address carries it. */
export interface WorkbenchView {
  /** Visible layer ids, in draw order. */
  readonly layers: readonly string[];
  /** Opacity per layer, 0–100, only where it differs from the layer's own. */
  readonly opacity: Readonly<Record<string, number>>;
  /** A choice inside a layer (a model, a measure), per layer id. */
  readonly options: Readonly<Record<string, string>>;
  readonly place: string | null;
  readonly day: string | null;
  readonly panel: WorkbenchPanel | null;
  /** The area a detail panel shows. */
  readonly area: string | null;
}

/** A query object as a router hands it over. */
export type QueryInput = Readonly<
  Record<string, string | null | readonly (string | null)[] | undefined>
>;

/** One day of a place's series, labelled by the host. */
export interface DayValue {
  /** The calendar day, `YYYY-MM-DD`. */
  readonly date: string;
  readonly value: number | null;
  /** The value as shown under the bar (`12.4`), the unit beside the strip. */
  readonly short: string;
  /** A short weekday (`Mon`). */
  readonly weekday: string;
  /** The day in words for screen readers (`Monday 7 December`). */
  readonly label: string;
}
