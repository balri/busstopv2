import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { StatusHeading, StatusPanel } from './StatusPanel';
import type { StatusResponse } from '../types';

const status: StatusResponse = {
	status: 'late',
	scheduledTime: 1000,
	estimatedTime: 1125,
	delay: 125,
	nearest: {
		stopId: 'stop-1',
		stopName: 'Queen Street',
		stopLat: -27.5,
		stopLon: 153,
		distance: 125,
		routeIds: ['61'],
	},
};

describe('StatusPanel', () => {
	it('shows the loading message while finding a bus', () => {
		const markup = renderToStaticMarkup(
			<StatusPanel screen="loading" status={null} now={1000} />,
		);

		expect(markup).toContain('Loading...');
		expect(markup).toContain('Finding the next bus...');
		expect(markup).toContain('class="loading-spinner" aria-hidden="true"');
	});

	it('shows the timetable link when there is no service', () => {
		const markup = renderToStaticMarkup(
			<StatusPanel screen="no-service" status={null} now={1000} />,
		);

		expect(markup).toContain('NO SERVICE');
		expect(markup).toContain('View timetables on TransLink');
	});

	it('shows the spinner while an active status is refreshing', () => {
		const markup = renderToStaticMarkup(
			<StatusPanel screen="active" status={status} now={1000} isLoading />,
		);

		expect(markup).toContain('class="loading-spinner" aria-hidden="true"');
	});

	it('shows the delay and countdown for an active late bus', () => {
		const markup = renderToStaticMarkup(
			<StatusPanel screen="active" status={status} now={1000} />,
		);

		expect(markup).toContain('2 min late');
		expect(markup).toContain('2m 05s');
	});

	it('shows the keyword when the bus has arrived', () => {
		const markup = renderToStaticMarkup(
			<StatusPanel
				screen="arrived"
				status={{ ...status, keyword: 'BUS-123' }}
				now={1125}
			/>,
		);

		expect(markup).toContain('The bus has arrived!');
		expect(markup).toContain('Your keyword is: BUS-123');
	});
});

describe('StatusHeading', () => {
	it('shows a map link when the stop is beyond the close-distance threshold', () => {
		const markup = renderToStaticMarkup(
			<StatusHeading screen="active" status={status} distance={125} />,
		);

		expect(markup).toContain('Queen Street');
		expect(markup).toContain('Distance: <strong>125.00m</strong>');
		expect(markup).toContain('View in Maps');
		expect(markup).toContain('-27.5%2C153');
	});

	it('omits the map link when the stop is within the close-distance threshold', () => {
		const markup = renderToStaticMarkup(
			<StatusHeading screen="active" status={status} distance={100} />,
		);

		expect(markup).not.toContain('View in Maps');
	});
});
