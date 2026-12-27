import {Injectable} from '@angular/core';
import {ProductPrice} from '../models/ProductPrice';

declare let gtag: Function;

/**
 * GA4 event instrumentation (Phase 0).
 * Uses the gtag.js tag already loaded in index.html (G-EEL1578QMR).
 * All calls are guarded: if gtag is blocked/absent, this is a no-op.
 * Every event carries `variant` from localStorage 'exp_variant' when set,
 * so experiment splits can be read in GA4 without a new vendor.
 */
@Injectable()
export class AnalyticsService {
    private static readonly CHECKOUT_KEY = 'pending_checkout';

    private track(event: string, params: {[key: string]: any} = {}): void {
        try {
            if (typeof gtag !== 'function') {
                return;
            }
            const variant = localStorage.getItem('exp_variant');
            if (variant) {
                params['variant'] = variant;
            }
            gtag('event', event, params);
        } catch (e) {
            // Analytics must never break the funnel.
        }
    }

    signUp(method: string = 'email'): void {
        this.track('sign_up', {method});
    }

    /** Landing CTA click; `location` is a fixed label, never user input. */
    ctaClick(location: string): void {
        this.track('cta_click', {location});
    }

    pricingView(): void {
        this.track('pricing_view', {});
    }

    /**
     * Phase 2 paywall shown; `trigger` is a fixed label from
     * common/paywall.ts (message_limit, upgrade_page, ...), never user input.
     */
    paywallViewed(trigger: string): void {
        this.track('paywall_viewed', {trigger: trigger || 'upgrade_page'});
    }

    /** Phase 2 checkout started from a paywall surface, by trigger. */
    checkoutStarted(trigger: string, product?: ProductPrice): void {
        const src = trigger || this.attribution() || 'upgrade_page';
        try{localStorage.setItem('paywall_attribution',src);}catch(e){}
        const params: {[key: string]: any} = {trigger: src, source: src};
        if (product) {
            params['currency'] = product.currency;
            params['value'] = product.price;
            params['plan_months'] = product.durationMonths;
        }
        this.track('checkout_started', params);
    }

    schmuckFix(event:string,params:any={}):void{this.track(event,params);}
    aiProfileViewed(): void { this.track('ai_profile_viewed', {}); }
    aiProfileGenerated(kind:string): void { this.track('ai_profile_generated', {kind}); }
    aiProfilePaywall(source?:string): void { this.track('ai_profile_paywall', {trigger:'ai_profile', source:source||'ai_profile_page'}); }
    aiEmbedViewed(source:string): void { this.track('ai_embed_viewed', {source}); }
    aiEmbedClicked(source:string): void { this.track('ai_embed_clicked', {source}); }
    emailOptInPromptViewed(): void { this.track('email_optin_prompt_viewed', {source: 'popup'}); }
    emailOptInAccepted(source: string): void { this.track('email_optin_accepted', {source}); }
    emailOptInDeclined(): void { this.track('email_optin_declined', {source: 'popup'}); }

    joinStart(): void {
        this.track('join_start', {});
    }

    /** Onboarding step viewed; `step` is a fixed label (basics/photo/prompts), never user input. */
    joinStep(step: string): void {
        this.track('join_step', {step});
    }

    /** Basics submitted and profile became COMPLETE/searchable. */
    profileComplete(): void {
        this.track('profile_complete', {});
    }

    photoUpload(): void {
        this.track('photo_upload', {});
    }

    /**
     * First favorite/flirt/message attempt, fired once per user
     * (localStorage flag keyed by user id). `action` is a fixed label.
     */
    firstAction(action: string): void {
        try {
            let userId = 'anon';
            const raw = localStorage.getItem('authContext');
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && parsed.userId != null) {
                    userId = String(parsed.userId);
                }
            }
            const key = 'first_action_done_' + userId;
            if (localStorage.getItem(key)) {
                return;
            }
            localStorage.setItem(key, '1');
        } catch (e) {
            // If storage is unavailable, still record the attempt.
        }
        this.track('first_action', {action_type: action});
    }

    attribution(): string { try{return localStorage.getItem('paywall_attribution')||'';}catch(e){return '';} }
    setAttribution(src:string): void { try{localStorage.setItem('paywall_attribution',src);}catch(e){} }
    beginCheckout(product: ProductPrice, source?: string): void {
        if (!product) {
            return;
        }
        // Stash for the purchase event on /verify-payment (PayPal round-trip).
        try {
            sessionStorage.setItem(AnalyticsService.CHECKOUT_KEY, JSON.stringify({
                id: product.id,
                price: product.price,
                currency: product.currency,
                durationText: product.durationText, source: source||this.attribution()||'upgrade_page'
            }));
        } catch (e) {}
        this.track('begin_checkout', {
            source: source||this.attribution()||'upgrade_page', trigger: source||this.attribution()||'upgrade_page',
            currency: product.currency,
            value: product.price,
            items: [{
                item_id: String(product.id),
                item_name: product.durationText + ' Membership',
                price: product.price,
                quantity: 1
            }]
        });
    }

    purchase(): void {
        let pending: any = null;
        try {
            const raw = sessionStorage.getItem(AnalyticsService.CHECKOUT_KEY);
            if (raw) {
                pending = JSON.parse(raw);
                sessionStorage.removeItem(AnalyticsService.CHECKOUT_KEY);
            }
        } catch (e) {}
        const params: {[key: string]: any} = {
            // No PayPal txn id is exposed to the client; timestamp+product
            // is the best available dedupe key. Server-side purchase
            // tracking (IPN -> GA4 MP) is the Phase 2 upgrade.
            transaction_id: 'web-' + Date.now()
        };
        const src=(pending&&pending.source)||this.attribution(); if(src){params['source']=src;params['trigger']=src; try{localStorage.removeItem('paywall_attribution');}catch(e){}}
        if (pending) {
            params['currency'] = pending.currency;
            params['value'] = pending.price;
            params['items'] = [{
                item_id: String(pending.id),
                item_name: pending.durationText + ' Membership',
                price: pending.price,
                quantity: 1
            }];
        }
        this.track('purchase', params);
    }
}
