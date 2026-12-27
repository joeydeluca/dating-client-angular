import {Component, OnInit} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {SharedService} from '../services/shared.service';
import {AuthService} from '../services/auth.service';
import {PaymentService} from '../services/payment.service';
import {PaymentPageData} from '../models/PaymentPageData';
import {MatSnackBar} from '@angular/material/snack-bar';
import {AnalyticsService} from '../services/analytics.service';
import {ProductPrice} from '../models/ProductPrice';
import {PAYWALL_V2_ENABLED, PaywallTrigger, formatMoney, planBadge} from '../common/paywall';


@Component({
  selector: 'upgrade',
  templateUrl: './upgrade.component.html',
  styleUrls: ['./upgrade.component.css']
})
export class UpgradeComponent implements OnInit {
    paymentPageData: PaymentPageData;
    loading = true;
    userId: number;
    features: string[] = ['Continue conversations after your free intro', 'Who\'s viewed your profile', 'Rank higher in search results', 'AI Profile Fix + first-message help'];

    /** Phase 2 contextual paywall; all new UI is behind this flag. */
    paywallV2 = PAYWALL_V2_ENABLED;
    trigger: PaywallTrigger = 'upgrade_page';
    conversationWith: string;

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

    perMonth(product: ProductPrice): string {
        return formatMoney(product.price / product.durationMonths);
    }

    totalPrice(product: ProductPrice): string {
        return formatMoney(product.price);
    }

    renewalTerms(product: ProductPrice): string {
        const period = product.durationMonths === 1
            ? 'every month'
            : 'every ' + product.durationMonths + ' months';
        return formatMoney(product.price) + ' USD billed ' + period
            + '. Renews automatically until you cancel; cancel anytime and '
            + 'keep access until the end of your paid period.';
    }

    onCheckout(product: ProductPrice) {
        this.analytics.checkoutStarted(this.trigger, product);
        this.analytics.beginCheckout(product, this.trigger);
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
