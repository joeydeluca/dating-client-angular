/**
 * GA4 treats these event-parameter names as traffic-source attribution
 * and overwrites the session's real acquisition (UTM / referrer).
 * Checkout used to send `source: "upgrade_page"`, which is why a Jan 1
 * 2027 checkout showed source "upgrade_page" instead of the visitor's
 * original campaign.
 *
 * Call sites should send `entry_point` instead of `source`. The
 * sanitizer also remaps a leftover `source` value onto `entry_point`
 * and drops every reserved attribution key so this cannot regress.
 */
const RESERVED_EXACT: {[key: string]: boolean} = {
    source: true,
    medium: true,
    campaign: true,
    term: true,
    content: true,
    campaign_id: true,
    campaign_name: true,
    source_platform: true,
    utm_source: true,
    utm_medium: true,
    utm_campaign: true,
    utm_term: true,
    utm_content: true,
    utm_id: true
};

export function isReservedGaAttributionParam(key: string): boolean {
    const k = String(key || '').toLowerCase();
    if (RESERVED_EXACT[k]) {
        return true;
    }
    return k.indexOf('campaign_') === 0;
}

/**
 * Copy event params, move a reserved `source` value onto `entry_point`
 * when that key is free, then drop every reserved attribution key.
 * Non-reserved names such as `acquisition_source` and `start_source`
 * are left alone.
 */
export function sanitizeGaEventParams(params: {[key: string]: any} = {}): {[key: string]: any} {
    const out: {[key: string]: any} = {};
    const src = params || {};
    Object.keys(src).forEach(key => {
        out[key] = src[key];
    });
    if (out['source'] != null && out['entry_point'] == null) {
        out['entry_point'] = out['source'];
    }
    Object.keys(out).forEach(key => {
        if (isReservedGaAttributionParam(key)) {
            delete out[key];
        }
    });
    return out;
}
