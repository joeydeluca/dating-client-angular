import {ProductPrice} from './ProductPrice';

export class PaymentPageData {
    productPrices: ProductPrice[];
    paypalPurchaseUrl: string;
    paypalNotifyUrl: string;
    paypalCancelUrl: string;
    paypalReturnUrl: string;
    paypalUnsubscribeUrl: string;
    paypalBusinessName: string;
    /**
     * Timed first-period offer (10% off, 30 minutes, API-owned clock).
     * offerExpiresAtEpochMs / offerServerNowEpochMs are server epoch ms;
     * expiresAt stays set (in the past) after expiry so the client can
     * show "offer ended" instead of regular copy. All null/false when
     * no offer has ever been made for this user.
     */
    offerActive: boolean;
    offerExpiresAtEpochMs: number;
    offerServerNowEpochMs: number;
    offerDiscountPercent: number;
}
