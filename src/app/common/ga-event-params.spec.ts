import {isReservedGaAttributionParam, sanitizeGaEventParams} from './ga-event-params';

describe('GA4 reserved attribution params', () => {
    it('flags source/medium/campaign/term/content and campaign_* names', () => {
        expect(isReservedGaAttributionParam('source')).toBe(true);
        expect(isReservedGaAttributionParam('medium')).toBe(true);
        expect(isReservedGaAttributionParam('campaign')).toBe(true);
        expect(isReservedGaAttributionParam('term')).toBe(true);
        expect(isReservedGaAttributionParam('content')).toBe(true);
        expect(isReservedGaAttributionParam('campaign_id')).toBe(true);
        expect(isReservedGaAttributionParam('campaign_name')).toBe(true);
        expect(isReservedGaAttributionParam('SOURCE')).toBe(true);
        expect(isReservedGaAttributionParam('utm_source')).toBe(true);
        expect(isReservedGaAttributionParam('utm_campaign')).toBe(true);
    });

    it('leaves non-reserved names alone', () => {
        expect(isReservedGaAttributionParam('entry_point')).toBe(false);
        expect(isReservedGaAttributionParam('trigger')).toBe(false);
        expect(isReservedGaAttributionParam('acquisition_source')).toBe(false);
        expect(isReservedGaAttributionParam('start_source')).toBe(false);
        expect(isReservedGaAttributionParam('first_acquisition_campaign')).toBe(false);
        expect(isReservedGaAttributionParam('cta_location')).toBe(false);
    });

    it('renames source to entry_point and keeps the same value', () => {
        const cleaned = sanitizeGaEventParams({
            source: 'upgrade_page',
            trigger: 'upgrade_page',
            currency: 'USD'
        });
        expect(cleaned['entry_point']).toBe('upgrade_page');
        expect(cleaned['trigger']).toBe('upgrade_page');
        expect(cleaned['currency']).toBe('USD');
        expect(cleaned['source']).toBeUndefined();
    });

    it('does not overwrite an existing entry_point when source is also present', () => {
        const cleaned = sanitizeGaEventParams({
            source: 'legacy',
            entry_point: 'upgrade_page'
        });
        expect(cleaned['entry_point']).toBe('upgrade_page');
        expect(cleaned['source']).toBeUndefined();
    });

    it('strips reserved campaign keys without touching acquisition_* fields', () => {
        const cleaned = sanitizeGaEventParams({
            medium: 'cpc',
            campaign: 'spring',
            term: 'dating',
            content: 'hero',
            campaign_id: '123',
            utm_source: 'google',
            acquisition_source: 'test',
            acquisition_medium: 'social',
            acquisition_campaign: 'ga-fix',
            entry_point: 'upgrade_page'
        });
        expect(cleaned['medium']).toBeUndefined();
        expect(cleaned['campaign']).toBeUndefined();
        expect(cleaned['term']).toBeUndefined();
        expect(cleaned['content']).toBeUndefined();
        expect(cleaned['campaign_id']).toBeUndefined();
        expect(cleaned['utm_source']).toBeUndefined();
        expect(cleaned['acquisition_source']).toBe('test');
        expect(cleaned['acquisition_medium']).toBe('social');
        expect(cleaned['acquisition_campaign']).toBe('ga-fix');
        expect(cleaned['entry_point']).toBe('upgrade_page');
    });
});
