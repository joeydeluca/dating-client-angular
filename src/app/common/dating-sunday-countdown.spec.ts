import {
  DATING_SUNDAY_DATE_LABEL,
  DATING_SUNDAY_HIDE_AT,
  DATING_SUNDAY_YMD,
  datingSundayCalendarDays,
  datingSundayCountdown,
  isDatingSundayCountdownVisible,
  torontoCalendarYmd
} from './dating-sunday-countdown';

describe('Dating Sunday countdown', () => {
  it('pins the 2027 event to January 3 and hides at midnight ET on January 4', () => {
    expect(DATING_SUNDAY_YMD).toBe('2027-01-03');
    expect(DATING_SUNDAY_DATE_LABEL).toBe('Sunday, January 3, 2027');
    expect(DATING_SUNDAY_HIDE_AT).toBe('2027-01-04T00:00:00-05:00');
  });

  it('reads the America/Toronto calendar day, not UTC or the local zone', () => {
    expect(torontoCalendarYmd(new Date('2027-01-02T04:30:00Z'))).toBe('2027-01-01');
    expect(torontoCalendarYmd(new Date('2027-01-02T05:00:00Z'))).toBe('2027-01-02');
    expect(torontoCalendarYmd(new Date('2027-01-01T15:30:00-05:00'))).toBe('2027-01-01');
  });

  it('says in 2 days on Friday January 1, 2027 in Toronto, including late afternoon', () => {
    const afternoon = new Date('2027-01-01T15:30:00-05:00');
    expect(datingSundayCalendarDays(afternoon)).toBe(2);
    expect(datingSundayCountdown(afternoon).label).toBe(
      'That is in 2 days. Peak season runs through Valentine\'s Day.'
    );
    expect(datingSundayCountdown(afternoon).phase).toBe('upcoming');

    const lateEvening = new Date('2027-01-01T21:30:00-05:00');
    expect(datingSundayCalendarDays(lateEvening)).toBe(2);
    expect(datingSundayCountdown(lateEvening).label).toContain('in 2 days');
  });

  it('says tomorrow on Saturday January 2, 2027 in Toronto', () => {
    const morning = new Date('2027-01-02T09:00:00-05:00');
    expect(datingSundayCalendarDays(morning)).toBe(1);
    expect(datingSundayCountdown(morning).label).toBe(
      'That is tomorrow. Do the 20-minute reset tonight.'
    );
    expect(datingSundayCountdown(new Date('2027-01-02T23:59:59-05:00')).phase).toBe('upcoming');
  });

  it('says today all day on Sunday January 3, 2027 in Toronto, including before 9 p.m.', () => {
    const morning = new Date('2027-01-03T08:00:00-05:00');
    const afternoon = new Date('2027-01-03T15:30:00-05:00');
    const evening = new Date('2027-01-03T20:59:59-05:00');
    const night = new Date('2027-01-03T23:59:59.999-05:00');
    [morning, afternoon, evening, night].forEach(now => {
      expect(datingSundayCalendarDays(now)).toBe(0);
      expect(datingSundayCountdown(now).phase).toBe('today');
      expect(datingSundayCountdown(now).label).toBe(
        'That is today. Peak time is tonight, around 7-9 p.m.'
      );
      expect(isDatingSundayCountdownVisible(now)).toBe(true);
    });
  });

  it('hides the countdown from January 4, 2027 ET through Valentine\'s Day', () => {
    const hideAt = new Date('2027-01-04T00:00:00-05:00');
    const laterJan = new Date('2027-01-10T12:00:00-05:00');
    const valentines = new Date('2027-02-14T18:00:00-05:00');
    [hideAt, laterJan, valentines].forEach(now => {
      expect(datingSundayCountdown(now).phase).toBe('past');
      expect(isDatingSundayCountdownVisible(now)).toBe(false);
      expect(datingSundayCountdown(now).label).toContain('Dating Sunday was January 3');
      expect(datingSundayCountdown(now).label).not.toContain('today');
      expect(datingSundayCountdown(now).label).not.toContain('tomorrow');
    });
  });

  it('does not treat a UTC evening on January 1 as already January 2 in Toronto', () => {
    // 8:30 p.m. UTC on Jan 1 is 3:30 p.m. in Toronto: still 2 calendar days out.
    const now = new Date('2027-01-01T20:30:00Z');
    expect(torontoCalendarYmd(now)).toBe('2027-01-01');
    expect(datingSundayCountdown(now).label).toContain('in 2 days');
  });
});
