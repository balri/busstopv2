import { afterEach, describe, expect, it, vi } from 'vitest';

import { xorDecrypt } from '../../api/utils.js';
import type { StatusResponse } from '../types';
import {
	GeolocationError,
	encryptLocation,
	formatDistance,
	haversine,
	parseStatusResponse,
	getPosition,
} from './busStatus';

const validStatus: StatusResponse = {
	status: 'on_time',
	scheduledTime: 1000,
	estimatedTime: 1120,
	delay: null,
	nearest: {
		stopId: 'stop-1',
		stopName: 'Queen Street',
		stopLat: -27.5,
		stopLon: 153,
		distance: 10,
		routeIds: ['61'],
	},
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('parseStatusResponse', () => {
	it('rejects invalid response shapes', () => {
		expect(parseStatusResponse(null)).toBeNull();
		expect(parseStatusResponse({ status: 'no_service' })).toBeNull();
		expect(
			parseStatusResponse({
				...validStatus,
				nearest: { ...validStatus.nearest, routeIds: [61] },
			}),
		).toBeNull();
	});

	it('normalizes optional fields on a valid response', () => {
		const responseWithoutDelay: Record<string, unknown> = {
			...validStatus,
		};
		delete responseWithoutDelay['delay'];

		expect(parseStatusResponse(responseWithoutDelay)).toEqual({
			...validStatus,
			delay: null,
		});
	});
});

describe('location helpers', () => {
	it('encrypts a location using the API-compatible format', () => {
		const location = { lat: -27.5, lon: 153 };

		expect(
			JSON.parse(
				xorDecrypt(
					encryptLocation(location),
					'f2d10fe4-45df-4463-8bf9-86aa475b1402',
				),
			),
		).toEqual(location);
	});

	it('resolves browser coordinates', async () => {
		const coords: GeolocationPosition = {
			coords: {
				latitude: -27.5,
				longitude: 153,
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
		vi.stubGlobal('navigator', {
			geolocation: {
				getCurrentPosition: (success: PositionCallback) => success(coords),
			},
		});

		await expect(getPosition()).resolves.toEqual({ lat: -27.5, lon: 153 });
	});

	it('wraps browser geolocation errors in GeolocationError', async () => {
		const geolocationError: GeolocationPositionError = {
			code: 1,
			message: 'Permission denied',
			PERMISSION_DENIED: 1,
			POSITION_UNAVAILABLE: 2,
			TIMEOUT: 3,
		};
		vi.stubGlobal('navigator', {
			geolocation: {
				getCurrentPosition: (
					_success: PositionCallback,
					error: PositionErrorCallback,
				) => error(geolocationError),
			},
		});

		await expect(getPosition()).rejects.toBeInstanceOf(GeolocationError);
	});
});

describe('distance helpers', () => {
	it('returns zero for the same coordinates and metres for nearby coordinates', () => {
		expect(haversine(0, 0, 0, 0)).toBe(0);
		expect(haversine(0, 0, 0, 1)).toBeCloseTo(111_195, 0);
	});

	it('formats distances in metres or kilometres', () => {
		expect(formatDistance(125)).toBe('125.00m');
		expect(formatDistance(1250)).toBe('1.25km');
	});
});
