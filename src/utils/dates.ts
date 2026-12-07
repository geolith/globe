const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * An index day is a UTC calendar day (`'2026-12-05'`). It is read at noon UTC
 * and formatted in UTC, so no reader timezone can move it to another date.
 */
const at = (iso: string): Date => new Date(`${iso}T12:00:00Z`);

/**
 * The parts of a date in one fixed order: weekday, day, month. The names are
 * the reader's language; the order is not (an en-US reader would otherwise
 * see `Sat Dec 5` on one screen and `Sat 5 Dec` on another).
 */
function dayParts(
  iso: string,
  length: 'short' | 'long',
  locale?: string,
): string {
  const parts = new Intl.DateTimeFormat(locale, {
    weekday: length,
    day: 'numeric',
    month: length,
    timeZone: 'UTC',
  }).formatToParts(at(iso));
  const part = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? '';
  return `${part('weekday')} ${part('day')} ${part('month')}`;
}

/** `Sat 5 Dec`: the one day caption, day before month in every locale. */
export function dayLabel(iso: string, locale?: string): string {
  if (!DAY.test(iso)) return iso;
  return dayParts(iso, 'short', locale);
}

const RUN = /^(\d{4}-\d{2}-\d{2})T(\d{2})Z$/;

/** `4 Dec, 12:00 UTC`: when the model run the grids come from was made. */
export function runLabel(run: string, locale?: string): string {
  const match = RUN.exec(run);
  const day = match?.[1];
  const hour = match?.[2];
  if (day === undefined || hour === undefined) return run;
  const date = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(at(day));
  return `${date}, ${hour}:00 UTC`;
}

/** The long form for a screen reader and a tooltip, naming the clock. */
export function dayLong(iso: string, locale?: string): string {
  if (!DAY.test(iso)) return iso;
  return `${dayParts(iso, 'long', locale)} (UTC day)`;
}

/**
 * The UTC hour a day's data starts at, when the run that made it began part way
 * through that day; `null` for a whole day. A run's first date holds only the
 * hours after the run: rain is an accumulation since the run, a maximum or a
 * minimum sees the hours left.
 */
export function partialFrom(run: string, day: string): number | null {
  const match = RUN.exec(run);
  if (match === null || match[1] !== day) return null;
  const hour = Number(match[2]);
  return hour > 0 ? hour : null;
}

/** The index of the first whole day, so two models open on comparable ground. */
export function firstFullDay(run: string, days: readonly string[]): number {
  const at = days.findIndex((day) => partialFrom(run, day) === null);
  return at < 0 ? 0 : at;
}
