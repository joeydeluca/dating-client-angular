import {environment} from '../../environments/environment';

/**
 * Phase 2 contextual paywall (feature-flagged OFF by default).
 *
 * `environment.paywallV2Enabled` gates ALL Phase 2 behaviour: the
 * contextual paywall modal, free-user message attempts that rely on the
 * API limit, the proposed pricing tiers on the landing page, plan badges /
 * renewal terms on /upgrade. PayPal is the checkout.
 *
 * Flip the flag ONLY together with the API price change: /upgrade always
 * renders (and PayPal always charges) the prices returned by the API, but
 * the landing page tiers below are marketing copy. Turning the flag on
 * before the API serves the proposed prices would advertise prices that
 * checkout does not charge.
 */
export const PAYWALL_V2_ENABLED: boolean = !!(environment as any).paywallV2Enabled;

/** Fixed analytics trigger labels — never user input. */
export type PaywallTrigger =
    'message_limit'      // free continued-messaging limit hit (API error)
    | 'message_send'     // paywall while sending from a profile
    | 'profile_views'    // PaidGuard redirect from /profile-views
    | 'paid_feature'     // PaidGuard redirect, other paid routes
    | 'upgrade_page'     // direct visit to /upgrade
    | 'landing_pricing'
    | 'ai_profile'; // landing pricing section viewed

export interface PaywallError {
    paywall: true;
    trigger: PaywallTrigger;
    code?: string;
    message?: string;
    recipientUsername?: string;
    recipientUserId?: number;
}

const PAYWALL_CODES = [
    'PAYWALL',
    'PAYWALL_REQUIRED',
    'UPGRADE_REQUIRED',
    'MESSAGE_LIMIT',
    'MESSAGE_LIMIT_REACHED',
    'FREE_MESSAGE_LIMIT',
    'SUBSCRIPTION_REQUIRED'
];

function asTrigger(value: any, fallback: PaywallTrigger): PaywallTrigger {
    const known: PaywallTrigger[] = [
        'message_limit', 'message_send', 'profile_views',
        'paid_feature', 'upgrade_page', 'landing_pricing', 'ai_profile'
    ];
    return known.indexOf(value) >= 0 ? value : fallback;
}

/**
 * Generic structured-paywall detection, coordinated with the API.
 * Accepts any of:
 *  - HttpErrorResponse {status, error: {...}}
 *  - the unwrapped error body {code|error|paywall, trigger, ...}
 *  - an already-parsed PaywallError (services rethrow these untouched)
 * A 402 is always a paywall; a 403 only when the body carries a known
 * paywall code/flag, so ordinary forbidden/blocked errors stay errors.
 * Returns null for anything else.
 */
export function parsePaywallError(res: any, fallbackTrigger: PaywallTrigger = 'message_limit'): PaywallError | null {
    if (!res || typeof res !== 'object') {
        return null;
    }
    if (res.paywall === true && res.trigger) {
        return res as PaywallError;
    }
    const status = typeof res.status === 'number' ? res.status : null;
    const body = (res.error && typeof res.error === 'object') ? res.error : res;
    const code = String(body.code || body.errorCode || body.error || '').toUpperCase();
    const flagged = body.paywall === true || PAYWALL_CODES.indexOf(code) >= 0;
    if (!flagged && status !== 402) {
        return null;
    }
    if (status !== null && status !== 402 && status !== 403 && !flagged) {
        return null;
    }
    return {
        paywall: true,
        trigger: asTrigger(body.trigger, fallbackTrigger),
        code: code || undefined,
        message: typeof body.message === 'string' ? body.message : undefined,
        recipientUsername: typeof body.recipientUsername === 'string' ? body.recipientUsername : undefined,
        recipientUserId: typeof body.recipientUserId === 'number' ? body.recipientUserId : undefined
    };
}

/**
 * Approved Phase 2 tiers (USD, Joey 2026-12-26): $19.99/1mo,
 * $49.99/3mo, $79.99/6mo, $99.99/12mo. Shown on the landing page only
 * when the flag is on; /upgrade prices always come from the API, so
 * these must match the API catalog before the flag flips. Existing
 * PayPal subscribers keep renewing at their original price.
 */
export interface ProposedPlan {
    durationMonths: number;
    price: number;
    perMonth: number;
    badge?: string;
    featured?: boolean;
}

export const PROPOSED_PLANS: ProposedPlan[] = [
    {durationMonths: 1, price: 19.99, perMonth: 19.99},
    {durationMonths: 3, price: 49.99, perMonth: 16.66, badge: 'Most popular', featured: true},
    {durationMonths: 6, price: 79.99, perMonth: 13.33},
    {durationMonths: 12, price: 99.99, perMonth: 8.33, badge: 'Best value'}
];

/** Badge for an API product tier when the flag is on. */
export function planBadge(durationMonths: number): string | null {
    if (durationMonths === 3) {
        return 'Most popular';
    }
    if (durationMonths === 12) {
        return 'Best value';
    }
    return null;
}

export function formatMoney(value: number): string {
    return '$' + Number(value || 0).toFixed(2);
}
