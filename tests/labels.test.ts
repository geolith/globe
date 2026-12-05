import { createExpression } from '@maplibre/maplibre-gl-style-spec';
import { describe, expect, it } from 'vite-plus/test';
import type { StyleSpecification } from 'maplibre-gl';
import { englishLabels } from '../src/utils/labels';

/**
 * The planet tiles' place labels carry the local name only (live tile probe,
 * 5 Dec 2026: no `name:en` on any `places` feature), so a map of India, China or
 * Thailand wrote Urdu, Chinese, Tibetan and Thai over the weather. House rule:
 * English, or nothing unreadable. The names below are real values from those
 * tiles, and the expectations are the script they are written in, not a call
 * into the code.
 */
const STYLE: StyleSpecification = {
  version: 8,
  sources: { planet: { type: 'vector', tiles: ['https://t/{z}/{x}/{y}'] } },
  layers: [
    { id: 'earth', type: 'fill', source: 'planet', 'source-layer': 'earth' },
    {
      id: 'places_locality',
      type: 'symbol',
      source: 'planet',
      'source-layer': 'places',
      filter: ['==', ['get', 'kind'], 'locality'],
      layout: { 'text-field': ['get', 'name'] },
    },
    {
      id: 'places_region',
      type: 'symbol',
      source: 'planet',
      'source-layer': 'places',
      layout: { 'text-field': ['get', 'name'] },
    },
    {
      id: 'places_country',
      type: 'symbol',
      source: 'planet',
      'source-layer': 'places',
      filter: ['==', ['get', 'kind'], 'country'],
      layout: { 'text-field': ['get', 'name'] },
    },
    {
      id: 'roads_label',
      type: 'symbol',
      source: 'planet',
      'source-layer': 'roads',
    },
  ],
};

/** Evaluates a layer's filter for one feature's properties. */
function shows(
  style: StyleSpecification,
  id: string,
  props: Record<string, string>,
): boolean {
  const layer = style.layers.find((entry) => entry.id === id);
  const filter = layer && 'filter' in layer ? layer.filter : undefined;
  if (filter === undefined) return true;
  const parsed = createExpression(
    ['all', filter] as never,
    { type: 'boolean' } as never,
  );
  if (parsed.result !== 'success') throw new Error('filter did not compile');
  return Boolean(
    parsed.value.evaluate({ zoom: 4 }, {
      type: 'Point',
      properties: props,
    } as never),
  );
}

describe('place labels read English or stay off the map', () => {
  const style = englishLabels(STYLE);

  it('hides a locality written in Urdu, Chinese, Tibetan, Thai, Hindi, Cyrillic or Arabic', () => {
    for (const name of [
      'جھنگ',
      '内江市',
      'ཐིམ་ཕུག',
      'กรุงเทพมหานคร',
      'वाराणसी',
      'Душанбе',
      'هرات',
    ]) {
      expect(
        shows(style, 'places_locality', { kind: 'locality', name }),
        name,
      ).toBe(false);
    }
  });

  it('keeps a locality written in Latin letters, with accents and Vietnamese', () => {
    for (const name of [
      'Delhi',
      'Köln',
      'São Paulo',
      'Đà Nẵng',
      'İstanbul',
      'Łódź',
    ]) {
      expect(
        shows(style, 'places_locality', { kind: 'locality', name }),
        name,
      ).toBe(true);
    }
  });

  it('keeps any place a tile gives an English name for', () => {
    expect(
      shows(style, 'places_locality', {
        kind: 'locality',
        name: '内江市',
        'name:en': 'Neijiang',
      }),
    ).toBe(true);
  });

  it('applies to regions too, and keeps the layer’s own filter', () => {
    expect(shows(style, 'places_region', { name: '贵州省' })).toBe(false);
    expect(shows(style, 'places_region', { name: 'Punjab' })).toBe(true);
    expect(
      shows(style, 'places_locality', { kind: 'region', name: 'Delhi' }),
    ).toBe(false);
  });

  it('leaves countries and every other layer untouched', () => {
    expect(style.layers.find((l) => l.id === 'places_country')).toEqual(
      STYLE.layers.find((l) => l.id === 'places_country'),
    );
    expect(style.layers.find((l) => l.id === 'roads_label')).toEqual(
      STYLE.layers.find((l) => l.id === 'roads_label'),
    );
  });

  it('writes the English name first when a tile has one', () => {
    const layer = style.layers.find((l) => l.id === 'places_locality');
    expect(
      JSON.stringify(layer && 'layout' in layer ? layer.layout : null),
    ).toContain('name:en');
  });
});
