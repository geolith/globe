import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl';

/**
 * The first code unit of a name that is not written in Latin letters. Latin,
 * with its accents and extensions (including `Đ`, `İ`, `Ł`), ends below U+0370;
 * Greek, Cyrillic, Armenian, Hebrew, Arabic, Indic scripts, Thai, Tibetan, CJK
 * and the rest all start at or above it. A style expression cannot test a
 * script, but it can compare two strings, and that is enough to tell them
 * apart. (A Vietnamese name that opens with a precomposed letter from U+1E00 is
 * hidden too; none of the tiles' place names does.)
 *
 * Fixed: moving it would show or hide whole scripts.
 */
const FIRST_NON_LATIN = 'Ͱ';

/** A place layer the rule applies to: cities, towns and regions, not countries. */
function isLocalLabel(layer: LayerSpecification): boolean {
  return (
    layer.type === 'symbol' &&
    layer['source-layer'] === 'places' &&
    layer.id !== 'places_country'
  );
}

/**
 * A layer filter as an expression. The Protomaps style writes its place filters
 * in the legacy form (`["==", "kind", "region"]`, `["in", "kind", "a", "b"]`),
 * which cannot sit inside an expression's `all`; it is rewritten, and a shape
 * this function does not know returns `null` so the layer is left alone.
 */
function asExpression(
  filter: FilterSpecification | undefined,
): ExpressionSpecification | null | undefined {
  if (filter === undefined) return undefined;
  const [op, key, ...rest] = filter as unknown as [
    string,
    unknown,
    ...unknown[],
  ];
  if (typeof key !== 'string')
    return filter as unknown as ExpressionSpecification;
  if (op === '==' && rest.length === 1) {
    return ['==', ['get', key], rest[0]] as unknown as ExpressionSpecification;
  }
  if (op === 'in') {
    return [
      'in',
      ['get', key],
      ['literal', rest],
    ] as unknown as ExpressionSpecification;
  }
  return null;
}

/**
 * The style with English place labels, or none that cannot be read.
 *
 * The planet tiles' place features carry the local name only today (a live tile
 * probe on 5 Dec 2026 found no `name:en`), so a map of India, China or Thailand
 * wrote Urdu, Chinese, Tibetan and Thai over the weather. The rule, for a city,
 * town or region: show the name when the tile has an English one or when it is
 * written in Latin letters; else show nothing. When the tiles carry `name:en`
 * (the builder writes it since 27 Nov 2026) every label comes back in English
 * with no change here. The label's own text expression is not touched (the
 * Protomaps style already prefers `name:en`). Countries keep their tile name:
 * there are few, and an unlabelled country is worse than a local one.
 */
export function englishLabels(style: StyleSpecification): StyleSpecification {
  const readable: ExpressionSpecification = [
    'any',
    ['has', 'name:en'],
    ['<', ['to-string', ['get', 'name']], FIRST_NON_LATIN],
  ];
  return {
    ...style,
    layers: style.layers.map((layer): LayerSpecification => {
      if (!isLocalLabel(layer) || layer.type !== 'symbol') return layer;
      const own = asExpression(layer.filter);
      if (own === null) return layer;
      return {
        ...layer,
        filter: (own === undefined
          ? readable
          : ['all', own, readable]) as FilterSpecification,
      };
    }),
  };
}
