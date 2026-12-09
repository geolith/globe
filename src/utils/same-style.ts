import type { StyleSpecification } from 'maplibre-gl';
import { toRaw } from 'vue';

/**
 * Whether two styles are the same style: the same object, or the same
 * top-level parts (its `sources`, `layers`, `glyphs`, …), each compared by
 * identity, never by content. A host can hand the same style over as a new
 * shallow copy on every render (Vue copies a reactive object bound to a
 * `style` prop each time); a copy keeps every part, so it is the same style
 * here, while a theme change builds new parts and is not. A few identity
 * checks, whatever the size of the style.
 */
export function sameStyle(
  a: StyleSpecification | null | undefined,
  b: StyleSpecification | null | undefined,
): boolean {
  const x = a ? toRaw(a) : a;
  const y = b ? toRaw(b) : b;
  if (x === y) return true;
  if (!x || !y) return false;
  const keys = Object.keys(x) as (keyof StyleSpecification)[];
  if (keys.length !== Object.keys(y).length) return false;
  return keys.every(
    (key) => key in y && toRaw(x[key] as object) === toRaw(y[key] as object),
  );
}
