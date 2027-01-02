import {PaymentPageData} from '../models/PaymentPageData';
import {ProductPrice} from '../models/ProductPrice';

/**
 * Timed first-period offer (Joey approved 2027-01-01): an additional 10%
 * off the first period of any plan, for a real 30 minutes from when the
 * API first serves it to this user. The API owns the clock and the
 * prices: it sends offerActive, the server expiry / server-now epoch ms,
 * the discount percent, and a per-product discountedPrice (null unless
 * the offer is active). The client never invents a deadline, never
 * resets one, and never computes a discounted price itself.
 *
 * Coordinate assumption (documented in the PR): once the offer has
 * expired the API keeps sending offerExpiresAtEpochMs (in the past) with
 * offerActive=false, so the client can tell "offer ended" apart from
 * "no offer was ever made" (expiresAt absent/null). If the API instead
 * nulls expiresAt after expiry, the page simply falls back to the
 * regular no-offer copy and regular prices, which is still honest.
 */

/** Fixed analytics label for this offer; never user input. */
export const TIMED_OFFER_LABEL = 'offer_10pct_30min';

/**
 * Milliseconds left on the offer, skew-safe: the remaining time the
 * server reported (expiry - serverNow) minus the client time elapsed
 * since the response arrived. The client's wall clock never enters the
 * deadline itself, so a fast/slow device clock cannot extend or cut
 * the offer. Returns 0 when there is no usable expiry.
 */
export function offerRemainingMs(
    data: PaymentPageData,
    clientNowMs: number,
    clientReceivedAtMs: number
): number {
    if (!data || data.offerExpiresAtEpochMs == null || data.offerServerNowEpochMs == null) {
        return 0;
    }
    const serverRemaining = data.offerExpiresAtEpochMs - data.offerServerNowEpochMs;
    const receivedAt = clientReceivedAtMs == null ? clientNowMs : clientReceivedAtMs;
    const elapsed = Math.max(0, clientNowMs - receivedAt);
    return Math.max(0, serverRemaining - elapsed);
}

/** The offer is live only while the API said so AND time remains. */
export function isOfferActive(data: PaymentPageData, remainingMs: number): boolean {
    return !!(data && data.offerActive && remainingMs > 0);
}

/**
 * An offer existed and is over: the API sent an expiry that has passed
 * (or was active when the page loaded and the countdown reached zero).
 * Distinct from "no offer" so the page can say the offer ended instead
 * of silently pretending it never happened.
 */
export function isOfferExpired(
    data: PaymentPageData,
    remainingMs: number,
    wasActiveOnLoad: boolean
): boolean {
    if (!data || isOfferActive(data, remainingMs)) {
        return false;
    }
    if (wasActiveOnLoad && remainingMs <= 0) {
        return true;
    }
    return data.offerExpiresAtEpochMs != null
        && data.offerServerNowEpochMs != null
        && data.offerExpiresAtEpochMs <= data.offerServerNowEpochMs;
}

/** mm:ss for the countdown; rounds up so 29:59.2 still reads 30:00... */
export function formatCountdown(remainingMs: number): string {
    const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes + ':' + (seconds < 10 ? '0' : '') + seconds;
}

/** A product only gets offer pricing when the API sent a discounted price. */
export function hasDiscountedPrice(product: ProductPrice): boolean {
    return !!(product && product.discountedPrice != null
        && isFinite(product.discountedPrice) && product.discountedPrice > 0);
}
