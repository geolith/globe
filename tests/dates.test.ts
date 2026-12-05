import { describe, expect, it } from 'vite-plus/test';
import { firstFullDay, partialFrom } from '../src/utils/dates';

/**
 * A run made at 18Z has seen only the last six hours of its own date, so its
 * first day's rain (an accumulation since the run) or extreme covers 6 h while
 * another model's 12Z run covers 12 h. The two cannot be compared; the globe
 * says so and opens on the first whole day. Expected values are arithmetic on
 * the clock, not a call into the code.
 */
describe('a run covers part of its own first day', () => {
  it('starts the first day at the run hour', () => {
    expect(partialFrom('2026-12-04T18Z', '2026-12-04')).toBe(18);
    expect(partialFrom('2026-12-04T12Z', '2026-12-04')).toBe(12);
  });

  it('leaves a midnight run whole and every later day whole', () => {
    expect(partialFrom('2026-12-04T00Z', '2026-12-04')).toBeNull();
    expect(partialFrom('2026-12-04T18Z', '2026-12-05')).toBeNull();
  });

  it('knows nothing of a run id it cannot read', () => {
    expect(partialFrom('latest', '2026-12-04')).toBeNull();
  });

  it('opens on the first whole day', () => {
    const days = ['2026-12-04', '2026-12-05', '2026-12-06'];
    expect(firstFullDay('2026-12-04T18Z', days)).toBe(1);
    expect(firstFullDay('2026-12-04T00Z', days)).toBe(0);
    // A run that has only its partial day still opens on it.
    expect(firstFullDay('2026-12-04T12Z', ['2026-12-04'])).toBe(0);
  });
});
