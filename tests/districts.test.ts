import { describe, expect, it } from 'vite-plus/test';
import { useGlobeDistricts } from '../src/composables/use-globe-districts';

describe('useGlobeDistricts', () => {
  it('a locked country draws no district layer and no readout', () => {
    const d = useGlobeDistricts({
      unlocked: false,
      districtUrl: () => '/data/tiles/boundaries/de/x/{z}/{x}/{y}.mvt',
    });
    expect(d.layerFor('de')).toBeNull();
  });

  it('an unlocked country draws its districts', () => {
    const d = useGlobeDistricts({
      unlocked: true,
      districtUrl: () => '/data/tiles/boundaries/in/r/{z}/{x}/{y}.mvt',
    });
    expect(d.layerFor('in')?.source).toContain('/boundaries/in/');
  });

  it('asks the caller for the country it was given, lowercased', () => {
    const asked: string[] = [];
    const d = useGlobeDistricts({
      unlocked: true,
      districtUrl: (_dataset, country) => {
        asked.push(country);
        return `/data/tiles/${country}/{z}/{x}/{y}.mvt`;
      },
    });
    expect(d.layerFor('IN')?.id).toBe('globe-districts-in');
    expect(asked).toEqual(['in']);
  });
});
