import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vite-plus/test';
import GlobeLock from '../src/components/GlobeLock.vue';
import GlobeReadout from '../src/components/GlobeReadout.vue';

describe('GlobeReadout', () => {
  it('a readout with no value prints nothing — not NaN, not "0"', () => {
    const wrapper = mount(GlobeReadout, {
      props: { value: null, unit: '°C' },
    });
    expect(wrapper.text()).toBe('');
  });

  it('prints the value and its unit when the cell has one', () => {
    const wrapper = mount(GlobeReadout, {
      props: { value: 24, unit: '°C' },
    });
    // The printed half; the live region holds the same sentence once for a
    // reader (see the settled-cell test below).
    expect(wrapper.find('.globe-readout-value').text()).toBe('24 °C');
  });

  it('announces a settled cell, not every cell the pointer crosses', async () => {
    vi.useFakeTimers();
    const wrapper = mount(GlobeReadout, {
      props: { value: 22, unit: '°C' },
    });
    const live = () => wrapper.find('[aria-live]');
    // The reader entering the field is told its first value at once.
    expect(live().exists(), 'one live region says the value').toBe(true);
    expect(live().text()).toBe('22 °C');

    await wrapper.setProps({ value: 23 });
    await wrapper.setProps({ value: 24 });
    await vi.advanceTimersByTimeAsync(200);
    // The painted value is current, the spoken one is still the last rest.
    expect(wrapper.text()).toContain('24 °C');
    expect(live().text(), 'silent while the pointer moves').toBe('22 °C');

    await vi.advanceTimersByTimeAsync(600);
    expect(live().text(), 'the settled cell').toBe('24 °C');
    // The readout itself is not a live region; only the settled line is.
    expect(
      wrapper.find('.globe-readout').attributes('aria-live'),
    ).toBeUndefined();
    wrapper.unmount();
    vi.useRealTimers();
  });
});

describe('GlobeLock', () => {
  it('a locked click asks for the CTA, with the country in the payload', async () => {
    const wrapper = mount(GlobeLock, { props: { country: 'de' } });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('unlockRequest')).toEqual([[{ country: 'de' }]]);
  });

  it('prints the count the caller owns, and no count of its own', () => {
    // GlobeLock knows no catalogue: without a count it promises nothing more
    // than the unlock (house rule 37, "no catalogue list typed here").
    const bare = mount(GlobeLock, { props: { country: 'de' } });
    expect(bare.text()).not.toMatch(/\d/);

    const counted = mount(GlobeLock, {
      props: { country: 'de', countries: 249 },
    });
    expect(counted.text()).toContain('249 countries');
    expect(counted.text()).not.toContain('230');
  });

  it('says one country in the singular', () => {
    const wrapper = mount(GlobeLock, {
      props: { country: 'de', countries: 1 },
    });
    expect(wrapper.text()).toContain('1 country');
    expect(wrapper.text()).not.toContain('1 countries');
  });
});
