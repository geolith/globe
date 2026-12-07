import { describe, expect, it } from 'vite-plus/test';
import { boundsOf, focusPadding } from '../src/utils/area-focus';

describe('boundsOf', () => {
  it('joins the tile pieces of one district into one box', () => {
    // A district in two tile pieces (the left piece ends at the tile edge 74.0).
    const left = {
      type: 'Polygon',
      coordinates: [
        [
          [73.3, 18.4],
          [74.0, 18.4],
          [74.0, 19.3],
          [73.3, 19.3],
          [73.3, 18.4],
        ],
      ],
    };
    const right = {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [74.0, 17.9],
            [75.2, 17.9],
            [75.2, 18.9],
            [74.0, 17.9],
          ],
        ],
      ],
    };
    expect(boundsOf([left, right])).toEqual([73.3, 17.9, 75.2, 19.3]);
  });

  it('has no box without a piece', () => {
    expect(boundsOf([])).toBeNull();
  });
});

describe('focusPadding', () => {
  it('keeps the area above a phone sheet', () => {
    // A 393×780 map whose lower 470 px the sheet covers.
    expect(
      focusPadding(
        { top: 0, right: 0, bottom: 470, left: 0 },
        { width: 393, height: 780 },
      ),
    ).toEqual({ top: 24, right: 24, bottom: 494, left: 24 });
  });

  it('keeps the area between two desktop panels', () => {
    expect(
      focusPadding(
        { top: 60, right: 380, bottom: 0, left: 310 },
        { width: 1260, height: 844 },
      ),
    ).toEqual({ top: 84, right: 404, bottom: 24, left: 334 });
  });

  it('never leaves less than a 120 px window', () => {
    const padding = focusPadding(
      { top: 0, right: 0, bottom: 700, left: 0 },
      { width: 393, height: 664 },
    );
    expect(664 - padding.top - padding.bottom).toBeGreaterThanOrEqual(120);
  });
});
