import { describe, expect, it } from 'vite-plus/test';
import { reactive } from 'vue';
import type { StyleSpecification } from 'maplibre-gl';
import { sameStyle } from '../src/utils/same-style';

/**
 * The same style is the same object or a shallow copy of it (what Vue makes
 * of a reactive object bound to a `style` prop on every render); a style
 * built again (a theme change) is a different style, even with equal content.
 */
const build = (): StyleSpecification => ({
  version: 8,
  glyphs: 'https://example.test/{fontstack}/{range}.pbf',
  sources: { base: { type: 'vector', url: 'https://example.test/t.json' } },
  layers: [{ id: 'bg', type: 'background' }],
});

describe('sameStyle', () => {
  it('the same object, and a shallow copy of a reactive one, are the same', () => {
    const style = build();
    expect(sameStyle(style, style)).toBe(true);
    const held = reactive(build() as object) as StyleSpecification;
    const copy = { ...held };
    expect(copy).not.toBe(held);
    expect(sameStyle(copy, held)).toBe(true);
  });

  it('a style built again is a new style, even with the same content', () => {
    expect(sameStyle(build(), build())).toBe(false);
  });

  it('a changed part or an added key is a new style', () => {
    const style = build();
    expect(sameStyle(style, { ...style, layers: [...style.layers] })).toBe(
      false,
    );
    expect(sameStyle(style, { ...style, sprite: 'x' })).toBe(false);
    expect(sameStyle(style, null)).toBe(false);
  });

  it('costs microseconds on a large style', () => {
    const big: StyleSpecification = {
      ...build(),
      layers: Array.from({ length: 400 }, (_, i) => ({
        id: `l${i}`,
        type: 'background' as const,
      })),
    };
    const copy = { ...big };
    const n = 10_000;
    const start = performance.now();
    for (let i = 0; i < n; i += 1) sameStyle(copy, big);
    const each = ((performance.now() - start) / n) * 1000;
    expect(each, `${each.toFixed(2)} µs per call`).toBeLessThan(20);
  });
});
