/** A part of the phone sheet, in the order it is drawn. */
export type SheetPart = 'detail' | 'controls' | 'time' | 'legend';

/**
 * What the phone sheet shows, top first. The topic tabs, the day control and
 * the legend are there in every state, for every topic: an open area adds its
 * detail on top, it never replaces them (10 Dec 2026, owner on his iPhone: with
 * a district open, Wind left the sheet with a lone "Close" and no way back to
 * another topic).
 */
export function sheetParts(areaOpen: boolean): readonly SheetPart[] {
  return areaOpen
    ? ['detail', 'controls', 'time', 'legend']
    : ['controls', 'time', 'legend'];
}
