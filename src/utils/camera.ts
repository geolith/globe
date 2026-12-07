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

/**
 * The immersive opening: the whole planet in the pane, turned to the visitor's
 * country, and it keeps turning until a first touch. A phone's narrow pane
 * needs a smaller zoom to hold the same disc.
 */
export function immersiveCamera(
  centroid: readonly [number, number] | null,
  width: number,
): OpeningCamera {
  const centre: [number, number] = centroid
    ? [centroid[0], Math.max(-35, Math.min(45, centroid[1]))]
    : [WORLD_CENTRE[0], WORLD_CENTRE[1]];
  // At zoom z a globe's disc is about 512 * 2^z / PI pixels across: fill 94 % of
  // the pane's width, so the sky is a thin ring and the planet is the page.
  const zoom = Math.max(0.6, Math.log2((width * 0.94 * Math.PI) / 512));
  return { center: centre, zoom: Math.min(zoom, 2.2), pitch: OPEN_PITCH };
}

/**
 * Where a country is looked at (on arrival and once another is chosen): still a
 * globe, with its curve and the sky in view, the country in the middle, and the
 * reader free to zoom in. At zoom z a globe's disc is about 512 * 2^z / PI px
 * across, so 1.2 gives a phone a 375 px disc (the whole planet, sky all round) and 2.6
 * gives a wide pane a 989 px one (sky at both sides). Wider panes look a little
 * closer, because a desktop shows the same disc with more room around it.
 */
export function immersiveCountryZoom(width: number): number {
  return width < 700 ? 1.2 : 2.6;
}

/**
 * Where an immersive globe opens: on the visitor's country, still a globe (the
 * country zoom keeps the curve and the sky in view), kept off the poles so the
 * disc reads as a planet. The world when the country is unknown.
 */
export function immersiveOpening(
  centroid: readonly [number, number] | null,
  width: number,
): OpeningCamera {
  if (centroid === null)
    return {
      center: [WORLD_CENTRE[0], WORLD_CENTRE[1]],
      zoom: immersiveCountryZoom(width),
      pitch: OPEN_PITCH,
    };
  return {
    center: [centroid[0], Math.max(-35, Math.min(45, centroid[1]))],
    zoom: immersiveCountryZoom(width),
    pitch: OPEN_PITCH,
  };
}

/** Closer than this, districts are big enough to tap one. */
export const DISTRICT_TAP_ZOOM = 3;

/**
 * Where a tap takes the camera. From far out a district is a few pixels, so a
 * tap that finds none flies in to the place at country zoom (the next tap opens
 * a district); a tap on a district, or close in, leaves the camera alone.
 */
export function tapZoom(zoom: number, hitDistrict: boolean): number | null {
  if (hitDistrict || zoom >= DISTRICT_TAP_ZOOM) return null;
  return 3.4;
}

/**
 * Whether a globe turns once it opens. Over a known country it holds still:
 * the country stays in the middle, and a tap there lands on it. With no
 * country it turns slowly, so a still visitor sees a planet; never under
 * reduced motion.
 */
export function turnsOnOpen(input: {
  readonly reducedMotion: boolean;
  readonly country: boolean;
}): boolean {
  return !input.reducedMotion && !input.country;
}
