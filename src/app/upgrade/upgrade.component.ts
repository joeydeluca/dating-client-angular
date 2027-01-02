import {Component, OnDestroy, OnInit} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {SharedService} from '../services/shared.service';
import {AuthService} from '../services/auth.service';
import {PaymentService} from '../services/payment.service';
import {PaymentPageData} from '../models/PaymentPageData';
import {MatSnackBar} from '@angular/material/snack-bar';
import {AnalyticsService} from '../services/analytics.service';
import {ProductPrice} from '../models/ProductPrice';
import {PAYWALL_V2_ENABLED, PaywallTrigger, formatMoney, planBadge} from '../common/paywall';
import {
    TIMED_OFFER_LABEL,
    formatCountdown,
    hasDiscountedPrice,
    isOfferActive,
    isOfferExpired,
    offerRemainingMs
} from '../common/timed-offer';


@Component({
  selector: 'upgrade',
  templateUrl: './upgrade.component.html',
  styleUrls: ['./upgrade.component.css']
})
export class UpgradeComponent implements OnInit, OnDestroy {
    paymentPageData: PaymentPageData;
    loading = true;
    userId: number;
    features: string[] = ['Continue conversations after your free intro', 'Who\'s viewed your profile', 'Rank higher in search results', 'AI Profile Fix + first-message help'];

    /** Phase 2 contextual paywall; all new UI is behind this flag. */
    paywallV2 = PAYWALL_V2_ENABLED;
    trigger: PaywallTrigger = 'upgrade_page';
    conversationWith: string;

    /**
     * Timed first-period offer state. The deadline is the API's
     * (offerExpiresAtEpochMs vs offerServerNowEpochMs); the client only
     * subtracts time elapsed since the response arrived, so device
     * clock skew cannot move it. There is no reset: at zero the offer
     * is over and every template binding falls back to regular prices,
     * which also drops the PayPal a1/p1/t1 trial fields from the form.
     */
    offerRemainingMs = 0;
    private offerReceivedAtMs: number;
    private offerWasActiveOnLoad = false;
    private offerTimer: any;

    constructor(
        private authService: AuthService,
        private paymentService: PaymentService,
        private snackBar: MatSnackBar,
        private route: ActivatedRoute,
        private analytics: AnalyticsService) {
        this.userId = this.authService.getAuthContext().userId;
    }

    get heading(): string {
        if (this.paywallV2 && this.conversationWith) {
            return 'Continue your conversation with ' + this.conversationWith;
        }
        if (this.paywallV2 && this.trigger === 'profile_views') {
            return 'See who\'s viewed your profile';
        }
        if (this.trigger === 'ai_profile') return 'Unlock your full AI Profile Fix ✨';
        return 'Upgrade your membership';
    }

    badgeFor(product: ProductPrice): string {
        return this.paywallV2 ? planBadge(product.durationMonths) : null;
    }

    /** Offer live right now: API said active and the countdown has time left. */
    get offerActive(): boolean {
        // Gated with the paywall v2 card UI so banner, prices, terms and
        // the PayPal trial fields always switch together, never half-on.
        return this.paywallV2 && isOfferActive(this.paymentPageData, this.offerRemainingMs);
    }

    /** An offer existed and ended (on this page, or before it loaded). */
    get offerExpired(): boolean {
        return isOfferExpired(this.paymentPageData, this.offerRemainingMs, this.offerWasActiveOnLoad);
    }

    get offerDiscountPercent(): number {
        const pct = this.paymentPageData && this.paymentPageData.offerDiscountPercent;
        return pct != null && isFinite(pct) && pct > 0 ? pct : 10;
    }

    get countdownLabel(): string {
        return formatCountdown(this.offerRemainingMs);
    }

    /** Offer pricing applies to a card only with a real discounted price. */
    offerActiveFor(product: ProductPrice): boolean {
        return this.offerActive && hasDiscountedPrice(product);
    }

    /** Price charged for the first period (discounted while offer is live). */
    firstPeriodPrice(product: ProductPrice): number {
        return this.offerActiveFor(product) ? product.discountedPrice : product.price;
    }

    perMonth(product: ProductPrice): string {
        return formatMoney(this.firstPeriodPrice(product) / product.durationMonths);
    }

    regularPerMonth(product: ProductPrice): string {
        return formatMoney(product.price / product.durationMonths);
    }

