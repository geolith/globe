import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import { GlobeLock } from '../src/components/GlobeLock';
import { GlobeReadout } from '../src/components/GlobeReadout';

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
    expect(wrapper.text()).toBe('24 °C');
  });
});

describe('GlobeLock', () => {
  it('a locked click asks for the CTA, with the country in the payload', async () => {
    const wrapper = mount(GlobeLock, { props: { country: 'de' } });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('unlock-request')).toEqual([[{ country: 'de' }]]);
  });
});
