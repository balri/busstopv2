/** @vitest-environment jsdom */

import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { xorDecrypt } from '../../api/utils.js';
import type { StatusResponse } from '../types';
import { POLL_INTERVAL } from '../utils/busStatus';
import { useBusStatus } from './useBusStatus';

const location = { lat: -27.5, lon: 153 };
const busToken = 'f2d10fe4-45df-4463-8bf9-86aa475b1402';

function makePosition(
	latitude = location.lat,
	longitude = location.lon,
): GeolocationPosition {
	return {
		coords: {
			latitude,
			longitude,
			accuracy: 1,
			altitude: null,
			altitudeAccuracy: null,
			heading: null,
			speed: null,
			toJSON: () => ({}),
		},
		timestamp: 0,
		toJSON: () => ({}),
	};
}

function makeResponse(status: number, body?: unknown): Response {
	return {
		status,
		ok: status >= 200 && status < 300,
		json: async () => body,
	} as Response;
}

function allowLocation(): void {
	const position = makePosition();
	vi.stubGlobal('navigator', {
		geolocation: {
			getCurrentPosition: (success: PositionCallback) => success(position),
		},
	});
}

const validStatus: StatusResponse = {
	status: 'on_time',
	scheduledTime: 1000,
	estimatedTime: Math.floor(Date.now() / 1000) + 3600,
	delay: null,
	nearest: {
		stopId: 'stop-1',
		stopName: 'Queen Street',
		stopLat: location.lat,
		stopLon: location.lon,
		distance: 0,
		routeIds: ['61'],
	},
};

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
let originalHiddenDescriptor: PropertyDescriptor | undefined;

beforeEach(() => {
	originalHiddenDescriptor = Object.getOwnPropertyDescriptor(
		document,
		'hidden',
	);
	Object.defineProperty(document, 'hidden', {
		configurable: true,
		value: false,
	});
	allowLocation();
	fetchMock = vi.fn<typeof fetch>();
	fetchMock.mockResolvedValue(makeResponse(200, validStatus));
	vi.stubGlobal('fetch', fetchMock);
	vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
	cleanup();
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.useRealTimers();
	if (originalHiddenDescriptor) {
		Object.defineProperty(document, 'hidden', originalHiddenDescriptor);
	} else {
		Reflect.deleteProperty(document, 'hidden');
	}
});

