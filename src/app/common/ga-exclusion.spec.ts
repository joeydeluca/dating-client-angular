import {applyGaExclusion, GA_OFF_KEY, GaStorage, isGaExcluded} from './ga-exclusion';

function fakeStorage(initial: {[key: string]: string} = {}): GaStorage & {data: {[key: string]: string}} {
    const data = {...initial};
    return {
        data,
        getItem: (key: string) => (key in data ? data[key] : null),
        setItem: (key: string, value: string) => { data[key] = value; },
        removeItem: (key: string) => { delete data[key]; }
    };
}

describe('GA internal-traffic exclusion', () => {
    it('normal visitor is tracked and nothing is stored', () => {
        const storage = fakeStorage();
        expect(applyGaExclusion('', storage)).toBe(false);
        expect(applyGaExclusion('?utm_source=google&utm_medium=organic', storage)).toBe(false);
        expect(storage.data).toEqual({});
    });

    it('?ga_off=1 excludes and persists for later pages without the param', () => {
        const storage = fakeStorage();
        expect(applyGaExclusion('?ga_off=1', storage)).toBe(true);
        expect(storage.data[GA_OFF_KEY]).toBe('1');
        expect(applyGaExclusion('', storage)).toBe(true);
        expect(applyGaExclusion('/upgrade'.slice(8), storage)).toBe(true);
        expect(isGaExcluded('', storage)).toBe(true);
    });

    it('?ga_on=1 re-enables and clears the stored flag', () => {
        const storage = fakeStorage({[GA_OFF_KEY]: '1'});
        expect(applyGaExclusion('?ga_on=1', storage)).toBe(false);
        expect(storage.data[GA_OFF_KEY]).toBeUndefined();
        expect(applyGaExclusion('', storage)).toBe(false);
    });

    it('ga_on wins when both params are present', () => {
        const storage = fakeStorage();
        expect(applyGaExclusion('?ga_off=1&ga_on=1', storage)).toBe(false);
        expect(storage.data[GA_OFF_KEY]).toBeUndefined();
    });

    it('only the exact value 1 toggles, other values are ignored', () => {
        const storage = fakeStorage();
        expect(applyGaExclusion('?ga_off=0', storage)).toBe(false);
        expect(applyGaExclusion('?ga_off=true', storage)).toBe(false);
        expect(storage.data).toEqual({});
    });

    it('works alongside other query params', () => {
        const storage = fakeStorage();
        expect(applyGaExclusion('?utm_source=qa&ga_off=1&utm_medium=internal', storage)).toBe(true);
    });

    it('storage failure falls back to the URL param only', () => {
        const broken: GaStorage = {
            getItem: () => { throw new Error('denied'); },
            setItem: () => { throw new Error('denied'); },
            removeItem: () => { throw new Error('denied'); }
        };
        expect(applyGaExclusion('?ga_off=1', broken)).toBe(true);
        expect(applyGaExclusion('', broken)).toBe(false);
        expect(applyGaExclusion('?ga_off=1', null)).toBe(true);
        expect(applyGaExclusion('', null)).toBe(false);
    });
});
