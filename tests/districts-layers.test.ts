import { describe, expect, it } from 'vite-plus/test';
import type { Map as MapLibreMap } from 'maplibre-gl';
import {
  addDistrictLayers,
  bindDistrictClicks,
  markChosen,
} from '../src/utils/districts';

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

  it('adds the fill, the line and the chosen outline once per country', () => {
    const { map, layers } = recorder();
    addDistrictLayers(map, 'in', '/a/{z}/{x}/{y}.mvt');
    addDistrictLayers(map, 'in', '/a/{z}/{x}/{y}.mvt');
    expect(layers.map((entry) => entry.id)).toEqual([
      'globe-districts-in-fill',
      'globe-districts-in-line',
      'globe-districts-in-chosen',
    ]);
  });
});

describe('the district click', () => {
  it('reports the UUID in properties.id, not the integer feature id', () => {
    const picked: string[] = [];
    const box: { handler?: (event: unknown) => void } = {};
    const map = {
      on: (
        event: string,
        layer: string,
        callback: (event: unknown) => void,
      ) => {
        if (event === 'click' && layer === 'fill') box.handler = callback;
      },
      off: () => undefined,
      getSource: () => ({}),
      setFeatureState: () => undefined,
      getCanvas: () => ({ style: {} }),
    } as unknown as MapLibreMap;
    bindDistrictClicks(map, 'fill', (id) => picked.push(id));
    const id = '25f6e6df-a7b6-47df-a0f7-05f5c2251bbd';
    box.handler?.({ features: [{ id: 192, properties: { id } }] });
    box.handler?.({ features: [{ id: 193, properties: { id: 'Pune' } }] });
    expect(picked).toEqual([id]);
  });
});

describe('the chosen district', () => {
  it('is marked once: a new choice unmarks the one before', () => {
    const states: string[] = [];
    const map = {
      getSource: () => ({}),
      setFeatureState: (feature: { id: string }, state: { chosen: boolean }) =>
        states.push(`${feature.id}:${state.chosen}`),
    } as unknown as MapLibreMap;
    markChosen(map, 'globe-districts-in', 'a');
    markChosen(map, 'globe-districts-in', 'b');
    markChosen(map, 'globe-districts-in', null);
    expect(states).toEqual(['a:true', 'a:false', 'b:true', 'b:false']);
  });
});
