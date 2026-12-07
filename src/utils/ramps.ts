import type { GridMeta } from '@geoql/maplibre-gl-weather';

/**
 * Colour by value, not by byte.
 *
 * The builder quantises every field linearly over the run's own range (a GFS
 * rain grid is 2.66 mm per byte up to 679 mm), and the weather layer maps a byte
 * straight to a ramp texel. A byte-linear palette therefore puts every ordinary
 * rain day in the first few texels, which is a pale wash. Here the palette is
 * built per grid from the grid's own scale and offset: texel `b` holds the colour
 * of the value `offset + b × scale`, taken from anchors written in real units.
 * The anchors carry alpha, so a dry cell is transparent and the basemap shows.
 */

/** One colour anchor: a value in the field's unit and an RGBA colour. */
interface Anchor {
  readonly at: number;
  readonly rgb: readonly [number, number, number];
  /** 0..1 */
  readonly alpha: number;
}

const stop = (at: number, hex: string, alpha: number): Anchor => ({
  at,
  rgb: [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ],
  alpha,
});

/** Millimetres per day. Dry is transparent; heavy rain is deep and opaque. */
const RAIN: readonly Anchor[] = [
  stop(0.5, '#4f9fe0', 0),
  stop(1, '#4f9fe0', 0.6),
  stop(2, '#3f8fe0', 0.62),
  stop(5, '#2f8fe0', 0.65),
  stop(10, '#2563d1', 0.75),
  stop(20, '#4a3fc4', 0.82),
  stop(40, '#8a35b8', 0.88),
  stop(80, '#c2308f', 0.92),
];

/** °C. Cold to hot through a soft yellow-green middle. */
const TEMPERATURE: readonly Anchor[] = [
  stop(-40, '#5b2a86', 0.72),
  stop(-30, '#3b3b9e', 0.72),
  stop(-20, '#2f5fbf', 0.72),
  stop(-10, '#3b8ad0', 0.72),
  stop(0, '#7ec6df', 0.72),
  stop(8, '#b9e2b4', 0.72),
  stop(14, '#e8e78f', 0.72),
  stop(20, '#f6c76a', 0.72),
  stop(27, '#f08a4b', 0.72),
  stop(34, '#d9482f', 0.72),
  stop(42, '#a3182d', 0.72),
  stop(50, '#6b0f2a', 0.72),
];

/** m/s. A faint field under the particles: calm air is clear. */
const WIND: readonly Anchor[] = [
  stop(0, '#9ad0e0', 0),
  stop(3, '#9ad0e0', 0.1),
  stop(6, '#5fb8a8', 0.3),
  stop(10, '#a6cf4f', 0.4),
  stop(15, '#f2c14e', 0.36),
  stop(20, '#ef8a3d', 0.44),
  stop(30, '#d6453a', 0.52),
  stop(40, '#9c1f5c', 0.6),
];

/** The anchors for a field name. */
function anchorsFor(field: GridMeta['field']): readonly Anchor[] {
  if (field === 'rain') return RAIN;
  if (field === 'tmax' || field === 'tmin') return TEMPERATURE;
  return WIND;
}

const hex2 = (value: number): string =>
  Math.min(Math.max(Math.round(value), 0), 255)
    .toString(16)
    .padStart(2, '0');

/** The colour at a value: linear between anchors, flat beyond the ends. */
function colourAt(anchors: readonly Anchor[], value: number): string {
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (first === undefined || last === undefined) return '#00000000';
  let low = first;
  let high = last;
  if (value <= first.at) high = first;
  else if (value >= last.at) low = last;
  else {
    for (let index = 1; index < anchors.length; index += 1) {
      const next = anchors[index];
      const before = anchors[index - 1];
      if (next !== undefined && before !== undefined && value <= next.at) {
        low = before;
        high = next;
        break;
      }
    }
  }
  const span = high.at - low.at;
  const t = span <= 0 ? 0 : Math.min(Math.max((value - low.at) / span, 0), 1);
  const channel = (index: 0 | 1 | 2): number =>
    low.rgb[index] + (high.rgb[index] - low.rgb[index]) * t;
  // A fully transparent anchor takes its neighbour's colour, so the ramp never
  // fades through a colour that is in neither stop.
  const rgb = low.alpha === 0 ? high.rgb : high.alpha === 0 ? low.rgb : null;
  const alpha = low.alpha + (high.alpha - low.alpha) * t;
  const red = rgb ? rgb[0] : channel(0);
  const green = rgb ? rgb[1] : channel(1);
  const blue = rgb ? rgb[2] : channel(2);
  return `#${hex2(red)}${hex2(green)}${hex2(blue)}${hex2(alpha * 255)}`;
}

