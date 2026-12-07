import { describe, expect, it } from 'vite-plus/test';
import type { Map as MapLibreMap } from 'maplibre-gl';
import {
  applyOpacity,
  applyVisibility,
  canSetOpacity,
} from '../src/workbench/opacity-bridge';

/**
 * A stand-in for the map's layer table only (the bridge's input), recording
 * the calls MapLibre would receive. The custom layers are a shader field with
 * `setOpacity` (as WeatherFieldLayer) and particles without it.
 */
function fakeMap() {
  const calls: string[] = [];
  const field = {
    opacity: 1,
    setOpacity(value: number) {
      this.opacity = value;
    },
  };
  // The paint a layer was drawn with; the bridge scales it, never replaces it.
  const paint: Record<string, unknown> = {
    'lines line-opacity': ['interpolate', ['linear'], ['zoom'], 3, 0.1, 7, 0.5],
    'areas fill-opacity': [
      'case',
      ['boolean', ['feature-state', 'hover'], false],
      0.8,
      0.4,
    ],
  };
  const layers: Record<string, { type: string; implementation?: object }> = {
    field: { type: 'custom', implementation: field },
    particles: { type: 'custom', implementation: {} },
    areas: { type: 'fill' },
    lines: { type: 'line' },
    labels: { type: 'symbol' },
  };
  const map = {
    getLayer: (id: string) => layers[id],
    getPaintProperty: (id: string, property: string) =>
      paint[`${id} ${property}`],
    setPaintProperty: (id: string, property: string, value: unknown) => {
      calls.push(`${id} ${property} ${JSON.stringify(value)}`);
    },
    setLayoutProperty: (id: string, property: string, value: string) => {
      calls.push(`${id} ${property} ${value}`);
    },
    triggerRepaint: () => calls.push('repaint'),
  } as unknown as MapLibreMap;
  return { map, calls, field };
}

describe('opacity bridge', () => {
  it('fades a custom field through its own setOpacity', () => {
    const { map, calls, field } = fakeMap();
    expect(applyOpacity(map, ['field'], 0.45)).toEqual(['field']);
    expect(field.opacity).toBe(0.45);
    expect(calls).toEqual(['repaint']);
  });

  it("scales a paint layer's own opacity, zoom and state rules kept", () => {
    const { map, calls } = fakeMap();
    expect(applyOpacity(map, ['areas', 'lines', 'labels'], 0.5)).toEqual([
      'areas',
      'lines',
      'labels',
    ]);
    expect(calls).toEqual([
      'areas fill-opacity ["case",["boolean",["feature-state","hover"],false],0.4,0.2]',
      'lines line-opacity ["interpolate",["linear"],["zoom"],3,0.05,7,0.25]',
      'labels icon-opacity 0.5',
      'labels text-opacity 0.5',
    ]);
  });

  it('scales from the first paint every time, not from the last scaled one', () => {
    const { map, calls } = fakeMap();
    applyOpacity(map, ['lines'], 0.5);
    applyOpacity(map, ['lines'], 1);
    expect(calls.at(-1)).toBe(
      'lines line-opacity ["interpolate",["linear"],["zoom"],3,0.1,7,0.5]',
    );
  });

  it('offers no slider for a layer that cannot fade or is absent', () => {
    const { map } = fakeMap();
    expect(canSetOpacity(map, 'field')).toBe(true);
    expect(canSetOpacity(map, 'areas')).toBe(true);
    expect(canSetOpacity(map, 'particles')).toBe(false);
    expect(canSetOpacity(map, 'ghost')).toBe(false);
    expect(applyOpacity(map, ['particles', 'ghost'], 0.5)).toEqual([]);
  });

  it('clamps to 0–1', () => {
    const { map, field } = fakeMap();
    applyOpacity(map, ['field'], 3);
    expect(field.opacity).toBe(1);
    applyOpacity(map, ['field'], -1);
    expect(field.opacity).toBe(0);
  });

  it('shows and hides through layout visibility, any type', () => {
    const { map, calls } = fakeMap();
    applyVisibility(map, ['particles', 'areas', 'ghost'], false);
    expect(calls).toEqual([
      'particles visibility none',
      'areas visibility none',
    ]);
  });
});
