import axios, { AxiosHeaders } from 'axios';
import GtfsRealtimeBindings from 'gtfs-realtime-bindings';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as stopsBlob from '../lib/stops-blob.js';
import type { Stop } from '../lib/stops-blob.js';
import { encryptLocation } from '../src/utils/busStatus.js';
import handler from './status.js';

const originalSecretKeyword = process.env['SECRET_KEYWORD'];

const stops: Stop[] = [
	{
		stop_id: 'stop-outbound',
		stop_code: '100',
		stop_name: 'Outbound stop',
		stop_desc: '',
		stop_lat: -27.5,
		stop_lon: 153,
		direction_id: 1,
		route_ids: ['route-61'],
	},
	{
		stop_id: 'stop-inbound',
		stop_code: '101',
		stop_name: 'Inbound stop',
		stop_desc: '',
		stop_lat: -27.5,
		stop_lon: 153,
		direction_id: 0,
		route_ids: ['route-other'],
	},
];

function createRequest(method: string, body?: unknown): VercelRequest {
	return { method, body, headers: {} } as VercelRequest;
}

function createResponse(): {
	response: VercelResponse;
	statusCode: number;
	body: unknown;
	headers: Map<string, string | number | readonly string[]>;
} {
	const state = {
		statusCode: 0,
		body: undefined as unknown,
		headers: new Map<string, string | number | readonly string[]>(),
	};
	const response = {
		setHeader: (name: string, value: string | number | readonly string[]) => {
			state.headers.set(name, value);
			return response;
		},
		status: (statusCode: number) => {
			state.statusCode = statusCode;
			return response;
		},
		json: (body: unknown) => {
			state.body = body;
			return response;
		},
		end: () => response,
	} as VercelResponse;

	return {
		response,
		get statusCode() {
			return state.statusCode;
		},
		get body() {
			return state.body;
		},
		headers: state.headers,
	};
}

function makeFeedResponse(
	entity: GtfsRealtimeBindings.transit_realtime.IFeedEntity[] = [],
) {
	const encoded = GtfsRealtimeBindings.transit_realtime.FeedMessage.encode({
		header: { gtfsRealtimeVersion: '2.0' },
		entity,
	}).finish();
	const data = new ArrayBuffer(encoded.length);
	new Uint8Array(data).set(encoded);

	return {
		data,
		status: 200,
		statusText: 'OK',
		headers: new AxiosHeaders(),
		config: { headers: new AxiosHeaders() },
	};
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
	if (originalSecretKeyword === undefined) {
		delete process.env['SECRET_KEYWORD'];
	} else {
		process.env['SECRET_KEYWORD'] = originalSecretKeyword;
	}
});

describe('/api/status', () => {
	it('accepts CORS preflight requests without loading external data', async () => {
		const res = createResponse();

		await handler(createRequest('OPTIONS'), res.response);

		expect(res.statusCode).toBe(204);
		expect(res.headers.get('Access-Control-Allow-Origin')).toBe('*');
		expect(res.headers.get('Access-Control-Allow-Methods')).toBe(
			'POST, OPTIONS',
		);
	});

	it('rejects unsupported methods', async () => {
		const res = createResponse();

		await handler(createRequest('GET'), res.response);

		expect(res.statusCode).toBe(405);
		expect(res.body).toEqual({ error: 'Method not allowed' });
	});

	it('returns 400 for missing or out-of-range coordinates', async () => {
		const missingLocation = createResponse();
		await handler(createRequest('POST', {}), missingLocation.response);
		expect(missingLocation.statusCode).toBe(400);

		const invalidLocation = createResponse();
		await handler(
			createRequest('POST', {
				loc: encryptLocation({ lat: 91, lon: 153 }),
			}),
			invalidLocation.response,
		);
		expect(invalidLocation.statusCode).toBe(400);
	});

	it('uses the Brisbane direction and returns no_service for a valid location', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
		vi.spyOn(stopsBlob, 'getStopsFromBlob').mockResolvedValue(stops);
		vi.spyOn(axios, 'get').mockResolvedValue(makeFeedResponse());
		const res = createResponse();

		await handler(
			createRequest('POST', {
				loc: encryptLocation({ lat: -27.5, lon: 153 }),
			}),
			res.response,
		);

		expect(res.statusCode).toBe(200);
		expect(res.body).toEqual({ status: 'no_service' });
		expect(stopsBlob.getStopsFromBlob).toHaveBeenCalledOnce();
		expect(axios.get).toHaveBeenCalledOnce();
	});

	it('returns the soonest matching arrival and exposes the keyword when near', async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
		process.env['SECRET_KEYWORD'] = 'SECRET';
		vi.spyOn(stopsBlob, 'getStopsFromBlob').mockResolvedValue(stops);
		const arrivalTime = Math.floor(Date.now() / 1000) + 30;
		vi.spyOn(axios, 'get').mockResolvedValue(
			makeFeedResponse([
				{
					id: 'entity-1',
					tripUpdate: {
						trip: { routeId: 'route-61', tripId: 'trip-1' },
						stopTimeUpdate: [
							{
								stopId: 'stop-outbound',
								arrival: { time: arrivalTime, delay: 125 },
							},
						],
					},
				},
			]),
		);
		const res = createResponse();

		await handler(
			createRequest('POST', {
				loc: encryptLocation({ lat: -27.5, lon: 153 }),
			}),
			res.response,
		);

		expect(res.statusCode).toBe(200);
		expect(res.body).toEqual({
			status: 'late',
			scheduledTime: arrivalTime - 125,
			estimatedTime: arrivalTime,
			delay: 125,
			keyword: 'SECRET',
			nearest: {
				stopId: 'stop-outbound',
				stopName: 'Outbound stop',
				stopLat: -27.5,
				stopLon: 153,
				distance: 0,
				routeIds: ['route-61'],
			},
		});
	});
});
