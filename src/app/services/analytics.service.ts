import {Injectable} from '@angular/core';
import {ProductPrice} from '../models/ProductPrice';
import {isGaExcluded} from '../common/ga-exclusion';
import {sanitizeGaEventParams} from '../common/ga-event-params';

declare let gtag: Function;

/**
 * GA4 event instrumentation (Phase 0).
 * Uses the gtag.js tag already loaded in index.html (G-EEL1578QMR).
 * All calls are guarded: if gtag is blocked/absent, this is a no-op.
 * Every event carries `variant` from localStorage 'exp_variant' when set,
 * so experiment splits can be read in GA4 without a new vendor.
 *
 * Shared free-tool funnel tracking for personality_quiz and photo_roast.
 * Event names stay the same across tools; `feature` identifies the tool.
 * Acquisition is first-touch and stored without personal information.
 * Checkout / CTA labels use `entry_point`, never GA4's reserved `source`.
 */
export interface AcquisitionSnapshot {
    acquisition_source: string;
    acquisition_medium: string;
    acquisition_campaign: string;
    acquisition_channel: string;
    referrer: string;
}

@Injectable()
export class AnalyticsService {
    private static readonly CHECKOUT_KEY = 'pending_checkout';
    private static readonly FIRST_KEY = 'us_acq_first';
    private static readonly FEATURE_KEY = 'us_acq_feature';
    private static readonly GA_IDS_KEY = 'us_ga_ids';
    private static readonly GA_MEASUREMENT_ID = 'G-EEL1578QMR';
    private static readonly SEARCH_HOSTS = ['google.', 'bing.', 'yahoo.', 'duckduckgo.', 'baidu.', 'yandex.'];
    private static readonly SOCIAL_HOSTS = ['facebook.', 'instagram.', 'twitter.', 't.co', 'x.com', 'tiktok.', 'reddit.', 'linkedin.', 'pinterest.', 'youtube.', 'snapchat.'];

    /** Internal QA/Muse browsers (?ga_off=1) send nothing to GA. */
    gaExcluded(): boolean {
        try {
            return (typeof window !== 'undefined' && (window as any).__gaOff === true)
                || isGaExcluded();
        } catch (e) {
            return false;
        }
    }

    private track(event: string, params: {[key: string]: any} = {}, beacon: boolean = false): void {
        try {
            if (this.gaExcluded() || typeof gtag !== 'function') {
                return;
            }
            const variant = localStorage.getItem('exp_variant');
            if (variant) {
                params['variant'] = variant;
            }
            // Join links leave the page immediately. Beacon keeps the event
            // from being dropped when the browser unloads the current page.
            if (beacon) {
                params['transport_type'] = 'beacon';
            }
            // Drop reserved GA4 attribution keys (source/medium/campaign/...)
            // so checkout labels cannot overwrite the visitor's real UTMs.
            gtag('event', event, sanitizeGaEventParams(params));
        } catch (e) {
            // Analytics must never break the funnel.
        }
    }

    /** Record first-touch acquisition once. Safe to call on every page. */
    captureAcquisition(): void {
        if (this.gaExcluded()) { return; }
        this.primeGaIds();
        try {
            const current = this.readCurrentAcquisition();
            if (!this.readJson(AnalyticsService.FIRST_KEY)) {
                this.writeJson(AnalyticsService.FIRST_KEY, current);
            }
        } catch (e) {}
    }

    /** Record how the visitor entered a free tool. Share/UTM visits replace the tool entry, not first touch. */
    captureFeatureEntry(feature: string): void {
        this.captureAcquisition();
        try {
            const current: any = this.readCurrentAcquisition();
            const stored = this.readJson(AnalyticsService.FEATURE_KEY);
            const incoming = current.acquisition_channel !== 'direct' && current.acquisition_channel !== 'internal';
            if (!stored || stored.feature !== feature || incoming) {
                current.feature = feature;
                this.writeJson(AnalyticsService.FEATURE_KEY, current);
            }
        } catch (e) {}
    }

    featureParams(feature: string, extra: {[key: string]: any} = {}): {[key: string]: any} {
        const first = this.readJson(AnalyticsService.FIRST_KEY) || this.readCurrentAcquisition();
        const entry = this.readJson(AnalyticsService.FEATURE_KEY);
        const active = (entry && (!feature || entry.feature === feature)) ? entry : first;
        const params: {[key: string]: any} = {
            feature: feature || (entry && entry.feature) || '',
            acquisition_source: active.acquisition_source || '(direct)',
            acquisition_medium: active.acquisition_medium || '(none)',
            acquisition_campaign: active.acquisition_campaign || '(none)',
            acquisition_channel: active.acquisition_channel || 'direct',
            referrer: active.referrer || '',
            first_acquisition_source: first.acquisition_source || '(direct)',
            first_acquisition_medium: first.acquisition_medium || '(none)',
            first_acquisition_campaign: first.acquisition_campaign || '(none)',
            first_acquisition_channel: first.acquisition_channel || 'direct'
        };
        Object.keys(extra || {}).forEach(key => { params[key] = extra[key]; });
        return params;
    }

