/**
 * Dating Sunday countdown. Calendar days are counted in America/Toronto so
 * the visitor's local timezone cannot shift the day, and so a 24-hour block
 * until 9 p.m. cannot round the remaining time up to an extra day.
 *
 * Dating Sunday 2027 is Sunday, January 3. The countdown stays on "today"
 * through that calendar day, then hides from midnight ET on January 4,
 * matching the homepage promo expiry.
 */
export const DATING_SUNDAY_TZ = 'America/Toronto';
export const DATING_SUNDAY_YMD = '2027-01-03';
export const DATING_SUNDAY_DATE_LABEL = 'Sunday, January 3, 2027';
export const DATING_SUNDAY_HIDE_AT = '2027-01-04T00:00:00-05:00';

export type DatingSundayCountdownPhase = 'upcoming' | 'today' | 'past';

export interface DatingSundayCountdown {
  phase: DatingSundayCountdownPhase;
  days: number;
  label: string;
  dateLabel: string;
}

function partValue(parts: Intl.DateTimeFormatPart[], type: string): string {
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].type === type) {
      return parts[i].value;
    }
  }
  return '';
}

/** YYYY-MM-DD for `now` on the America/Toronto calendar. */
export function torontoCalendarYmd(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: DATING_SUNDAY_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  return partValue(parts, 'year') + '-' + partValue(parts, 'month') + '-' + partValue(parts, 'day');
}

function ymdUtcMs(ymd: string): number {
  const year = +ymd.slice(0, 4);
  const month = +ymd.slice(5, 7);
  const day = +ymd.slice(8, 10);
  return Date.UTC(year, month - 1, day);
}

/** Whole calendar days from today in America/Toronto until Dating Sunday. Negative after the event day. */
export function datingSundayCalendarDays(now: Date = new Date()): number {
  return Math.round((ymdUtcMs(DATING_SUNDAY_YMD) - ymdUtcMs(torontoCalendarYmd(now))) / 86400000);
}

export function datingSundayCountdownLabel(days: number): string {
  if (days < 0) {
    return 'Dating Sunday was January 3. Peak season still runs through Valentine\'s Day.';
  }
  if (days === 0) {
    return 'That is today. Peak time is tonight, around 7-9 p.m.';
  }
  if (days === 1) {
    return 'That is tomorrow. Do the 20-minute reset tonight.';
  }
  return 'That is in ' + days + ' days. Peak season runs through Valentine\'s Day.';
}

export function datingSundayCountdown(now: Date = new Date()): DatingSundayCountdown {
  const days = datingSundayCalendarDays(now);
  let phase: DatingSundayCountdownPhase = 'upcoming';
  if (days < 0 || now.getTime() >= Date.parse(DATING_SUNDAY_HIDE_AT)) {
    phase = 'past';
  } else if (days === 0) {
    phase = 'today';
  }
  return {
    phase: phase,
    days: days < 0 ? 0 : days,
    label: datingSundayCountdownLabel(phase === 'past' ? -1 : days),
    dateLabel: DATING_SUNDAY_DATE_LABEL
  };
}

export function isDatingSundayCountdownVisible(now: Date = new Date()): boolean {
  return datingSundayCountdown(now).phase !== 'past';
}
