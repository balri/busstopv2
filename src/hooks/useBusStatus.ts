import { useCallback, useEffect, useRef, useState } from 'react';
import type { Coordinates, Screen, StatusResponse } from '../types';
import {
	GeolocationError,
	MAX_DISTANCE,
	POLL_INTERVAL,
	encryptLocation,
	getPosition,
	haversine,
	parseStatusResponse,
} from '../utils/busStatus';

export function useBusStatus() {
	const pollEnabledRef = useRef(true);
	const arrivedRef = useRef(false);
	const currentStatusRef = useRef<StatusResponse | null>(null);
	const mountedRef = useRef(false);
	const visibilityRefreshRef = useRef(false);
	const pollTimerRef = useRef<number | null>(null);
	const statusRequestCountRef = useRef(0);
	const [screen, setScreen] = useState<Screen>('loading');
	const [status, setStatus] = useState<StatusResponse | null>(null);
	const [isStatusLoading, setIsStatusLoading] = useState(false);
	const [location, setLocation] = useState<Coordinates | null>(null);
	const [distance, setDistance] = useState<number | null>(null);
	const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
	const [stopVisible, setStopVisible] = useState(false);
	const [refreshingOnVisible, setRefreshingOnVisible] = useState(false);

	const stopPolling = useCallback(() => {
		pollEnabledRef.current = false;
		if (pollTimerRef.current !== null) {
			window.clearInterval(pollTimerRef.current);
			pollTimerRef.current = null;
		}
	}, []);

	const stopEverything = useCallback(() => {
		stopPolling();
		currentStatusRef.current = null;
		arrivedRef.current = false;
		setStatus(null);
		setStopVisible(false);
	}, [stopPolling]);

	const updateLocation = useCallback((coords: Coordinates) => {
		setLocation(coords);
	}, []);

	const fetchStatus = useCallback(async () => {
		try {
			const coords = await getPosition();
			updateLocation(coords);
			statusRequestCountRef.current += 1;
			setIsStatusLoading(true);
			let response: Response;
			let body: unknown = null;
			try {
				response = await fetch('/api/status', {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ loc: encryptLocation(coords) }),
				});
				if (response.ok) body = await response.json();
			} finally {
				statusRequestCountRef.current -= 1;
				setIsStatusLoading(statusRequestCountRef.current > 0);
			}

			if (response.status === 404) {
				setScreen('no-stop');
				stopEverything();
				return;
			}
			if (response.status === 500) {
				setScreen('server-error');
				stopEverything();
				return;
			}
			if (!response.ok) {
				throw new Error(`Status request failed: ${response.status}`);
			}

			if (
				typeof body === 'object' &&
				body !== null &&
				'status' in body &&
				body.status === 'no_service'
			) {
				setScreen('no-service');
				currentStatusRef.current = null;
				arrivedRef.current = false;
				setStatus(null);
				setStopVisible(false);
				return;
			}

			const result = parseStatusResponse(body);
			if (!result) {
				throw new Error('Status API returned an invalid response');
			}

			currentStatusRef.current = result;
			arrivedRef.current = false;
			setStatus(result);
			setDistance(
				haversine(
					coords.lat,
					coords.lon,
					result.nearest.stopLat,
					result.nearest.stopLon,
				),
			);
			setScreen('active');
			if (result.keyword) stopPolling();
		} catch (error) {
			stopEverything();
			if (error instanceof GeolocationError) {
				setScreen('no-location');
			} else {
				console.error('Failed to load bus status:', error);
				setScreen('error');
			}
			stopPolling();
		}
	}, [stopEverything, stopPolling, updateLocation]);

	const resetPollTimer = useCallback(() => {
		if (!mountedRef.current || !pollEnabledRef.current) return;
		if (pollTimerRef.current !== null) {
			window.clearInterval(pollTimerRef.current);
		}
		pollTimerRef.current = window.setInterval(() => {
			if (!document.hidden && pollEnabledRef.current) {
				void fetchStatus();
			}
		}, POLL_INTERVAL);
	}, [fetchStatus]);

	useEffect(() => {
		mountedRef.current = true;
		const handleVisibilityChange = () => {
			const isVisible = !document.hidden;
			if (!isVisible) return;

			const currentNow = Math.floor(Date.now() / 1000);
			setNow(currentNow);
			if (
				!currentStatusRef.current ||
				currentStatusRef.current.keyword ||
				!pollEnabledRef.current ||
				visibilityRefreshRef.current
			) {
				return;
			}

			resetPollTimer();
			visibilityRefreshRef.current = true;
			setRefreshingOnVisible(true);
			void fetchStatus().finally(() => {
				visibilityRefreshRef.current = false;
				if (!mountedRef.current) return;
				resetPollTimer();
				setRefreshingOnVisible(false);
				setNow(Math.floor(Date.now() / 1000));
			});
		};
		document.addEventListener('visibilitychange', handleVisibilityChange);
		return () => {
			mountedRef.current = false;
			document.removeEventListener('visibilitychange', handleVisibilityChange);
		};
	}, [fetchStatus, resetPollTimer]);

	useEffect(() => {
		void fetchStatus().finally(resetPollTimer);
		return () => {
			if (pollTimerRef.current !== null) {
				window.clearInterval(pollTimerRef.current);
				pollTimerRef.current = null;
			}
		};
	}, [fetchStatus, resetPollTimer]);

	useEffect(() => {
		if (!status || screen !== 'active') return;
		let timer = 0;
		let cancelled = false;
		const refreshDistance = () => {
			void getPosition()
				.then((coords) => {
					if (cancelled) return;
					setDistance(
						haversine(
							coords.lat,
							coords.lon,
							status.nearest.stopLat,
							status.nearest.stopLon,
						),
					);
				})
				.catch((error: unknown) => {
					if (cancelled) return;
					console.error('Failed to refresh location:', error);
					window.clearInterval(timer);
				});
		};
		timer = window.setInterval(refreshDistance, 1000);
		return () => {
			cancelled = true;
			window.clearInterval(timer);
		};
	}, [screen, status]);

	useEffect(() => {
		const timer = window.setInterval(
			() => setNow(Math.floor(Date.now() / 1000)),
			1000,
		);
		return () => window.clearInterval(timer);
	}, []);

	useEffect(() => {
		if (!status || document.hidden || refreshingOnVisible) return;
		const secondsLeft = Math.max(0, status.estimatedTime - now);
		if (secondsLeft > 0) return;

		if (status.keyword) {
			arrivedRef.current = true;
			if (screen !== 'arrived') {
				setScreen('arrived');
				setStopVisible(true);
			}
			return;
		}

		if (arrivedRef.current || screen !== 'active') return;

		arrivedRef.current = true;
		stopPolling();
		void getPosition()
			.then((coords) => {
				if (!mountedRef.current || currentStatusRef.current !== status) {
					return;
				}
				updateLocation(coords);
				const currentDistance = haversine(
					coords.lat,
					coords.lon,
					status.nearest.stopLat,
					status.nearest.stopLon,
				);
				setDistance(currentDistance);
				if (currentDistance <= MAX_DISTANCE) {
					window.location.reload();
					return;
				}
				setScreen('not-close');
				setStopVisible(true);
			})
			.catch((error: unknown) => {
				if (!mountedRef.current || currentStatusRef.current !== status) {
					return;
				}
				console.error('Failed to check location at arrival:', error);
				stopEverything();
				setScreen('no-location');
			});
	}, [
		now,
		screen,
		status,
		refreshingOnVisible,
		stopEverything,
		stopPolling,
		updateLocation,
	]);

	return {
		screen,
		status,
		location,
		distance,
		now,
		stopVisible,
		isStatusLoading,
	};
}