describe('useBusStatus', () => {
	it('posts an encrypted location and stores a valid bus response', async () => {
		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('active'));

		expect(result.current.status).toEqual(validStatus);
		expect(result.current.location).toEqual(location);
		expect(result.current.distance).toBe(0);
		const requestBody = JSON.parse(
			String(fetchMock.mock.calls[0]?.[1]?.body),
		) as { loc: string };
		expect(xorDecrypt(requestBody.loc, busToken)).toBe(
			JSON.stringify(location),
		);
	});

	it('tracks an in-flight status refresh while retaining the current status', async () => {
		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('active'));
		expect(result.current.isStatusLoading).toBe(false);

		let resolveRefresh: ((response: Response) => void) | undefined;
		fetchMock.mockImplementationOnce(
			() =>
				new Promise((resolve) => {
					resolveRefresh = resolve;
				}),
		);
		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: true,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
		});
		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: false,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
		});

		await waitFor(() => expect(result.current.isStatusLoading).toBe(true));
		expect(result.current.screen).toBe('active');
		expect(result.current.status).toEqual(validStatus);

		await act(async () => {
			resolveRefresh?.(makeResponse(200, validStatus));
		});
		await waitFor(() => expect(result.current.isStatusLoading).toBe(false));
	});

	it('waits a full polling interval after refreshing when the window becomes visible', async () => {
		vi.useFakeTimers();
		const { result } = renderHook(() => useBusStatus());

		await act(async () => {
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(result.current.screen).toBe('active');
		expect(fetchMock).toHaveBeenCalledOnce();

		await act(async () => {
			await vi.advanceTimersByTimeAsync(POLL_INTERVAL - 10_000);
		});
		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: true,
		});
		act(() => {
			document.dispatchEvent(new Event('visibilitychange'));
		});
		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: false,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
			await Promise.resolve();
		});
		expect(fetchMock).toHaveBeenCalledTimes(2);

		await act(async () => {
			await vi.advanceTimersByTimeAsync(10_000);
		});
		expect(fetchMock).toHaveBeenCalledTimes(2);

		await act(async () => {
			await vi.advanceTimersByTimeAsync(POLL_INTERVAL - 10_000);
		});
		expect(fetchMock).toHaveBeenCalledTimes(3);
	});

	it('shows no-service when the API reports no upcoming bus', async () => {
		fetchMock.mockResolvedValue(makeResponse(200, { status: 'no_service' }));

		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('no-service'));
		expect(result.current.status).toBeNull();
	});

	it('shows the no-stop state when the API reports that no stop was found', async () => {
		fetchMock.mockResolvedValue(makeResponse(404));

		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('no-stop'));
		expect(result.current.status).toBeNull();
		expect(result.current.stopVisible).toBe(false);
	});

	it('shows the location error screen when geolocation is denied', async () => {
		vi.stubGlobal('navigator', {
			geolocation: {
				getCurrentPosition: (
					_success: PositionCallback,
					error: PositionErrorCallback,
				) =>
					error({
						code: 1,
						message: 'Permission denied',
						PERMISSION_DENIED: 1,
						POSITION_UNAVAILABLE: 2,
						TIMEOUT: 3,
					}),
			},
		});

		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('no-location'));
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('completes the arrival check when location takes longer than a timer tick', async () => {
		let locationRequests = 0;
		let resolveArrival: PositionCallback | undefined;
		const getCurrentPosition = vi.fn((success: PositionCallback) => {
			locationRequests++;
			if (locationRequests === 1) {
				success(makePosition());
			} else if (locationRequests === 2) {
				resolveArrival = success;
			} else {
				success(makePosition());
			}
		});
		vi.stubGlobal('navigator', {
			geolocation: { getCurrentPosition },
		});
		fetchMock.mockResolvedValue(
			makeResponse(200, {
				...validStatus,
				estimatedTime: 0,
				nearest: {
					...validStatus.nearest,
					stopLat: -27.51,
				},
			}),
		);

		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('active'));
		expect(getCurrentPosition).toHaveBeenCalledTimes(2);

		await new Promise((resolve) => window.setTimeout(resolve, 1100));
		await act(async () => {
			resolveArrival?.(makePosition());
		});

		await waitFor(() => expect(result.current.screen).toBe('not-close'));
		expect(result.current.stopVisible).toBe(true);
		expect(fetchMock).toHaveBeenCalledOnce();
	});

	it('refreshes an expired status before resolving arrival after becoming visible', async () => {
		let nowMillis = Date.now();
		vi.spyOn(Date, 'now').mockImplementation(() => nowMillis);
		const initialStatus = {
			...validStatus,
			estimatedTime: Math.floor(nowMillis / 1000) + 2,
		};
		const arrivedStatus = {
			...validStatus,
			estimatedTime: 0,
			keyword: 'SECRET',
		};
		fetchMock
			.mockResolvedValueOnce(makeResponse(200, initialStatus))
			.mockResolvedValueOnce(makeResponse(200, arrivedStatus));
		const getCurrentPosition = vi.fn((success: PositionCallback) => {
			success(makePosition());
		});
		vi.stubGlobal('navigator', {
			geolocation: { getCurrentPosition },
		});

		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('active'));
		expect(getCurrentPosition).toHaveBeenCalledOnce();

		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: true,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
		});
		nowMillis += 3000;
		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: false,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
		});

		await waitFor(() => expect(result.current.screen).toBe('arrived'));
		expect(result.current.status?.keyword).toBe('SECRET');
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(getCurrentPosition).toHaveBeenCalledTimes(2);
		expect(result.current.stopVisible).toBe(true);
	});

	it('uses the new close location when an expired status has no keyword', async () => {
		let nowMillis = Date.now();
		vi.spyOn(Date, 'now').mockImplementation(() => nowMillis);
		const initialStatus = {
			...validStatus,
			estimatedTime: Math.floor(nowMillis / 1000) + 2,
		};
		const expiredStatus = {
			...validStatus,
			estimatedTime: 0,
		};
		fetchMock
			.mockResolvedValueOnce(makeResponse(200, initialStatus))
			.mockResolvedValueOnce(makeResponse(200, expiredStatus));
		const getCurrentPosition = vi.fn((success: PositionCallback) => {
			success(makePosition());
		});
		vi.stubGlobal('navigator', {
			geolocation: { getCurrentPosition },
		});

		const { result } = renderHook(() => useBusStatus());

		await waitFor(() => expect(result.current.screen).toBe('active'));
		expect(result.current.distance).toBe(0);

		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: true,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
		});
		nowMillis += 3000;
		Object.defineProperty(document, 'hidden', {
			configurable: true,
			value: false,
		});
		await act(async () => {
			document.dispatchEvent(new Event('visibilitychange'));
			await new Promise((resolve) => window.setTimeout(resolve, 0));
		});

		expect(fetchMock).toHaveBeenCalledTimes(2);
		await waitFor(() => expect(getCurrentPosition).toHaveBeenCalledTimes(3));
		expect(result.current.distance).toBe(0);
		expect(result.current.screen).toBe('active');
		expect(result.current.stopVisible).toBe(false);
	});
});
