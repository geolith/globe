import { describe, expect, it } from 'vite-plus/test';
import { SHORT_CREDIT, withoutSourceCredits } from '../src/utils/credit';

describe('the credit on the map', () => {
  it('is OpenStreetMap, linked to its copyright page, and Credits: nothing else', () => {
    expect(SHORT_CREDIT.replace(/<[^>]+>/g, '')).toBe(
      '© OpenStreetMap · Credits',
    );
    expect(SHORT_CREDIT).toContain(
      'href="https://www.openstreetmap.org/copyright"',
    );
    expect(SHORT_CREDIT).toContain('href="#credits"');
  });

  it('the style keeps its sources but not their credit lines', () => {
    const style = withoutSourceCredits({
      version: 8,
      sources: {
        planet: {
          type: 'vector',
          tiles: ['t'],
          attribution: '© OpenStreetMap contributors',
        },
        plain: {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: [] },
        },
      },
      layers: [],
    } as never);
    expect(Object.keys(style.sources)).toEqual(['planet', 'plain']);
    expect('attribution' in style.sources['planet']!).toBe(false);
  });
});