    totalPrice(product: ProductPrice): string {
        return formatMoney(product.price);
    }

    firstPeriodTotal(product: ProductPrice): string {
        return formatMoney(this.firstPeriodPrice(product));
    }

    /** PayPal a1 value: discounted first-period price, always 2dp. */
    discountedPriceValue(product: ProductPrice): string {
        return Number(product.discountedPrice).toFixed(2);
    }

    periodLabel(product: ProductPrice): string {
        return product.durationMonths === 1
            ? 'month'
            : product.durationMonths + ' months';
    }

    renewalTerms(product: ProductPrice): string {
        const period = product.durationMonths === 1
            ? 'every month'
            : 'every ' + product.durationMonths + ' months';
        if (this.offerActiveFor(product)) {
            return formatMoney(product.discountedPrice) + ' USD for your first '
                + this.periodLabel(product) + ', then ' + formatMoney(product.price)
                + ' USD ' + period
                + '. Renews automatically until you cancel; cancel anytime and '
                + 'keep access until the end of your paid period.';
        }
        return formatMoney(product.price) + ' USD billed ' + period
            + '. Renews automatically until you cancel; cancel anytime and '
            + 'keep access until the end of your paid period.';
    }

    onCheckout(product: ProductPrice) {
        // Recompute at click time: if the countdown hit zero a moment
        // ago, this is a regular checkout in GA and in the form alike.
        this.refreshOfferRemaining();
        const offer = this.offerActiveFor(product) ? TIMED_OFFER_LABEL : undefined;
        const value = this.offerActiveFor(product) ? product.discountedPrice : undefined;
        this.analytics.checkoutStarted(this.trigger, product, offer, value);
        this.analytics.beginCheckout(product, this.trigger, offer, value);
    }

    private refreshOfferRemaining() {
        this.offerRemainingMs = offerRemainingMs(
            this.paymentPageData, Date.now(), this.offerReceivedAtMs);
    }

    private startOfferCountdown() {
        this.stopOfferCountdown();
        this.refreshOfferRemaining();
        this.offerWasActiveOnLoad = this.offerActive;
        if (!this.offerActive) {
            return;
        }
        this.offerTimer = setInterval(() => {
            this.refreshOfferRemaining();
            if (this.offerRemainingMs <= 0) {
                // Offer over. Template bindings revert to regular
                // prices and drop a1/p1/t1 on their own; the banner
                // switches to the ended copy. No reset, ever.
                this.stopOfferCountdown();
            }
        }, 1000);
    }

    private stopOfferCountdown() {
        if (this.offerTimer) {
            clearInterval(this.offerTimer);
            this.offerTimer = null;
        }
    }

    ngOnDestroy() {
        this.stopOfferCountdown();
    }

    ngOnInit() {
        const params = this.route.snapshot.queryParamMap;
        const trigger = params.get('trigger');
        const known: PaywallTrigger[] = [
            'message_limit', 'message_send', 'profile_views',
            'paid_feature', 'upgrade_page', 'landing_pricing', 'ai_profile'
        ];
        if (known.indexOf(trigger as PaywallTrigger) >= 0) {
            this.trigger = trigger as PaywallTrigger;
        }
        this.conversationWith = params.get('with') || null;
        this.analytics.paywallViewed(this.trigger);

        this.loading = true;
        SharedService.showLoader.next(true);
        this.paymentService.getPaymentPageData()
        .subscribe(
            (result) => {
                if (this.paywallV2) {
                    // Shortest first so the proposed 1/3/6/12 tiers read
                    // left-to-right; prices themselves always come from
                    // the API, never from client constants.
                    result.productPrices.sort((a, b) => a.durationMonths - b.durationMonths);
                } else {
                    result.productPrices.sort((a, b) => {
                        if (a.positionWeight < b.positionWeight) { return 1; } else if (a.positionWeight > b.positionWeight) { return -1; } else { return 0; }
                    });
                }
                this.paymentPageData = result;
                this.offerReceivedAtMs = Date.now();
                this.startOfferCountdown();
                this.loading = false;
                SharedService.showLoader.next(false);
            },
            (error) => {
                this.loading = false;
                SharedService.showLoader.next(false);
                console.log(error);
                this.snackBar.open('Error loading payment data', null, {
                    duration: 4000,
                    panelClass: ['bg-danger', 'snackbar']
            });
            }
        );
    }
}
