import { describe, expect, it } from 'vite-plus/test';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { addDistrictLayers } from '../src/utils/districts';

/** A map that only records what a layer wants, since WebGL cannot run here. */
const recorder = () => {
  const sources: Array<{ id: string; spec: Record<string, unknown> }> = [];
  const layers: Array<{ id: string; spec: Record<string, unknown> }> = [];
  const map = {
    getSource: (id: string) => sources.find((entry) => entry.id === id),
    addSource: (id: string, spec: Record<string, unknown>) =>
      sources.push({ id, spec }),
    getLayer: (id: string) => layers.find((entry) => entry.id === id),
    addLayer: (spec: { id: string }) =>
      layers.push({
        id: spec.id,
        spec: spec as unknown as Record<string, unknown>,
      }),
  } as unknown as MapLibreMap;
  return { map, sources, layers };
};

describe('addDistrictLayers', () => {
  it('asks for tiles from zoom 0, the world view, not from a lower floor', () => {
    const { map, sources } = recorder();
    addDistrictLayers(map, 'in', '/data/tiles/boundaries/in/r/{z}/{x}/{y}.mvt');
    expect(sources[0]?.spec['minzoom']).toBe(0);
    expect(sources[0]?.spec['maxzoom']).toBe(9);
  });

  it('adds the fill and the line once per country', () => {
    const { map, layers } = recorder();
    addDistrictLayers(map, 'in', '/a/{z}/{x}/{y}.mvt');
    addDistrictLayers(map, 'in', '/a/{z}/{x}/{y}.mvt');
    expect(layers.map((entry) => entry.id)).toEqual([
      'globe-districts-in-fill',
      'globe-districts-in-line',
    ]);
  });
});
