import {AnalyticsService} from './analytics.service';
import {ProductPrice} from '../models/ProductPrice';

describe('AnalyticsService GA event params', () => {
    let service: AnalyticsService;
    let gtagSpy: jasmine.Spy;
    const originalGtag = (window as any).gtag;

    const product: ProductPrice = {
        id: 3,
        itemName: '3 months',
        durationText: '3 Month',
        durationMonths: 3,
        price: 49.99,
        currency: 'USD',
        positionWeight: 1
    } as ProductPrice;

    beforeEach(() => {
        localStorage.removeItem('us_ga_off');
        localStorage.removeItem('exp_variant');
        localStorage.removeItem('paywall_attribution');
        sessionStorage.clear();
        (window as any).__gaOff = false;
        gtagSpy = jasmine.createSpy('gtag');
        (window as any).gtag = gtagSpy;
        service = new AnalyticsService();
    });

    afterEach(() => {
        (window as any).gtag = originalGtag;
        localStorage.removeItem('paywall_attribution');
        sessionStorage.clear();
    });

    function lastEventParams(eventName: string): {[key: string]: any} {
        const calls = gtagSpy.calls.allArgs().filter(args => args[0] === 'event' && args[1] === eventName);
        expect(calls.length).toBeGreaterThan(0);
        return calls[calls.length - 1][2] || {};
    }

    it('begin_checkout sends entry_point and never the reserved source param', () => {
        service.beginCheckout(product, 'upgrade_page');
        const params = lastEventParams('begin_checkout');
        expect(params['entry_point']).toBe('upgrade_page');
        expect(params['trigger']).toBe('upgrade_page');
        expect(params['source']).toBeUndefined();
        expect(params['medium']).toBeUndefined();
        expect(params['campaign']).toBeUndefined();
        expect(params['currency']).toBe('USD');
        expect(params['value']).toBe(49.99);
    });

    it('checkout_started keeps the paywall trigger as entry_point', () => {
        service.checkoutStarted('landing_pricing', product);
        const params = lastEventParams('checkout_started');
        expect(params['entry_point']).toBe('landing_pricing');
        expect(params['trigger']).toBe('landing_pricing');
        expect(params['source']).toBeUndefined();
    });

    it('strips reserved attribution keys even if a caller still passes source', () => {
        service.schmuckFix('schmuck_fix_sample', {slug: 'home', source: 'ai'});
        const params = lastEventParams('schmuck_fix_sample');
        expect(params['entry_point']).toBe('ai');
        expect(params['slug']).toBe('home');
        expect(params['source']).toBeUndefined();
    });

    it('email opt-in events use entry_point instead of source', () => {
        service.emailOptInPromptViewed();
        const params = lastEventParams('email_optin_prompt_viewed');
        expect(params['entry_point']).toBe('popup');
        expect(params['source']).toBeUndefined();
    });

    it('does not send reserved keys on AI embed events', () => {
        service.aiEmbedViewed('profile');
        const params = lastEventParams('ai_embed_viewed');
        expect(params['entry_point']).toBe('profile');
        expect(params['source']).toBeUndefined();
    });
});
