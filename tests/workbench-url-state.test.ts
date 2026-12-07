import { describe, expect, it } from 'vite-plus/test';
import type { WorkbenchLayer, WorkbenchView } from '../src/workbench/types';
import {
  readWorkbenchView,
  writeWorkbenchView,
} from '../src/workbench/url-state';

const LAYERS: readonly WorkbenchLayer[] = [
  { id: 'rain', title: 'Rain', group: 'Forecast', slot: 'field', opacity: 0.8 },
  { id: 'temp', title: 'Temperature', group: 'Forecast', slot: 'field' },
  { id: 'wind', title: 'Wind', group: 'Forecast', slot: 'flow' },
  {
    id: 'lines',
    title: 'Lines',
    group: 'Reference',
    slot: 'outline',
    opacity: 0.6,
  },
];
const DEFAULTS = ['rain', 'lines'];

describe('the view in the address', () => {
  it('an empty address is the default set and nothing else', () => {
    expect(readWorkbenchView({}, LAYERS, DEFAULTS)).toEqual({
      layers: ['rain', 'lines'],
      opacity: {},
      options: {},
      place: null,
      day: null,
      panel: null,
      area: null,
    });
  });

  it('reads the public page hand-over: layer, place, day', () => {
    const view = readWorkbenchView(
      { layer: 'temp', place: 'in', day: '2026-12-09' },
      LAYERS,
      DEFAULTS,
    );
    expect(view.layers).toEqual(['temp']);
    expect(view.place).toBe('in');
    expect(view.day).toBe('2026-12-09');
  });

  it('reads layers, opacity per layer, options and the panel', () => {
    const view = readWorkbenchView(
      {
        layers: 'lines,rain,wind',
        opacity: 'rain:45,lines:100',
        options: 'rain:gfs',
        panel: 'detail',
        area: 'IN-27-pune',
      },
      LAYERS,
      DEFAULTS,
    );
    expect(view.layers).toEqual(['rain', 'lines', 'wind']);
    expect(view.opacity).toEqual({ rain: 45, lines: 100 });
    expect(view.options).toEqual({ rain: 'gfs' });
    expect(view.panel).toBe('detail');
    expect(view.area).toBe('IN-27-pune');
  });

  it('forgives what it cannot use (Postel): bad ids, numbers, panels, days', () => {
    const view = readWorkbenchView(
      {
        layers: 'rain,ghost,temp',
        opacity: 'rain:150,lines:-3,temp:x,ghost:20',
        panel: 'nope',
        day: '9 Dec',
        place: 'in/../x',
      },
      LAYERS,
      DEFAULTS,
    );
    // Two fields: the first named stays (the stacking rule).
    expect(view.layers).toEqual(['rain']);
    expect(view.opacity).toEqual({ rain: 100, lines: 0 });
    expect(view.panel).toBeNull();
    expect(view.day).toBeNull();
    expect(view.place).toBeNull();
  });

  it('an explicit empty list is an empty map, not the defaults', () => {
    expect(readWorkbenchView({ layers: '' }, LAYERS, DEFAULTS).layers).toEqual(
      [],
    );
  });

  it('writes only what differs from the defaults, in a stable order', () => {
    const view: WorkbenchView = {
      layers: ['rain', 'lines'],
      opacity: { rain: 80, lines: 30 },
      options: { rain: 'gfs' },
      place: 'us',
      day: '2026-12-10',
      panel: 'layers',
      area: null,
    };
    // rain's own opacity is 0.8, so 80 is the default and is not written.
    expect(writeWorkbenchView(view, LAYERS, DEFAULTS)).toEqual({
      opacity: 'lines:30',
      options: 'rain:gfs',
      place: 'us',
      day: '2026-12-10',
      panel: 'layers',
    });
  });

  it('writes a changed layer list, and an empty one as ""', () => {
    const base = readWorkbenchView({}, LAYERS, DEFAULTS);
    expect(
      writeWorkbenchView(
        { ...base, layers: ['temp', 'wind'] },
        LAYERS,
        DEFAULTS,
      ),
    ).toEqual({ layers: 'temp,wind' });
    expect(
      writeWorkbenchView({ ...base, layers: [] }, LAYERS, DEFAULTS),
    ).toEqual({
      layers: '',
    });
  });

  it('round-trips every field', () => {
    const query = {
      layers: 'temp,lines,wind',
      opacity: 'temp:35',
      options: 'temp:max',
      place: 'in-mh',
      day: '2026-12-11',
      panel: 'detail',
      area: 'IN-27-pune',
    };
    const view = readWorkbenchView(query, LAYERS, DEFAULTS);
    expect(
      readWorkbenchView(
        writeWorkbenchView(view, LAYERS, DEFAULTS),
        LAYERS,
        DEFAULTS,
      ),
    ).toEqual(view);
    expect(writeWorkbenchView(view, LAYERS, DEFAULTS)).toEqual(query);
  });
});