    featureLanding(feature: string, extra: {[key: string]: any} = {}): void {
        this.captureFeatureEntry(feature);
        this.track('feature_landing', this.featureParams(feature, extra));
    }

    featureStart(feature: string, extra: {[key: string]: any} = {}): void {
        this.track('feature_start', this.featureParams(feature, extra));
    }

    featureComplete(feature: string, extra: {[key: string]: any} = {}): void {
        this.track('feature_complete', this.featureParams(feature, extra));
    }

    featureShare(feature: string, method: string, extra: {[key: string]: any} = {}): void {
        const params = this.featureParams(feature, extra);
        params['share_method'] = method;
        this.track('feature_share', params);
    }

    featureSignupClick(feature: string, extra: {[key: string]: any} = {}): void {
        this.captureFeatureEntry(feature);
        this.track('feature_signup_click', this.featureParams(feature, extra), true);
    }

    storedFeature(): string {
        const entry = this.readJson(AnalyticsService.FEATURE_KEY);
        return (entry && entry.feature) || '';
    }

    signUp(method: string = 'email'): void {
        this.captureAcquisition();
        const feature = this.storedFeature();
        const params = this.featureParams(feature || '', {method});
        if (!feature) { delete params['feature']; }
        this.track('sign_up', params);
    }

    /**
     * Cache real GA client_id/session_id early (page load, paywall view)
     * so checkout never waits on a gtag callback before PayPal redirect.
     * Server purchase event uses these to stitch to this session.
     */
    primeGaIds(done?: () => void): void {
        if (this.gaExcluded()) { if (done) { done(); } return; }
        try {
            const cached = this.cachedGaIds();
            // _ga cookie fallback for client_id: GA1.1.<id>.<ts>
            if (!cached.client_id && typeof document !== 'undefined') {
                const m = document.cookie.match(/(?:^|;\s*)_ga=GA\d+\.\d+\.([0-9]+\.[0-9]+)/);
                if (m) { cached.client_id = m[1]; this.writeJson(AnalyticsService.GA_IDS_KEY, cached); }
            }
            if (typeof gtag !== 'function') { if (done) { done(); } return; }
            let pending = 2;
            const finish = () => { if (--pending <= 0 && done) { done(); } };
            gtag('get', AnalyticsService.GA_MEASUREMENT_ID, 'client_id', (v: any) => {
                if (v) { const c = this.cachedGaIds(); c.client_id = String(v); this.writeJson(AnalyticsService.GA_IDS_KEY, c); }
                finish();
            });
            gtag('get', AnalyticsService.GA_MEASUREMENT_ID, 'session_id', (v: any) => {
                if (v) { const c = this.cachedGaIds(); c.session_id = String(v); this.writeJson(AnalyticsService.GA_IDS_KEY, c); }
                finish();
            });
            // Never let a missing callback stall attribution posting.
            if (done) { setTimeout(() => { if (pending > 0) { pending = 0; done(); } }, 800); }
        } catch (e) { if (done) { done(); } }
    }

    cachedGaIds(): {client_id?: string, session_id?: string} {
        return this.readJson(AnalyticsService.GA_IDS_KEY) || {};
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
        this.primeGaIds();
        this.track('paywall_viewed', {trigger: trigger || 'upgrade_page'});
        // Store trigger + GA ids server-side now, not only at begin_checkout.
        this.postAttribution(trigger || 'upgrade_page');
    }

    /**
     * Phase 2 checkout started from a paywall surface, by trigger.
     * `offer` is a fixed label (e.g. 'offer_10pct_30min') set only while
     * a timed offer is live; `valueOverride` is the price actually being
     * charged for the first period in that case, so GA value matches
     * what PayPal will take. Both omitted on a regular checkout.
     */
    checkoutStarted(trigger: string, product?: ProductPrice, offer?: string, valueOverride?: number): void {
        const src = trigger || this.attribution() || 'upgrade_page';
        try{localStorage.setItem('paywall_attribution',src);}catch(e){}
        const params: {[key: string]: any} = {trigger: src, entry_point: src};
        if (product) {
            params['currency'] = product.currency;
            params['value'] = valueOverride != null ? valueOverride : product.price;
            params['plan_months'] = product.durationMonths;
        }
        if (offer) {
            params['offer'] = offer;
        }
        this.attachStoredFeature(params);
        this.primeGaIds();
        this.postAttribution(src);
        // Form submits to PayPal immediately; beacon survives unload.
        this.track('checkout_started', params, true);
    }

