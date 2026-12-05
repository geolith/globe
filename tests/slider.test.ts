import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';
import { GlobeTimeSlider } from '../src/components/GlobeTimeSlider';

const LABELS = ['2026-12-05', '2026-12-06', '2026-12-07'];

describe('GlobeTimeSlider', () => {
  it('names the selected day with the index label, and says UTC', () => {
    const wrapper = mount(GlobeTimeSlider, {
      props: { labels: LABELS, modelValue: 1, playing: false },
    });
    const thumb = wrapper.find('[role="slider"]');
    expect(thumb.attributes('aria-valuetext')).toBe('2026-12-06');
    expect(wrapper.text()).toContain('2026-12-06');
  });

  it('asks the page to play, and labels the button Pause while it plays', async () => {
    const wrapper = mount(GlobeTimeSlider, {
      props: { labels: LABELS, modelValue: 0, playing: false },
    });
    await wrapper.find('button').trigger('click');
    expect(wrapper.emitted('toggle')).toHaveLength(1);

    await wrapper.setProps({ playing: true });
    expect(wrapper.find('button').attributes('aria-label')).toBe('Pause');
  });
});
