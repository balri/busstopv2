/** @vitest-environment jsdom */

import { afterEach, describe, expect, it, vi } from 'vitest';

import { getStopTransitionDuration, ROAD_SPEED } from './busStatus';

const originalMatchMedia = Object.getOwnPropertyDescriptor(
	window,
	'matchMedia',
);
const originalInnerWidth = Object.getOwnPropertyDescriptor(
	window,
	'innerWidth',
);
const originalFontSize = document.documentElement.style.fontSize;

afterEach(() => {
	if (originalMatchMedia) {
		Object.defineProperty(window, 'matchMedia', originalMatchMedia);
	} else {
		Reflect.deleteProperty(window, 'matchMedia');
	}
	if (originalInnerWidth) {
		Object.defineProperty(window, 'innerWidth', originalInnerWidth);
	}
	document.documentElement.style.fontSize = originalFontSize;
});

describe('getStopTransitionDuration', () => {
	it('uses the mobile stop offset and root font size', () => {
		Object.defineProperty(window, 'matchMedia', {
			configurable: true,
			value: vi.fn().mockReturnValue({ matches: true }),
		});
		Object.defineProperty(window, 'innerWidth', {
			configurable: true,
			value: 400,
		});
		document.documentElement.style.fontSize = '10px';

		expect(getStopTransitionDuration()).toBeCloseTo(
			(400 - (200 + 1.2 * 10)) / ROAD_SPEED,
		);
	});

	it('uses the desktop stop offset when the viewport is wide', () => {
		Object.defineProperty(window, 'matchMedia', {
			configurable: true,
			value: vi.fn().mockReturnValue({ matches: false }),
		});
		Object.defineProperty(window, 'innerWidth', {
			configurable: true,
			value: 1200,
		});
		document.documentElement.style.fontSize = '16px';

		expect(getStopTransitionDuration()).toBeCloseTo(
			(1200 - (600 + 2 * 16)) / ROAD_SPEED,
		);
	});
});
