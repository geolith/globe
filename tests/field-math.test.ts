import { describe, expect, it } from 'vite-plus/test';
import { decodeGrid } from '@geoql/maplibre-gl-weather';
import type { GridMeta } from '@geoql/maplibre-gl-weather';
import { compass, speedGrid, windFrom } from '../src/utils/wind-speed';
import { dayLabel, dayLong } from '../src/utils/dates';
import { topicsOf } from '../src/utils/topics';
import type { GlobeLayer } from '../src/types';

const meta = (
  field: GridMeta['field'],
  scale: number,
  offset: number,
): GridMeta => ({
  field,
  run: '2026-12-04T12Z',
  day: '2026-12-04',
  width: 2,
  height: 1,
  lonMin: 0,
  latMax: 10,
  step: 10,
  scale,
  offset,
  unit: 'm/s',
});

describe('speedGrid', () => {
  // u = −3, v = 4 → 5 m/s from the east-north-east is a 3-4-5 triangle; the
  // second cell is calm. Bytes are written by hand from value = offset + byte ×
  // scale (offset −10, scale 1): u −3 → 7, v 4 → 14, calm → 10, 10.
  const u = decodeGrid(new Uint8Array([7, 10]), meta('wind-u', 1, -10));
  const v = decodeGrid(new Uint8Array([14, 10]), meta('wind-v', 1, -10));
  const speed = speedGrid(u, v);

  it('is the length of the vector, readable back in m/s', () => {
    expect(speed.valueAt(1, 5)).toBeCloseTo(5, 1);
    expect(speed.valueAt(11, 5)).toBeCloseTo(0, 1);
  });

  it('keeps the wind unit and the u grid placement', () => {
    expect(speed.meta.unit).toBe('m/s');
    expect(speed.meta.lonMin).toBe(0);
    expect(speed.meta.step).toBe(10);
  });

  it('passes no-data through, never a zero speed', () => {
    const missing = speedGrid(
      decodeGrid(new Uint8Array([255, 10]), meta('wind-u', 1, -10)),
      v,
    );
    expect(missing.valueAt(1, 5)).toBeNull();
  });
});

describe('windFrom', () => {
  it('names the direction the wind blows from', () => {
    // A westerly blows towards the east: u > 0, v = 0 → from 270°.
    expect(windFrom(5, 0)).toBeCloseTo(270, 5);
    // A northerly blows towards the south: u = 0, v < 0 → from 0°.
    expect(windFrom(0, -5)).toBeCloseTo(0, 5);
    expect(windFrom(0, 5)).toBeCloseTo(180, 5);
    expect(windFrom(-5, 0)).toBeCloseTo(90, 5);
  });

  it('writes eight compass points', () => {
    expect(compass(0)).toBe('N');
    expect(compass(44)).toBe('NE');
    expect(compass(270)).toBe('W');
    expect(compass(359)).toBe('N');
  });
});

describe('day labels', () => {
  // 5 Dec 2026 is a Saturday (checked against a calendar).
  it('reads a UTC day as a weekday and a date', () => {
    expect(dayLabel('2026-12-05', 'en-GB')).toBe('Sat 5 Dec');
    expect(dayLabel('2026-12-10', 'en-GB')).toBe('Thu 10 Dec');
  });

  it('never shifts a day with the reader timezone', () => {
    expect(dayLabel('2026-01-01', 'en-GB')).toBe('Thu 1 Jan');
  });

  it('has a long form that says which clock it is', () => {
    expect(dayLong('2026-12-05', 'en-GB')).toBe(
      'Saturday 5 December (UTC day)',
    );
  });

  it('keeps an unreadable label as it came', () => {
    expect(dayLabel('not a day', 'en-GB')).toBe('not a day');
    // Day before month in every locale: an en-US reader saw `Mon Dec 7` on
    // the desktop time bar and `Mon 7 Dec` in the peek row (7 Dec 2026).
    expect(dayLabel('2026-12-07', 'en-US')).toBe('Mon 7 Dec');
    expect(dayLong('2026-12-07', 'en-US')).toBe('Monday 7 December (UTC day)');
    expect(dayLabel('2026-12-07', 'de-DE')).toBe('Mo. 7 Dez.');
  });
});

describe('topicsOf', () => {
  const layers: readonly GlobeLayer[] = [
    {
      id: 'forecast-rain',
      label: 'Rain forecast',
      kind: 'field',
      models: ['ecmwf-ifs', 'gfs'],
      fields: ['rain'],
      topic: 'rain-forecast',
      topicLabel: 'Rain forecast',
    },
    {
      id: 'forecast-tmax',
      label: 'Temperature forecast',
      kind: 'field',
      models: ['ecmwf-ifs', 'gfs'],
      fields: ['tmax'],
      topic: 'temperature-forecast',
      topicLabel: 'Temperature forecast',
      variant: 'Max',
    },
    {
      id: 'forecast-tmin',
      label: 'Temperature forecast',
      kind: 'field',
      models: ['gfs'],
      fields: ['tmin'],
      topic: 'temperature-forecast',
      topicLabel: 'Temperature forecast',
      variant: 'Min',
    },
    {
      id: 'wind',
      label: 'Wind forecast',
      kind: 'field',
      models: ['gfs'],
      fields: ['wind-u'],
    },
  ];
  const topics = topicsOf(layers);

  it('shows one entry per topic, in the catalogue order', () => {
    expect(topics.map((topic) => topic.label)).toEqual([
      'Rain forecast',
      'Temperature forecast',
      'Wind forecast',
    ]);
  });

  it('folds max and min into the temperature topic as variants', () => {
    const temperature = topics[1];
    expect(temperature?.layers.map((layer) => layer.id)).toEqual([
      'forecast-tmax',
      'forecast-tmin',
    ]);
  });

  it('keeps a layer with no topic as a topic of its own', () => {
    expect(topics[2]?.id).toBe('wind');
  });

  it('offers the models of the chosen variant only', () => {
    expect(topics[1]?.layers[1]?.models).toEqual(['gfs']);
  });
});
