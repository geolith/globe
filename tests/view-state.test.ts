import { describe, expect, it } from 'vite-plus/test';
import { historyStep, readView, writeView } from '../src/utils/view-state';

const MODELS = ['ecmwf', 'noaa'] as const;

describe('the view in the address', () => {
  it('reads every key it knows and leaves the rest alone', () => {
    expect(
      readView(
        {
          country: 'us',
          layer: 'forecast-tmax',
          model: 'noaa',
          day: '3',
          panel: 'detail',
          area: 'abc-1',
          utm_source: 'x',
        },
        MODELS,
      ),
    ).toEqual({
      country: 'us',
      layer: 'forecast-tmax',
      model: 'noaa',
      day: 3,
      area: 'abc-1',
    });
  });

  it('refuses a value it cannot trust instead of guessing', () => {
    expect(
      readView(
        { country: 'USA', model: 'gfs', day: '12', area: 'a/b', panel: 'x' },
        MODELS,
      ),
    ).toEqual({
      country: null,
      layer: null,
      model: null,
      day: null,
      area: null,
    });
    // An area without the detail panel is not an open district.
    expect(readView({ area: 'abc' }, MODELS).area).toBeNull();
    // An array (a repeated key) is not a value.
    expect(readView({ day: ['1', '2'] }, MODELS).day).toBeNull();
  });

  it('writes the view back over the address, dropping what is closed', () => {
    expect(
      writeView(
        { utm_source: 'x', area: 'old', panel: 'detail' },
        { layer: 'wind', day: 2, area: null },
      ),
    ).toEqual({ utm_source: 'x', layer: 'wind', day: '2' });
    expect(writeView({}, { area: 'a-1' })).toEqual({
      panel: 'detail',
      area: 'a-1',
    });
  });
});

describe('Back undoes what a person would call a step', () => {
  it('pushes a new place and an opened district', () => {
    expect(historyStep({ country: 'in' }, { country: 'us' })).toBe('push');
    expect(historyStep({ area: null }, { area: 'a-1' })).toBe('push');
    expect(historyStep({ area: 'a-1' }, { area: 'a-2' })).toBe('push');
  });

  it('replaces a refinement: layer, model, day, or a closed district', () => {
    expect(historyStep({ layer: 'a' }, { layer: 'b' })).toBe('replace');
    expect(historyStep({ day: 1 }, { day: 2 })).toBe('replace');
    expect(historyStep({ model: 'noaa' }, { model: 'ecmwf' })).toBe('replace');
    expect(historyStep({ area: 'a-1' }, { area: null })).toBe('replace');
  });

  it('writes nothing when nothing changed', () => {
    expect(historyStep({ day: 1, layer: 'a' }, { day: 1, layer: 'a' })).toBe(
      'none',
    );
  });
});
