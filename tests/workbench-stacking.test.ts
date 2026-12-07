import { describe, expect, it } from 'vite-plus/test';
import type { WorkbenchLayer } from '../src/workbench/types';
import {
  drawOrder,
  hideLayer,
  showLayer,
  showOnly,
} from '../src/workbench/stacking';

// The rule as the approved proposal words it (globe-ux-v3/proposal, decision
// 2a): one smooth field and one district layer at a time, wind and outlines
// stack freely, and the draw order is fixed, bottom to top: field, district
// layer, outlines, wind particles.
const LAYERS: readonly WorkbenchLayer[] = [
  { id: 'rain', title: 'Rain', group: 'Forecast', slot: 'field' },
  { id: 'temp', title: 'Temperature', group: 'Forecast', slot: 'field' },
  { id: 'wind', title: 'Wind', group: 'Forecast', slot: 'flow' },
  { id: 'past', title: 'Past rain', group: 'History', slot: 'area' },
  { id: 'green', title: 'Greenness', group: 'History', slot: 'area' },
  { id: 'lines', title: 'Boundaries', group: 'Reference', slot: 'outline' },
];

describe('stacking rule', () => {
  it('a second field replaces the first and says which one went', () => {
    expect(showLayer(LAYERS, ['rain', 'lines'], 'temp')).toEqual({
      visible: ['temp', 'lines'],
      replaced: 'rain',
    });
  });

  it('a second district layer replaces the first', () => {
    expect(showLayer(LAYERS, ['past'], 'green')).toEqual({
      visible: ['green'],
      replaced: 'past',
    });
  });

  it('wind and outlines never replace anything', () => {
    expect(showLayer(LAYERS, ['rain', 'past'], 'wind')).toEqual({
      visible: ['rain', 'past', 'wind'],
      replaced: null,
    });
    expect(showLayer(LAYERS, ['rain', 'past', 'wind'], 'lines')).toEqual({
      visible: ['rain', 'past', 'lines', 'wind'],
      replaced: null,
    });
  });

  it('a field and a district layer live side by side', () => {
    expect(showLayer(LAYERS, ['rain'], 'past').visible).toEqual([
      'rain',
      'past',
    ]);
  });

  it('draws bottom to top: field, district, outlines, wind', () => {
    expect(drawOrder(LAYERS, ['wind', 'lines', 'past', 'rain'])).toEqual([
      'rain',
      'past',
      'lines',
      'wind',
    ]);
  });

  it('keeps at most four things visible', () => {
    let visible: readonly string[] = [];
    for (const layer of LAYERS)
      visible = showLayer(LAYERS, visible, layer.id).visible;
    expect(visible).toEqual(['temp', 'green', 'lines', 'wind']);
  });

  it('drops an unknown id and a repeat', () => {
    expect(drawOrder(LAYERS, ['nope', 'rain', 'rain'])).toEqual(['rain']);
    expect(showLayer(LAYERS, ['rain'], 'nope')).toEqual({
      visible: ['rain'],
      replaced: null,
    });
  });

  it('hides one and shows only one', () => {
    expect(hideLayer(['rain', 'lines'], 'rain')).toEqual(['lines']);
    expect(showOnly(LAYERS, 'past')).toEqual(['past']);
    expect(showOnly(LAYERS, 'nope')).toEqual([]);
  });

  it('two fields named at once keep the first (an address with both)', () => {
    expect(drawOrder(LAYERS, ['temp', 'rain', 'lines'])).toEqual([
      'temp',
      'lines',
    ]);
  });
});
