import type { VercelRequest, VercelResponse } from '@vercel/node';
import { afterEach, describe, expect, it, vi } from 'vitest';

import * as stopsBlob from '../../lib/stops-blob.js';
import type { Stop } from '../../lib/stops-blob.js';
import * as gtfsUpdater from '../../lib/update-gtfs-stops.js';
import handler from './update-stops.js';

const originalCronSecret = process.env['CRON_SECRET'];
const stops: Stop[] = [
	{
		stop_id: 'stop-1',
		stop_code: '100',
		stop_name: 'Queen Street',
		stop_desc: '',
		stop_lat: -27.5,
		stop_lon: 153,
		direction_id: 1,
		route_ids: ['61'],
	},
];

function createRequest(method: string, authorization?: string): VercelRequest {
	return {
		method,
		headers: authorization ? { authorization } : {},
	} as VercelRequest;
}

function createResponse(): {
	response: VercelResponse;
	statusCode: number;
	body: unknown;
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
		get statusCode() {
			return state.statusCode;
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
	};
}

afterEach(() => {
	vi.restoreAllMocks();
	if (originalCronSecret === undefined) {
		delete process.env['CRON_SECRET'];
	} else {
		process.env['CRON_SECRET'] = originalCronSecret;
	}
});

describe('/api/cron/update-stops', () => {
	it('rejects requests without the configured bearer token', async () => {
		process.env['CRON_SECRET'] = 'test-secret';
		const generateStops = vi.spyOn(gtfsUpdater, 'generateGtfsStops');
		const res = createResponse();

		await handler(createRequest('GET', 'Bearer wrong'), res.response);

		expect(res.statusCode).toBe(401);
		expect(res.body).toEqual({ error: 'Unauthorized' });
		expect(generateStops).not.toHaveBeenCalled();
	});

	it('generates and stores stops for an authorized request', async () => {
		process.env['CRON_SECRET'] = 'test-secret';
		vi.spyOn(gtfsUpdater, 'generateGtfsStops').mockResolvedValue(stops);
		const storeStops = vi
			.spyOn(stopsBlob, 'putStopsInBlob')
			.mockResolvedValue();
		const res = createResponse();

		await handler(createRequest('GET', 'Bearer test-secret'), res.response);

		expect(res.statusCode).toBe(200);
		expect(res.body).toEqual({ updated: true, stopCount: 1 });
		expect(storeStops).toHaveBeenCalledWith(stops);
	});
});
