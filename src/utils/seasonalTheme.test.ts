import { describe, expect, it } from 'vitest';

import { isChristmasThemeActive, isNewYearsThemeActive } from './seasonalTheme';

describe('isChristmasThemeActive', () => {
	it('is active from December 1 through Boxing Day in Brisbane time', () => {
		expect(isChristmasThemeActive(new Date('2026-11-30T14:00:00Z'))).toBe(true);
		expect(isChristmasThemeActive(new Date('2026-12-26T13:59:59Z'))).toBe(true);
	});

	it('is inactive outside the Christmas date window in Brisbane time', () => {
		expect(isChristmasThemeActive(new Date('2026-11-30T13:59:59Z'))).toBe(
			false,
		);
		expect(isChristmasThemeActive(new Date('2026-12-26T14:00:00Z'))).toBe(
			false,
		);
	});
});

describe('isNewYearsThemeActive', () => {
	it('is active from December 27 through January 2 in Brisbane time', () => {
		expect(isNewYearsThemeActive(new Date('2026-12-26T14:00:00Z'))).toBe(true);
		expect(isNewYearsThemeActive(new Date('2027-01-02T13:59:59Z'))).toBe(true);
	});

	it('is inactive outside the New Year date window in Brisbane time', () => {
		expect(isNewYearsThemeActive(new Date('2026-12-26T13:59:59Z'))).toBe(false);
		expect(isNewYearsThemeActive(new Date('2027-01-02T14:00:00Z'))).toBe(false);
	});
});
