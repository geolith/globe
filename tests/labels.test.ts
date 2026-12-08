import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  createExpression,
  validateStyleMin,
} from '@maplibre/maplibre-gl-style-spec';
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
});

/**
 * The first version of this rule passed the tests above and blanked both live
 * globes: the Protomaps style filters its places in the legacy form and writes
 * its labels as `format` expressions, which a synthetic style does not have. The
 * style below is the real one (`groundStyle` of the console, its places layers,
 * dumped 5 Dec 2026), and it must still be a valid MapLibre style.
 */
describe('the real Protomaps place layers', () => {
  const real = JSON.parse(
    readFileSync(
      join(import.meta.dirname, 'fixtures', 'protomaps-places-style.json'),
      'utf8',
    ),
  ) as StyleSpecification;
  const styled = englishLabels(real);

  it('stay a valid style (no layer the map would refuse)', () => {
    expect(validateStyleMin(styled).map((e) => e.message)).toEqual([]);
  });

  it('hide Urdu, Chinese and Thai cities and keep Latin ones, whatever the filter form', () => {
    for (const id of ['places_locality', 'places_region']) {
      const kind = id === 'places_locality' ? 'locality' : 'region';
      expect(shows(styled, id, { kind, name: 'جھنگ' }), `${id} Urdu`).toBe(
        false,
      );
      expect(shows(styled, id, { kind, name: '内江市' }), `${id} Chinese`).toBe(
        false,
      );
      expect(shows(styled, id, { kind, name: 'Delhi' }), `${id} Latin`).toBe(
        true,
      );
    }
    expect(
      shows(styled, 'places_subplace', {
        kind: 'neighbourhood',
        name: 'บางรัก',
      }),
    ).toBe(false);
    expect(
      shows(styled, 'places_subplace', { kind: 'macrohood', name: 'Soho' }),
    ).toBe(true);
    // The layer's own filter still decides the kind.
    expect(
      shows(styled, 'places_locality', { kind: 'region', name: 'Delhi' }),
    ).toBe(false);
  });

  it('leave the label text and the country layer as the style wrote them', () => {
    for (const layer of real.layers) {
      const after = styled.layers.find((l) => l.id === layer.id);
      if (layer.id === 'places_country') expect(after).toEqual(layer);
      else {
        expect(after && 'layout' in after ? after.layout : null).toEqual(
          'layout' in layer ? layer.layout : null,
        );
      }
    }
  });
});

describe('the five oceans', () => {
  it('read in English: the tile names map first, the label keeps its own text', () => {
    const own = ['coalesce', ['get', 'name:en'], ['get', 'name']];
    const out = englishLabels({
      version: 8,
      sources: {},
      layers: [
        {
          id: 'water_label_ocean',
          type: 'symbol',
          source: 's',
          'source-layer': 'water',
          layout: { 'text-field': own as never },
        },
      ],
    } as never);
    const field = (out.layers[0] as { layout: Record<string, unknown> }).layout[
      'text-field'
    ] as unknown[];
    expect(field[0]).toBe('match');
    expect(field).toContain('Indický oceán');
    expect(field[field.indexOf('Indický oceán') + 1]).toBe('Indian Ocean');
    expect(field[field.indexOf('Tichý oceán') + 1]).toBe('Pacific Ocean');
    expect(field[field.indexOf('Severní ledový oceán') + 1]).toBe(
      'Arctic Ocean',
    );
    expect(field.at(-1)).toEqual(own);
  });
});