    schmuckFix(event:string,params:any={}):void{this.track(event,params,event==='begin_checkout');}
    aiProfileViewed(): void { this.track('ai_profile_viewed', {}); }
    aiProfileGenerated(kind:string): void { this.track('ai_profile_generated', {kind}); }
    aiProfilePaywall(source?:string): void { this.track('ai_profile_paywall', {trigger:'ai_profile', entry_point:source||'ai_profile_page'}); }
    aiEmbedViewed(source:string): void { this.track('ai_embed_viewed', {entry_point: source}); }
    aiEmbedClicked(source:string): void { this.track('ai_embed_clicked', {entry_point: source}); }
    emailOptInPromptViewed(): void { this.track('email_optin_prompt_viewed', {entry_point: 'popup'}); }
    emailOptInAccepted(source: string): void { this.track('email_optin_accepted', {entry_point: source}); }
    emailOptInDeclined(): void { this.track('email_optin_declined', {entry_point: 'popup'}); }

    joinStart(): void {
        const feature = this.storedFeature();
        this.track('join_start', feature ? this.featureParams(feature) : {});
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
    /**
     * `offer` / `valueOverride`: while a timed offer is live the caller
     * passes the fixed offer label and the discounted first-period
     * price, so begin_checkout value, the item price, and the session
     * stash all carry what PayPal will actually charge first.
     */
    beginCheckout(product: ProductPrice, source?: string, offer?: string, valueOverride?: number): void {
        if (!product) {
            return;
        }
        const chargedPrice = valueOverride != null ? valueOverride : product.price;
        // Stash for the purchase event on /verify-payment (PayPal round-trip).
        try {
            sessionStorage.setItem(AnalyticsService.CHECKOUT_KEY, JSON.stringify({
                id: product.id,
                price: chargedPrice,
                currency: product.currency,
                durationText: product.durationText, source: source||this.attribution()||'upgrade_page',
                offer: offer || null
            }));
        } catch (e) {}
        const checkoutParams: {[key: string]: any} = {
            entry_point: source||this.attribution()||'upgrade_page', trigger: source||this.attribution()||'upgrade_page',
            currency: product.currency,
            value: chargedPrice,
            items: [{
                item_id: String(product.id),
                item_name: product.durationText + ' Membership',
                price: chargedPrice,
                quantity: 1
            }]
        };
        if (offer) {
            checkoutParams['offer'] = offer;
        }
        this.attachStoredFeature(checkoutParams);
        this.primeGaIds();
        this.postAttribution(checkoutParams['trigger']);
        // Form submits to PayPal immediately; beacon survives unload.
        this.track('begin_checkout', checkoutParams, true);
    }

    purchase(): void {
        // Purchase is now tracked SERVER-SIDE from the PayPal IPN
        // (GaPurchaseTracker -> GA4 Measurement Protocol, deduped by
        // real txn_id). Firing here too would double-count with a
        // different transaction_id, and this path missed buyers who
        // never returned from PayPal (2026-12-28). Just clear the stash.
        try { sessionStorage.removeItem(AnalyticsService.CHECKOUT_KEY); } catch (e) {}
        try { localStorage.removeItem('paywall_attribution'); } catch (e) {}
    }

    /** GA user_id = internal numeric id only, never email/PII. */
    setUserId(userId: any): void {
        try {
            if (!this.gaExcluded() && typeof gtag === 'function' && userId != null) {
                gtag('set', {user_id: String(userId)});
            }
        } catch (e) {}
    }

    /**
     * Persist attribution + paywall trigger server-side (authenticated)
     * so the IPN purchase event carries them. Fire-and-forget.
     */
    postAttribution(trigger?: string): void {
        if (this.gaExcluded()) { return; }
        try {
            const raw = localStorage.getItem('authContext');
            if (!raw) { return; }
            const ctx = JSON.parse(raw);
            if (!ctx || !ctx.token) { return; }
            const send = () => {
                try {
                    const first = this.readJson(AnalyticsService.FIRST_KEY) || this.readCurrentAcquisition();
                    const ga = this.cachedGaIds();
                    const body: any = {
                        utm_source: first.acquisition_source || '',
                        utm_medium: first.acquisition_medium || '',
                        utm_campaign: first.acquisition_campaign || '',
                        referrer: first.referrer || '',
                        landing_page: (typeof window !== 'undefined' ? window.location.pathname : ''),
                        ga_client_id: ga.client_id || '',
                        ga_session_id: ga.session_id || ''
                    };
                    const t = trigger || this.attribution();
                    if (t) { body.paywall_trigger = t; }
                    fetch('https://d2vsxmtba5ou2b.cloudfront.net/api/analytics/attribution', {
                        method: 'POST', keepalive: true,
                        headers: {'Content-Type': 'application/json', 'authorization': ctx.token},
                        body: JSON.stringify(body)
                    }).catch(() => {});
                } catch (e) {}
            };
            const ga = this.cachedGaIds();
            if (ga.client_id && ga.session_id) { send(); }
            else { this.primeGaIds(send); }
        } catch (e) {}
    }

    private attachStoredFeature(params: {[key: string]: any}): void {
        const feature = this.storedFeature();
        if (!feature) {
            return;
        }
        const extra = this.featureParams(feature);
        Object.keys(extra).forEach(key => {
            if (params[key] == null) {
                params[key] = extra[key];
            }
        });
    }

    private readCurrentAcquisition(): AcquisitionSnapshot {
        const empty: AcquisitionSnapshot = {
            acquisition_source: '(direct)',
            acquisition_medium: '(none)',
            acquisition_campaign: '(none)',
            acquisition_channel: 'direct',
            referrer: ''
        };
        if (typeof window === 'undefined') {
            return empty;
        }
        const query = this.parseQuery(window.location.search || '');
        const referrer = this.cleanReferrer(typeof document !== 'undefined' ? document.referrer : '');
        const source = query.utm_source || '';
        const medium = query.utm_medium || '';
        const campaign = query.utm_campaign || '';
        let channel = 'direct';
        if (source === 'share' || (medium === 'referral' && (campaign === 'personality_quiz' || campaign === 'photo_roast'))) {
            channel = 'share';
        } else if (medium === 'organic' || (!source && this.hostMatches(referrer, AnalyticsService.SEARCH_HOSTS))) {
            channel = 'organic';
        } else if (medium === 'social' || this.hostMatches(referrer, AnalyticsService.SOCIAL_HOSTS)) {
            channel = 'social';
        } else if (source || medium || campaign) {
            channel = medium || 'campaign';
        } else if (referrer && this.isInternalReferrer(referrer)) {
            channel = 'internal';
        } else if (referrer) {
            channel = 'referral';
        }
        return {
            acquisition_source: source || (channel === 'organic' ? this.referrerHost(referrer) : (channel === 'direct' || channel === 'internal' ? '(direct)' : this.referrerHost(referrer) || '(direct)')),
            acquisition_medium: medium || (channel === 'organic' ? 'organic' : (channel === 'social' ? 'social' : (channel === 'share' ? 'referral' : (channel === 'referral' ? 'referral' : '(none)')))),
            acquisition_campaign: campaign || '(none)',
            acquisition_channel: channel,
            referrer: referrer
        };
    }

    private parseQuery(search: string): {[key: string]: string} {
        const out: {[key: string]: string} = {};
        const raw = (search || '').replace(/^\?/, '');
        if (!raw) {
            return out;
        }
        raw.split('&').forEach(part => {
            const bits = part.split('=');
            const key = decodeURIComponent(bits[0] || '').slice(0, 80);
            const value = decodeURIComponent((bits[1] || '').replace(/\+/g, ' ')).slice(0, 120);
            if (key) {
                out[key] = value;
            }
        });
        return out;
    }

    private cleanReferrer(raw: string): string {
        if (!raw) {
            return '';
        }
        try {
            const parsed = new URL(raw);
            return (parsed.origin + parsed.pathname).slice(0, 180);
        } catch (e) {
            return '';
        }
    }

    private referrerHost(referrer: string): string {
        try {
            return new URL(referrer).hostname.replace(/^www\./, '');
        } catch (e) {
            return '';
        }
    }

    private hostMatches(referrer: string, needles: string[]): boolean {
        const host = this.referrerHost(referrer);
        if (!host) {
            return false;
        }
        for (let i = 0; i < needles.length; i++) {
            if (host === needles[i] || host.indexOf(needles[i]) !== -1) {
                return true;
            }
        }
        return false;
    }

    private isInternalReferrer(referrer: string): boolean {
        const host = this.referrerHost(referrer);
        return host === 'uglyschmucks.com' || host === 'poorschmucks.com' || host === 'localhost' || host === '127.0.0.1';
    }

    private readJson(key: string): any {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    private writeJson(key: string, value: any): void {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (e) {}
    }
}
