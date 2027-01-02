/**
 * Homepage Dating Sunday promo. Visible through Sunday, January 3, 2027
 * in America/Toronto, then hidden from midnight ET on January 4.
 * Compared as a UTC instant so the visitor's local timezone cannot shift it.
 */
export const DATING_SUNDAY_PROMO_HIDE_AT = '2027-01-04T00:00:00-05:00';

export const DATING_SUNDAY_PROMO_HREF =
  '/dating-sunday?utm_source=homepage&utm_medium=referral&utm_campaign=dating_sunday';

export function isDatingSundayPromoVisible(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(DATING_SUNDAY_PROMO_HIDE_AT);
}
