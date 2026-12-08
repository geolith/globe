import type { StyleSpecification } from 'maplibre-gl';

/** OpenStreetMap's copyright page: the OSMF guidelines ask the credit to link it. */
export const OSM_COPYRIGHT = 'https://www.openstreetmap.org/copyright';

/** Where the map's "Credits" link points; the shell turns its click into an event. */
export const CREDITS_HREF = '#credits';

/**
 * The credit on the map: one short line. OpenStreetMap is named on the map
 * and linked; every other source is one tap away behind "Credits", which the
 * host opens in its own source list (the shell emits `credits`). The owner,
 * 7 Dec 2026: a three-line credit box took the map's room on a phone.
 */
export const SHORT_CREDIT = `<a href="${OSM_COPYRIGHT}" target="_blank" rel="noopener">© OpenStreetMap</a> · <a href="${CREDITS_HREF}">Credits</a>`;

/**
 * The style without its sources' own credit lines: MapLibre's credit control
 * adds every source's `attribution` to the line, which would make it long
 * again. The host lists those sources behind "Credits" instead.
 */
export function withoutSourceCredits(
  style: StyleSpecification,
): StyleSpecification {
  return {
    ...style,
    sources: Object.fromEntries(
      Object.entries(style.sources).map(([id, source]) => {
        if (!('attribution' in source)) return [id, source];
        const { attribution: _drop, ...rest } = source as typeof source & {
          attribution?: string;
        };
        return [id, rest];
      }),
    ) as StyleSpecification['sources'],
  };
}
