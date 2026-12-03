/** @vitest-environment jsdom */

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Coordinates, SkyState } from '../types';
import { getSkyState } from '../utils/sky';
import { useSky } from './useSky';

vi.mock('../utils/sky', () => ({
	getSkyState: vi.fn(),
}));

const location: Coordinates = { lat: -27.5, lon: 153 };
const sky: SkyState = {
	background: 'day',
	color: '#444',
	isNight: false,
	isTwilight: false,
	sunPosition: { left: '50%', top: '50%' },
	moonPosition: { left: '50%', top: '50%' },
	moonPhase: '🌕',
};

beforeEach(() => {
	vi.useFakeTimers();
	vi.mocked(getSkyState).mockReturnValue(sky);
});

afterEach(() => {
	vi.useRealTimers();
	vi.clearAllMocks();
});

describe('useSky', () => {
	it('waits for a location, then refreshes sky state every minute', () => {
		const { result, rerender, unmount } = renderHook(
			({ coordinates }: { coordinates: Coordinates | null }) =>
				useSky(coordinates),
			{ initialProps: { coordinates: null as Coordinates | null } },
		);

		expect(result.current).toBeNull();
		expect(getSkyState).not.toHaveBeenCalled();

		rerender({ coordinates: location });
		expect(result.current).toEqual(sky);
		expect(getSkyState).toHaveBeenCalledTimes(1);

		act(() => {
			vi.advanceTimersByTime(60_000);
		});
		expect(getSkyState).toHaveBeenCalledTimes(2);

		unmount();
		act(() => {
			vi.advanceTimersByTime(60_000);
		});
		expect(getSkyState).toHaveBeenCalledTimes(2);
	});
});
