import { afterEach, describe, expect, it, vi } from 'vitest';

import { getMapUrl } from './map';

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('getMapUrl', () => {
	it('uses Google Maps when navigator is unavailable', () => {
		vi.stubGlobal('navigator', undefined);

		expect(getMapUrl(-27.5, 153, 'Queen Street')).toBe(
			'https://www.google.com/maps/search/?api=1&query=-27.5%2C153',
		);
	});

	it('uses Apple Maps on Apple devices', () => {
		vi.stubGlobal('navigator', {
			userAgent: 'iPhone',
			platform: 'iPhone',
			maxTouchPoints: 1,
		});

		expect(getMapUrl(-27.5, 153, 'Queen Street')).toBe(
			'https://maps.apple.com/?ll=-27.5,153&q=Queen%20Street',
		);
	});

	it('uses Android geo links with an encoded stop name', () => {
		vi.stubGlobal('navigator', {
			userAgent: 'Android',
			platform: 'Linux armv8l',
			maxTouchPoints: 1,
		});

		expect(getMapUrl(-27.5, 153, 'Queen Street')).toBe(
			'geo:0,0?q=-27.5,153(Queen+Street)',
		);
	});

	it('uses Google Maps on other browser devices', () => {
		vi.stubGlobal('navigator', {
			userAgent: 'Mozilla/5.0',
			platform: 'Linux x86_64',
			maxTouchPoints: 0,
		});

		expect(getMapUrl(-27.5, 153, '')).toBe(
			'https://www.google.com/maps/search/?api=1&query=-27.5%2C153',
		);
	});
});