/**
 * The 256-stop `#rrggbbaa` palette for a grid. Texel `b` is the colour of the
 * value the grid stores in byte `b`, so the palette is rebuilt for every grid:
 * a model or a run with another scale gets its own.
 */
export function valuePalette(
  meta: Pick<GridMeta, 'field' | 'scale' | 'offset'>,
): readonly string[] {
  const anchors = anchorsFor(meta.field);
  return Array.from({ length: 256 }, (_, byte) =>
    colourAt(anchors, meta.offset + byte * meta.scale),
  );
}

/** One tick under the legend bar. */
export interface LegendTick {
  /** 0..1 along the bar. */
  readonly at: number;
  readonly label: string;
}

/** What a legend draws: a unit, a gradient, and where the numbers sit. */
export interface Legend {
  readonly unit: string;
  readonly stops: readonly { readonly at: number; readonly color: string }[];
  readonly ticks: readonly LegendTick[];
}

/** The displayed range and ticks of a field's legend. */
interface LegendSpec {
  readonly anchors: readonly Anchor[];
  readonly low: number;
  readonly high: number;
  /** `sqrt` spacing gives light rain room on the bar. */
  readonly spacing: 'linear' | 'sqrt';
  readonly ticks: readonly [number, string][];
  readonly unit: string | null;
}

const SPECS = {
  rain: {
    anchors: RAIN,
    low: 0.5,
    high: 80,
    spacing: 'sqrt',
    ticks: [
      [1, '1'],
      [5, '5'],
      [10, '10'],
      [20, '20'],
      [40, '40'],
      [80, '80+'],
    ],
    // The grid is a UTC-day total.
    unit: 'mm/day',
  },
  temperature: {
    anchors: TEMPERATURE,
    low: -30,
    high: 45,
    spacing: 'linear',
    ticks: [
      [-30, '\u221230'],
      [-15, '\u221215'],
      [0, '0'],
      [15, '15'],
      [30, '30'],
      [45, '45'],
    ],
    unit: null,
  },
  wind: {
    anchors: WIND,
    low: 0,
    high: 30,
    spacing: 'linear',
    ticks: [
      [0, '0'],
      [5, '5'],
      [10, '10'],
      [20, '20'],
      [30, '30+'],
    ],
    unit: null,
  },
} as const satisfies Record<string, LegendSpec>;

const place = (spec: LegendSpec, value: number): number => {
  const map = (v: number): number =>
    spec.spacing === 'sqrt' ? Math.sqrt(Math.max(v, 0)) : v;
  const span = map(spec.high) - map(spec.low);
  return span <= 0
    ? 0
    : Math.min(Math.max((map(value) - map(spec.low)) / span, 0), 1);
};

/**
 * The legend of a field: the gradient is the ramp itself, opaque so it reads
 * on any surface, and the ticks are values the ramp really has anchors near.
 * `unit` is the index's own unit, except for rain, which is a day's total.
 */
export function legendFor(field: GridMeta['field'], unit: string): Legend {
  const spec =
    field === 'rain'
      ? SPECS.rain
      : field === 'tmax' || field === 'tmin'
        ? SPECS.temperature
        : SPECS.wind;
  const count = 24;
  const mapBack = (t: number): number => {
    if (spec.spacing === 'linear') return spec.low + (spec.high - spec.low) * t;
    const lowRoot = Math.sqrt(spec.low);
    const root = lowRoot + (Math.sqrt(spec.high) - lowRoot) * t;
    return root * root;
  };
  const stops = Array.from({ length: count + 1 }, (_, index) => {
    const at = index / count;
    return { at, color: `${colourAt(spec.anchors, mapBack(at)).slice(0, 7)}` };
  });
  return {
    unit: spec.unit ?? unit,
    stops,
    ticks: spec.ticks.map(([value, label]) => ({
      at: place(spec, value),
      label,
    })),
  };
}
