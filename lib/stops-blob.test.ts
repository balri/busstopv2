import { get, put, type GetBlobResult } from '@vercel/blob';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
	STOPS_BLOB_PATH,
	getStopsFromBlob,
	putStopsInBlob,
	type Stop,
} from './stops-blob.js';

vi.mock('@vercel/blob', () => ({
	get: vi.fn(),
	put: vi.fn(),
}));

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

function makeBlob(data: unknown): GetBlobResult {
	const response = new Response(JSON.stringify(data));

	return {
		statusCode: 200,
		stream: response.body!,
		headers: response.headers,
		blob: {
			url: 'https://example.blob.vercel-storage.com/stops.json',
			downloadUrl: 'https://example.blob.vercel-storage.com/stops.json',
			pathname: STOPS_BLOB_PATH,
			contentDisposition: 'inline',
			cacheControl: 'public, max-age=0',
			uploadedAt: new Date(0),
			etag: 'etag',
			contentType: 'application/json',
			size: 1,
		},
	};
}

afterEach(() => {
	vi.resetAllMocks();
});

describe('getStopsFromBlob', () => {
	it('loads and validates the stop dataset', async () => {
		vi.mocked(get).mockResolvedValue(makeBlob(stops));

		await expect(getStopsFromBlob()).resolves.toEqual(stops);
		expect(get).toHaveBeenCalledWith(STOPS_BLOB_PATH, {
			access: 'public',
			useCache: false,
		});
	});

	it('fails explicitly when the blob is missing or malformed', async () => {
		vi.mocked(get).mockResolvedValueOnce(null);
		await expect(getStopsFromBlob()).rejects.toThrow('does not exist');

		vi.mocked(get).mockResolvedValueOnce(makeBlob([{ stop_id: 'invalid' }]));
		await expect(getStopsFromBlob()).rejects.toThrow('invalid stop dataset');
	});
});

describe('putStopsInBlob', () => {
	it('overwrites the shared dataset as JSON', async () => {
		vi.mocked(put).mockResolvedValue({
			url: 'https://example.blob.vercel-storage.com/stops.json',
			downloadUrl: 'https://example.blob.vercel-storage.com/stops.json',
			pathname: STOPS_BLOB_PATH,
			contentType: 'application/json',
			contentDisposition: 'inline',
			etag: 'etag',
		});

		await putStopsInBlob(stops);

		expect(put).toHaveBeenCalledWith(STOPS_BLOB_PATH, JSON.stringify(stops), {
			access: 'public',
			addRandomSuffix: false,
			allowOverwrite: true,
			contentType: 'application/json',
		});
	});
});
