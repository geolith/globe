import { describe, expect, it } from 'vite-plus/test';
import { useGlobeState } from '../src/composables/use-globe-state';
import type { GlobeLayer } from '../src/types';

const LAYERS: readonly GlobeLayer[] = [
  {
    id: 'forecast-rain',
    label: 'Rain forecast',
    kind: 'field',
    models: ['ecmwf-ifs', 'gfs'],
    fields: ['rain'],
  },
  {
    id: 'wind',
    label: 'Wind',
    kind: 'field',
    models: ['ecmwf-ifs', 'gfs'],
    fields: ['wind-u', 'wind-v'],
  },
  {
    id: 'flood-risk',
    label: 'Flood risk',
    kind: 'district',
    models: [],
    fields: [],
  },
];

const open = (overrides: Partial<Parameters<typeof useGlobeState>[0]> = {}) =>
  useGlobeState({
    layers: LAYERS,
    days: 7,
    unlocked: false,
    unlockedCountries: ['in', 'us'],
    ...overrides,
  });

describe('useGlobeState', () => {
  it('opens on the first layer and day 0, paused', () => {
    const s = open();
    expect(s.selection.value).toEqual({
      layerId: 'forecast-rain',
      model: 'ecmwf-ifs',
      dayIndex: 0,
    });
    expect(s.playing.value).toBe(false);
  });

  it('counts a layer as explored the first time it is selected, once', () => {
    const s = open();
    s.select('wind');
    s.select('forecast-rain');
    s.select('wind');
    expect([...s.explored.value.layers]).toEqual(['forecast-rain', 'wind']);
  });

  it('ignores a layer id the catalogue does not carry', () => {
    const s = open();
    s.select('temperature-forecast');
    expect(s.selection.value.layerId).toBe('forecast-rain');
  });

  it('clamps the day to the frames the run published', () => {
    const s = open({ days: 3 });
    s.setDay(9);
    expect(s.selection.value.dayIndex).toBe(2);
    s.setDay(-1);
    expect(s.selection.value.dayIndex).toBe(0);
  });

  it('a run with no day has no day: the index never goes below zero', () => {
    const s = open({ days: 0 });
    // A day index is an index; -1 would read `days[-1]` as `undefined`.
    expect(s.lastDay.value).toBe(0);
    s.setDay(0);
    expect(s.selection.value.dayIndex).toBe(0);
    s.setDay(6);
    expect(s.selection.value.dayIndex).toBe(0);
    s.setDay(-3);
    expect(s.selection.value.dayIndex).toBe(0);
  });

  it('locks every country the caller did not unlock, and nothing else', () => {
    const s = open();
    expect(s.lockFor('in')).toBe(false);
    expect(s.lockFor('US')).toBe(false);
    expect(s.lockFor('de')).toBe(true);
  });

  it('keeps the model when the next layer publishes it, else takes its first', () => {
    const s = open();
    s.setModel('gfs');
    s.select('wind');
    expect(s.selection.value.model).toBe('gfs');
    s.select('flood-risk');
    expect(s.selection.value.model).toBe('gfs');
  });

  it('starts the exploration clock from the injected clock', () => {
    const s = useGlobeState({
      layers: LAYERS,
      days: 7,
      unlocked: false,
      unlockedCountries: [],
      now: () => 1_000,
    });
    expect(s.explored.value.startedAt).toBe(1_000);
  });
});
