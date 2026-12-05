import type { Screen, StatusResponse } from '../types';
import { formatDistance, formatTime, MAX_DISTANCE } from '../utils/busStatus';
import { getMapUrl } from '../utils/map';

interface StatusHeadingProps {
	screen: Screen;
	status: StatusResponse | null;
	distance: number | null;
}

interface StatusPanelProps {
	screen: Screen;
	status: StatusResponse | null;
	now: number;
	isLoading?: boolean;
}

export function StatusHeading({
	screen,
	status,
	distance,
}: StatusHeadingProps) {
	const busStopName =
		screen === 'no-stop'
			? 'No Nearby Bus Stop'
			: screen === 'server-error'
				? 'Server Error'
				: screen === 'no-location'
					? 'Could not get your location'
					: status?.nearest.stopName || 'Bus Status';

	const showDistance = status && distance !== null;
	const distanceText =
		showDistance && distance > MAX_DISTANCE ? 'View in Maps' : null;

	return (
		<>
			<h1>{busStopName}</h1>
			{showDistance && (
				<div className="distance times">
					Distance: <strong>{formatDistance(distance)}</strong>
					{distanceText && (
						<>
							<br />
							<a
								href={getMapUrl(
									status.nearest.stopLat,
									status.nearest.stopLon,
									status.nearest.stopName,
								)}
								target="_blank"
								rel="noreferrer"
							>
								{distanceText}
							</a>
						</>
					)}
				</div>
			)}
		</>
	);
}

export function StatusPanel({
	screen,
	status,
	now,
	isLoading = screen === 'loading',
}: StatusPanelProps) {
	const secondsLeft = status ? Math.max(0, status.estimatedTime - now) : 0;
	const delayMinutes = status?.delay ? Math.round(status.delay / 60) : 0;
	const currentStatus = status?.status.replace('_', ' ') ?? '';
	const statusText =
		screen === 'loading'
			? 'Loading...'
			: screen === 'no-stop'
				? 'NO BUS STOP'
				: screen === 'server-error' || screen === 'error'
					? 'ERROR'
					: screen === 'no-location'
						? 'NO LOCATION'
						: screen === 'no-service'
							? 'NO SERVICE'
							: screen === 'not-close'
								? 'NOT CLOSE ENOUGH'
								: currentStatus.toUpperCase();

	let message: React.ReactNode = null;
	if (screen === 'loading') {
		message = 'Finding the next bus...';
	} else if (screen === 'no-stop') {
		message = 'Please go to a bus stop and try again.';
	} else if (screen === 'server-error' || screen === 'error') {
		message = (
			<>
				Error loading status
				<br />
				Please try again later.
			</>
		);
	} else if (screen === 'no-location') {
		message = 'Location access is required to find nearby bus stops.';
	} else if (screen === 'no-service') {
		message = (
			<>
				The service is not currently running.
				<br />
				<a
					href="https://jp.translink.com.au/plan-your-journey/timetables/bus/t/61"
					target="_blank"
					rel="noreferrer"
				>
					View timetables on TransLink
				</a>
			</>
		);
	} else if (screen === 'not-close') {
		message = (
			<>
				The bus has arrived!
				<br />
				You need to get closer to the bus stop.
			</>
		);
	} else if (screen === 'arrived' && status?.keyword) {
		message = (
			<>
				The bus has arrived!
				<br />
				Your keyword is: {status.keyword}
			</>
		);
	} else if (status) {
		const delayMessage =
			status.status === 'late'
				? `${delayMinutes} min ${currentStatus}`
				: status.status === 'early'
					? `${Math.abs(delayMinutes)} min ${currentStatus}`
					: currentStatus;
		message = (
			<>
				The bus scheduled to arrive at
				<br />
				<strong>{formatTime(status.scheduledTime)}</strong>
				<br />
				is {delayMessage} and will arrive in:
				<br />
				<strong>
					{Math.floor(secondsLeft / 60)}m{' '}
					{String(secondsLeft % 60).padStart(2, '0')}s
				</strong>
			</>
		);
	}

	return (
		<>
			<div className="status-text" aria-live="polite">
				{statusText}
				{isLoading && <span className="loading-spinner" aria-hidden="true" />}
			</div>
			<div className="times" aria-live="polite">
				{message}
			</div>
		</>
	);
}
