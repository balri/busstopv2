import { Readable } from 'node:stream';
import * as unzipper from 'unzipper';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { generateGtfsStops } from './update-gtfs-stops.js';

function csvFile(path: string, contents: string): unzipper.File {
	return {
		path,
		type: 'File',
		stream: () => Readable.from([contents]),
	} as unzipper.File;
}

function mockArchive(files: unzipper.File[]): void {
	vi.spyOn(unzipper.Open, 'file').mockResolvedValue({
		files,
	} as unzipper.CentralDirectory);
	vi.stubGlobal(
		'fetch',
		vi.fn<typeof fetch>().mockResolvedValue(new Response('test archive')),
	);
}

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('generateGtfsStops', () => {
	it('keeps route 61 stops grouped by direction and route', async () => {
		mockArchive([
			csvFile(
				'routes.txt',
				'route_id,route_short_name\nroute-61,61\nother,5\n',
			),
			csvFile(
				'trips.txt',
				'route_id,service_id,trip_id,direction_id\nroute-61,weekday,outbound,0\nroute-61,weekday,inbound,1\nother,weekday,other-trip,0\n',
			),
			csvFile(
				'stop_times.txt',
				'trip_id,stop_id,stop_sequence\noutbound,stop-1,1\ninbound,stop-1,1\nother-trip,other-stop,1\n',
			),
			csvFile(
				'stops.txt',
				'stop_id,stop_code,stop_name,stop_desc,stop_lat,stop_lon\nstop-1,100,Queen Street,Central, -27.5,153\nother-stop,200,Other Stop,Other,-27.6,153.1\n',
			),
		]);

		await expect(generateGtfsStops()).resolves.toEqual([
			{
				stop_id: 'stop-1',
				stop_code: '100',
				stop_name: 'Queen Street',
				stop_desc: 'Central',
				stop_lat: -27.5,
				stop_lon: 153,
				direction_id: 0,
				route_ids: ['route-61'],
			},
			{
				stop_id: 'stop-1',
				stop_code: '100',
				stop_name: 'Queen Street',
				stop_desc: 'Central',
				stop_lat: -27.5,
				stop_lon: 153,
				direction_id: 1,
				route_ids: ['route-61'],
			},
		]);
	});

	it('fails when the archive has no route 61', async () => {
		mockArchive([
			csvFile('routes.txt', 'route_id,route_short_name\nother,5\n'),
		]);

		await expect(generateGtfsStops()).rejects.toThrow(
			'No route found with route_short_name = 61',
		);
	});
});
