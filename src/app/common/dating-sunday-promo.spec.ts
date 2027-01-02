import {DATING_SUNDAY_PROMO_HIDE_AT, DATING_SUNDAY_PROMO_HREF, isDatingSundayPromoVisible} from './dating-sunday-promo';

describe('Dating Sunday homepage promo expiry', () => {
  it('uses the Dating Sunday campaign UTMs', () => {
    expect(DATING_SUNDAY_PROMO_HREF).toBe(
      '/dating-sunday?utm_source=homepage&utm_medium=referral&utm_campaign=dating_sunday'
    );
  });

  it('hides at midnight America/Toronto on January 4, 2027', () => {
    expect(DATING_SUNDAY_PROMO_HIDE_AT).toBe('2027-01-04T00:00:00-05:00');
    expect(Date.parse(DATING_SUNDAY_PROMO_HIDE_AT)).toBe(Date.UTC(2027, 0, 4, 5, 0, 0));
  });

  it('shows before January 4, 2027 ET, including all of Dating Sunday', () => {
    expect(isDatingSundayPromoVisible(new Date('2026-12-30T19:00:00Z'))).toBe(true);
    expect(isDatingSundayPromoVisible(new Date('2027-01-03T12:00:00-05:00'))).toBe(true);
    expect(isDatingSundayPromoVisible(new Date('2027-01-03T23:59:59.999-05:00'))).toBe(true);
  });

  it('hides on and after January 4, 2027 ET', () => {
    expect(isDatingSundayPromoVisible(new Date('2027-01-04T00:00:00-05:00'))).toBe(false);
    expect(isDatingSundayPromoVisible(new Date('2027-01-04T00:00:00.000-05:00'))).toBe(false);
    expect(isDatingSundayPromoVisible(new Date('2027-01-04T05:00:00Z'))).toBe(false);
    expect(isDatingSundayPromoVisible(new Date('2027-01-05T12:00:00-05:00'))).toBe(false);
  });
});
