import type { GlobeCountry } from '../types';

/** Lower case, no accents, single spaces: "  Côte  d’Ivoire " → "cote d'ivoire". */
function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[’‘]/g, "'")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * The countries a search matches, best first: a country whose two-letter code
 * is what was typed, then names that start with it, then names that contain it.
 * Case, accents and stray spaces never matter; an empty search lists them all.
 */
export function matchCountries(
  countries: readonly GlobeCountry[],
  query: string,
): GlobeCountry[] {
  const q = fold(query);
  if (q === '') return [...countries];
  const ranked: { country: GlobeCountry; rank: number; at: number }[] = [];
  countries.forEach((country, at) => {
    const name = fold(country.name);
    const rank =
      country.code.toLowerCase() === q
        ? 0
        : name.startsWith(q)
          ? 1
          : name.includes(q)
            ? 2
            : -1;
    if (rank >= 0) ranked.push({ country, rank, at });
  });
  return ranked
    .sort((a, b) => a.rank - b.rank || a.at - b.at)
    .map((entry) => entry.country);
}
