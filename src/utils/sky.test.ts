import { afterEach, describe, expect, it, vi } from 'vitest';

import { getSkyState } from './sky';

afterEach(() => {
	vi.useRealTimers();
});

describe('getSkyState', () => {
	it('returns daytime colors and valid celestial positions at midday', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-20T12:00:00Z'));

		const sky = getSkyState({ lat: 0, lon: 0 });

		expect(sky.isNight).toBe(false);
		expect(sky.isTwilight).toBe(false);
		expect(sky.background).toContain('#87ceeb');
		expect(sky.sunPosition.left).toMatch(/^-?\d+(\.\d+)?%$/);
		expect(sky.moonPhase).not.toBe('');
	});

	it('returns night colors at midnight', () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-03-20T00:00:00Z'));

		const sky = getSkyState({ lat: 0, lon: 0 });

		expect(sky.isNight).toBe(true);
		expect(sky.background).toContain('#232526');
	});
});
