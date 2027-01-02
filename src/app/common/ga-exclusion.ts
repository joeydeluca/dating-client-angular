/**
 * Internal-traffic GA exclusion for QA / Muse browser runs.
 *
 * Visit any page with ?ga_off=1 once: the flag is stored in localStorage
 * ('us_ga_off') and, from then on in that browser, gtag.js is not loaded
 * (see index.html) and AnalyticsService drops every event, so internal
 * testing stops polluting GA sessions, paywall views and checkout clicks.
 * Visit ?ga_on=1 to clear the flag and resume normal tracking.
 * The flag is per-browser/per-domain: set it once on uglyschmucks.com
 * and once on poorschmucks.com.
 */
export const GA_OFF_KEY = 'us_ga_off';
export const GA_MEASUREMENT_ID = 'G-EEL1578QMR';

export interface GaStorage {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

function param(search: string, name: string): string | null {
    const raw = (search || '').replace(/^\?/, '');
    if (!raw) {
        return null;
    }
    const parts = raw.split('&');
    for (let i = 0; i < parts.length; i++) {
        const bits = parts[i].split('=');
        try {
            if (decodeURIComponent(bits[0] || '') === name) {
                return decodeURIComponent((bits[1] || '').replace(/\+/g, ' '));
            }
        } catch (e) {
            return null;
        }
    }
    return null;
}

/**
 * Apply ?ga_off=1 / ?ga_on=1 from the URL to storage and report whether
 * GA is excluded for this browser. ga_on wins if both are present, so a
 * stale ga_off link can never trap a browser in the excluded state.
 * Storage failures (private mode, prerender) fall back to the URL only.
 */
export function applyGaExclusion(search: string, storage?: GaStorage | null): boolean {
    const off = param(search, 'ga_off') === '1';
    const on = param(search, 'ga_on') === '1';
    try {
        if (storage) {
            if (on) {
                storage.removeItem(GA_OFF_KEY);
            } else if (off) {
                storage.setItem(GA_OFF_KEY, '1');
            }
            return !on && storage.getItem(GA_OFF_KEY) === '1';
        }
    } catch (e) {}
    return off && !on;
}

/** True when this browser has opted out (URL param or stored flag). */
export function isGaExcluded(
    search?: string,
    storage?: GaStorage | null
): boolean {
    const s = search != null ? search
        : (typeof window !== 'undefined' ? window.location.search : '');
    let store = storage;
    if (store === undefined) {
        try {
            store = typeof localStorage !== 'undefined' ? localStorage : null;
        } catch (e) {
            store = null;
        }
    }
    return applyGaExclusion(s, store);
}
