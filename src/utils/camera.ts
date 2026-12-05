/**
 * The globe opens at a fixed zoom and pitch, over one place: the visitor's
 * country when the caller resolved it, the world otherwise.
 */
export const OPEN_ZOOM = 1.8;

/**
 * A country in view: the globe opens close enough that the country fills the
 * pane and its neighbours are still on screen, and it does not turn away.
 */
export const COUNTRY_ZOOM = 3.3;

/** The globe is never tilted on open: a tilted planet hides half the field. */
export const OPEN_PITCH = 0;

/**
 * Slow rotation so a still visitor sees a planet, not a poster. One full turn
 * takes five minutes; faster reads as a loading spinner.
 */
export const ROTATE_DEGREES_PER_SECOND = 1.2;

/** The world view: equirectangular centre of the planet, 20° north. */
export const WORLD_CENTRE: readonly [number, number] = [0, 20];

/** Where the globe opens. */
export interface OpeningCamera {
  readonly center: [number, number];
  readonly zoom: number;
  readonly pitch: number;
}

/**
 * The opening camera: the visitor's country's centroid when it is known, the
 * world otherwise.
 *
 * @param centroid - `[lon, lat]` of the visitor's country, or null when unknown.
 */
export function openingCamera(
  centroid: readonly [number, number] | null,
): OpeningCamera {
  const centre: [number, number] = centroid
    ? [centroid[0], centroid[1]]
    : [WORLD_CENTRE[0], WORLD_CENTRE[1]];
  return {
    center: centre,
    zoom: centroid ? COUNTRY_ZOOM : OPEN_ZOOM,
    pitch: OPEN_PITCH,
  };
}

/**
 * Whether the globe should rotate right now. Reduced motion is honoured, and the
 * first interaction hands control to the visitor for good.
 */
export function shouldRotate(
  reducedMotion: boolean,
  interacted: boolean,
): boolean {
  return !reducedMotion && !interacted;
}
