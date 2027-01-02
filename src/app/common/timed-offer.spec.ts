import {
  formatCountdown,
  hasDiscountedPrice,
  isOfferActive,
  isOfferExpired,
  offerRemainingMs
} from './timed-offer';
import {PaymentPageData} from '../models/PaymentPageData';
import {ProductPrice} from '../models/ProductPrice';

function data(overrides: Partial<PaymentPageData>): PaymentPageData {
  const d = new PaymentPageData();
  d.offerActive = false;
  d.offerExpiresAtEpochMs = null;
  d.offerServerNowEpochMs = null;
  d.offerDiscountPercent = 10;
  Object.assign(d, overrides);
  return d;
}

describe('timed offer countdown', () => {
  const serverNow = 1800000000000;
  const expiry = serverNow + 30 * 60 * 1000;

  it('counts down from the server expiry, not the client clock', () => {
    const d = data({offerActive: true, offerExpiresAtEpochMs: expiry, offerServerNowEpochMs: serverNow});
    // Client clock is an hour fast; only elapsed time since receipt counts.
    const receivedAt = serverNow + 60 * 60 * 1000;
    expect(offerRemainingMs(d, receivedAt, receivedAt)).toBe(30 * 60 * 1000);
    expect(offerRemainingMs(d, receivedAt + 61000, receivedAt)).toBe(30 * 60 * 1000 - 61000);
    // Client clock an hour slow: same result.
    const slowReceivedAt = serverNow - 60 * 60 * 1000;
    expect(offerRemainingMs(d, slowReceivedAt + 61000, slowReceivedAt)).toBe(30 * 60 * 1000 - 61000);
  });

  it('never goes negative and is 0 without a usable expiry', () => {
    const d = data({offerActive: true, offerExpiresAtEpochMs: expiry, offerServerNowEpochMs: serverNow});
    expect(offerRemainingMs(d, 10000000, 0)).toBe(0);
    expect(offerRemainingMs(data({}), 1000, 0)).toBe(0);
    expect(offerRemainingMs(null, 1000, 0)).toBe(0);
  });

  it('is active only while the API says so and time remains', () => {
    const active = data({offerActive: true, offerExpiresAtEpochMs: expiry, offerServerNowEpochMs: serverNow});
    expect(isOfferActive(active, 1000)).toBe(true);
    expect(isOfferActive(active, 0)).toBe(false);
    const inactive = data({offerActive: false, offerExpiresAtEpochMs: expiry, offerServerNowEpochMs: serverNow});
    expect(isOfferActive(inactive, 1000)).toBe(false);
    expect(isOfferActive(null, 1000)).toBe(false);
  });

  it('tells an ended offer apart from no offer at all', () => {
    // Expired before the page loaded: expiry in the past vs server now.
    const ended = data({offerActive: false, offerExpiresAtEpochMs: serverNow - 1000, offerServerNowEpochMs: serverNow});
    expect(isOfferExpired(ended, 0, false)).toBe(true);
    // Was live on load, countdown hit zero on this page.
    const wasLive = data({offerActive: true, offerExpiresAtEpochMs: expiry, offerServerNowEpochMs: serverNow});
    expect(isOfferExpired(wasLive, 0, true)).toBe(true);
    expect(isOfferExpired(wasLive, 5000, true)).toBe(false);
    // Never offered: no expiry sent.
    expect(isOfferExpired(data({}), 0, false)).toBe(false);
    // Inactive but expiry still in the future is not "expired" copy.
    const future = data({offerActive: false, offerExpiresAtEpochMs: expiry, offerServerNowEpochMs: serverNow});
    expect(isOfferExpired(future, 1000, false)).toBe(false);
  });

  it('formats mm:ss', () => {
    expect(formatCountdown(30 * 60 * 1000)).toBe('30:00');
    expect(formatCountdown(29 * 60 * 1000 + 7000)).toBe('29:07');
    expect(formatCountdown(59000)).toBe('0:59');
    expect(formatCountdown(0)).toBe('0:00');
    expect(formatCountdown(-5000)).toBe('0:00');
  });

  it('only treats a real discounted price as offer pricing', () => {
    const p = new ProductPrice();
    p.price = 49.99;
    p.discountedPrice = 44.99;
    expect(hasDiscountedPrice(p)).toBe(true);
    p.discountedPrice = null;
    expect(hasDiscountedPrice(p)).toBe(false);
    p.discountedPrice = 0;
    expect(hasDiscountedPrice(p)).toBe(false);
    expect(hasDiscountedPrice(null)).toBe(false);
  });
});
