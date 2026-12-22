import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import DayStrip from '../src/workbench/DayStrip.vue';
import type { DayValue } from '../src/workbench/types';

const day = (
  date: string,
  value: number | null,
  weekday: string,
): DayValue => ({
  date,
  value,
  short: value === null ? '–' : value.toFixed(1),
  weekday,
  label: `${weekday} ${date}`,
});
const WEEK = [
  day('2026-12-07', 2, 'Mon'),
  day('2026-12-08', 8, 'Tue'),
  day('2026-12-09', null, 'Wed'),
];

describe('WorkbenchDayStrip', () => {
  it('draws one day per value, the bar scaled to the week’s largest', () => {
    const wrapper = mount(DayStrip, {
      props: { days: WEEK, unit: 'mm', marked: null, label: 'Rain, 7 days' },
    });
    const bars = wrapper.findAll('.wb-strip-bar > span');
    expect(bars).toHaveLength(3);
    // 2 of 8 is a quarter of the height; 8 is all of it; no reading, no bar.
    expect(bars[0]?.attributes('style')).toContain('height: 25%');
    expect(bars[1]?.attributes('style')).toContain('height: 100%');
    expect(bars[2]?.attributes('style')).toContain('height: 0%');
  });

  it('writes every value in four characters or fewer, whatever the host sent', () => {
    // The host's `short` is long on purpose: the strip must not draw it.
    const wide = (date: string, value: number): DayValue => ({
      date,
      value,
      short: String(value),
      weekday: 'Mon',
      label: date,
    });
    const wrapper = mount(DayStrip, {
      props: {
        days: [
          wide('2026-12-07', 0.0),
          wide('2026-12-08', 2.4555),
          wide('2026-12-09', 55.3),
          wide('2026-12-10', 120.75),
          wide('2026-12-11', 1000),
        ],
        unit: 'mm',
        marked: null,
        label: 'Rain',
      },
    });
    expect(wrapper.findAll('.wb-strip-value').map((v) => v.text())).toEqual([
      '0',
      '2.5',
      '55',
      '121',
      '1000',
    ]);
    expect(wrapper.findAll('li')[1]?.attributes('aria-label')).toBe(
      '2026-12-08: 2.5 mm',
    );
  });

  it('marks the given day for sight and for screen readers', () => {
    const wrapper = mount(DayStrip, {
      props: { days: WEEK, unit: 'mm', marked: '2026-12-08', label: 'Rain' },
    });
    const marked = wrapper.findAll('[aria-current="date"]');
    expect(marked).toHaveLength(1);
    expect(marked[0]?.classes()).toContain('is-marked');
    expect(marked[0]?.attributes('aria-label')).toBe('Tue 2026-12-08: 8.0 mm');
    expect(wrapper.findAll('li')[2]?.attributes('aria-label')).toBe(
      'Wed 2026-12-09: no reading',
    );
  });
});
