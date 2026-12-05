/** A district source the globe may draw, or nothing for a locked country. */
export interface DistrictLayer {
  readonly id: string;
  readonly source: string;
}

/** What a caller must tell the districts composable. */
export interface GlobeDistrictsInput {
  /** True when the account may see district numbers everywhere. */
  readonly unlocked: boolean;
  /** The caller's own MVT template; a locked country is never asked for one. */
  readonly districtUrl: (dataset: string, country: string) => string;
  /** The dataset segment of `districtUrl`; defaults to `'boundaries'`. */
  readonly dataset?: string;
}

/** The districts' half of the globe. */
export interface GlobeDistricts {
  /** The layer for a country, or null when the caller may not show it. */
  layerFor(country: string): DistrictLayer | null;
}

/**
 * Decides whether a country's districts may be drawn at all. A locked country
 * gets `null`, so the component never mounts a source it may not show: no
 * district geometry reaches a browser that may not read it.
 */
export function useGlobeDistricts(input: GlobeDistrictsInput): GlobeDistricts {
  const dataset = input.dataset ?? 'boundaries';

  const layerFor = (country: string): DistrictLayer | null => {
    if (!input.unlocked) return null;
    const key = country.trim().toLowerCase();
    if (key === '') return null;
    return {
      id: `globe-districts-${key}`,
      source: input.districtUrl(dataset, key),
    };
  };

  return { layerFor };
}
