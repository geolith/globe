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
 * The style with English place labels, or none that cannot be read.
 *
 * The planet tiles' place features carry the local name only today (a live tile
 * probe on 5 Dec 2026 found no `name:en`), so a map of India, China or Thailand
 * wrote Urdu, Chinese, Tibetan and Thai over the weather. The rule, for a city,
 * town or region: show the English name when the tile has one; else show the
 * name when it is written in Latin letters; else show nothing. When the tiles
 * carry `name:en` (the builder writes it since 27 Nov 2026), every label comes
 * back in English with no change here. Countries keep their tile name: there
 * are few, and an unlabelled country is worse than a local one.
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
      const own = layer.filter;
      const field = layer.layout?.['text-field'];
      return {
        ...layer,
        filter: (own === undefined
          ? readable
          : ['all', own, readable]) as FilterSpecification,
        layout: {
          ...layer.layout,
          'text-field': [
            'coalesce',
            ['get', 'name:en'],
            field ?? ['get', 'name'],
          ] as ExpressionSpecification,
        },
      };
    }),
  };
}
