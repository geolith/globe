import { describe, expect, it } from 'vite-plus/test';
import {
  DRAW_ORDER,
  initialLayers,
  setLayer,
  setOpacity,
  setVisible,
  showTopic,
} from '../src/utils/layer-model';

describe('the layers on the globe', () => {
  it('opens with one field, no district layer, particles off and outlines on', () => {
    expect(initialLayers('rain')).toEqual({
      field: { id: 'rain', visible: true, opacity: 0.9 },
      district: { id: null, visible: true, opacity: 0.8 },
      particles: { visible: false, opacity: 0.9 },
      outlines: { visible: true, opacity: 0.6 },
    });
  });

  it('holds one smooth field: choosing another replaces it', () => {
    const next = setLayer(initialLayers('rain'), 'field', 'temperature');
    expect(next.field.id).toBe('temperature');
    expect(setLayer(next, 'field', null).field.id).toBeNull();
  });

  it('holds one district layer, independent of the field', () => {
    const a = setLayer(initialLayers('rain'), 'district', 'rainfall');
    const b = setLayer(a, 'district', 'ndvi');
    expect(b.district.id).toBe('ndvi');
    expect(b.field.id).toBe('rain');
  });

  it('draws particles over any field, and outlines over anything', () => {
    const s = setVisible(
      setLayer(initialLayers('temperature'), 'district', 'ndvi'),
      'particles',
      true,
    );
    expect(s.field.id).toBe('temperature');
    expect(s.particles.visible).toBe(true);
    expect(s.outlines.visible).toBe(true);
  });

  it('keeps each opacity between 0 and 1, and hiding keeps the opacity', () => {
    let s = setOpacity(initialLayers('rain'), 'field', 1.4);
    expect(s.field.opacity).toBe(1);
    s = setOpacity(s, 'outlines', -0.2);
    expect(s.outlines.opacity).toBe(0);
    s = setVisible(setOpacity(s, 'field', 0.5), 'field', false);
    expect(s.field).toEqual({ id: 'rain', visible: false, opacity: 0.5 });
  });

  it('never changes the state it was given', () => {
    const s = initialLayers('rain');
    setLayer(s, 'field', 'wind');
    setVisible(s, 'particles', true);
    expect(s.field.id).toBe('rain');
    expect(s.particles.visible).toBe(false);
  });

  it('the Wind topic is the wind colour with its particles; another topic turns them off', () => {
    const wind = showTopic(initialLayers('rain'), 'wind');
    expect(wind.field.id).toBe('wind');
    expect(wind.particles.visible).toBe(true);
    expect(showTopic(wind, 'rain').particles.visible).toBe(false);
  });

  it('draws in a fixed order, top first: labels, particles, outlines, district, field, basemap', () => {
    expect(DRAW_ORDER).toEqual([
      'labels',
      'particles',
      'outlines',
      'district',
      'field',
      'basemap',
    ]);
  });
});
