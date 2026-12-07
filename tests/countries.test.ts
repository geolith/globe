import { describe, expect, it } from 'vite-plus/test';
import { matchCountries } from '../src/utils/countries';

const LIST = [
  { code: 'in', name: 'India' },
  { code: 'id', name: 'Indonesia' },
  { code: 'tr', name: 'Türkiye' },
  { code: 'ci', name: 'Côte d’Ivoire' },
  { code: 'us', name: 'United States' },
  { code: 'gb', name: 'United Kingdom' },
  { code: 'de', name: 'Germany' },
];

const codes = (query: string): string[] =>
  matchCountries(LIST, query).map((c) => c.code);

describe('the country search is forgiving in what it accepts', () => {
  it('ignores case, spaces around the words and accents', () => {
    expect(codes('  TURKIYE ')).toEqual(['tr']);
    expect(codes('cote')).toEqual(['ci']);
    expect(codes('côte d')).toEqual(['ci']);
    expect(codes('united  states')).toEqual(['us']);
  });

  it('takes a two-letter code in any case, and puts that country first', () => {
    expect(codes('IN')[0]).toBe('in');
    expect(codes(' de ')).toEqual(['de']);
    expect(codes('us')[0]).toBe('us');
  });

  it('puts names that start with the text before names that only contain it', () => {
    expect(codes('ind')).toEqual(['in', 'id']);
    expect(codes('ia')).toEqual(['in', 'id']);
  });

  it('lists everything for an empty search, and nothing for a miss', () => {
    expect(codes('')).toHaveLength(LIST.length);
    expect(codes('zzzz')).toEqual([]);
  });
});
