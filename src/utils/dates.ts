const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * An index day is a UTC calendar day (`'2026-12-05'`). It is read at noon UTC
 * and formatted in UTC, so no reader timezone can move it to another date.
 */
const at = (iso: string): Date => new Date(`${iso}T12:00:00Z`);

/** `Sat 5 Dec`: the slider's caption, in the reader's own language. */
export function dayLabel(iso: string, locale?: string): string {
  if (!DAY.test(iso)) return iso;
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  })
    .format(at(iso))
    .replace(',', '');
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
  const text = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })
    .format(at(iso))
    .replace(',', '');
  return `${text} (UTC day)`;
}
