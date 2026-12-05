/**
 * The field ramps. They are data ramps, not brand colours: a shader needs plain
 * RGB stops, and these are perceptually spaced so a 1 mm cell never looks like a
 * 40 mm cell. A caller may pass its own stops to `WeatherFieldLayer`.
 */
export const RAIN_RAMP: readonly string[] = [
  '#f7fbff',
  '#deebf7',
  '#9ecae1',
  '#4292c6',
  '#2171b5',
  '#08519c',
  '#5e3c99',
];

/** Cold to hot, through a neutral middle so 0 °C is not tinted. */
export const TEMPERATURE_RAMP: readonly string[] = [
  '#2166ac',
  '#67a9cf',
  '#d1e5f0',
  '#f7f7f7',
  '#fddbc7',
  '#f4a582',
  '#d6604d',
  '#b2182b',
];

/** Calm to strong, the magma ramp. */
export const WIND_RAMP: readonly string[] = [
  '#3b0f70',
  '#8c2981',
  '#de4968',
  '#fe9f6d',
  '#fcfdbf',
];

/** Every ramp the globe ships, keyed by the field family it draws. */
export const FIELD_PALETTES: Readonly<
  Record<'rain' | 'temperature' | 'wind', readonly string[]>
> = {
  rain: RAIN_RAMP,
  temperature: TEMPERATURE_RAMP,
  wind: WIND_RAMP,
};

/**
 * The ramp for a field name: rain grids take the rain ramp, both temperature
 * fields the temperature ramp, both wind components the wind ramp.
 */
export function paletteFor(field: string): readonly string[] {
  if (field === 'rain') return RAIN_RAMP;
  if (field === 'tmax' || field === 'tmin') return TEMPERATURE_RAMP;
  return WIND_RAMP;
}
