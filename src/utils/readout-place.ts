/** The gap between the pointer and the chip beside it, in CSS px. */
export const CHIP_OFFSET = 14;
/**
 * The widest the chip gets (`High / Low 31° / 19° from NW` at 13 px mono) and
 * its height, with a little air. They decide only which side of the pointer the
 * chip opens on; the chip itself is measured by the browser.
 */
export const CHIP_ROOM = { width: 224, height: 48 } as const;

export interface ChipPlace {
  /** `left` / `top` of the chip's anchor, CSS px in the map's box. */
  readonly left: number;
  readonly top: number;
  /** The chip opens to the left of / above the pointer (it would not fit). */
  readonly flipX: boolean;
  readonly flipY: boolean;
}

/**
 * Where the value chip goes: below and right of the pointer, and on the other
 * side of it when the map's edge is closer than the chip is wide or tall, so
 * the chip is never cut by the edge of the map or pushed under its controls.
 */
export function readoutPlace(
  pointer: { readonly x: number; readonly y: number },
  box: { readonly width: number; readonly height: number },
): ChipPlace {
  return {
    left: pointer.x,
    top: pointer.y,
    flipX: box.width - pointer.x < CHIP_OFFSET + CHIP_ROOM.width,
    flipY: box.height - pointer.y < CHIP_OFFSET + CHIP_ROOM.height,
  };
}

/**
 * Whether a pointer is on the Earth. On a globe, MapLibre answers a point in
 * the space around the sphere with the nearest point of the rim, so the value
 * there is the rim's, not the pointer's; projecting that place back lands on
 * the rim, away from the pointer. On the sphere the round trip returns to the
 * pointer (within a pixel).
 */
export function isOnEarth(
  pointer: { readonly x: number; readonly y: number },
  roundTrip: { readonly x: number; readonly y: number },
): boolean {
  return Math.hypot(roundTrip.x - pointer.x, roundTrip.y - pointer.y) <= 2;
}
