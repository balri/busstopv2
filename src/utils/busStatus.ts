import type { Coordinates, StatusResponse } from '../types';

export const MAX_DISTANCE = 100;
export const POLL_INTERVAL = 30_000;
export const ROAD_SPEED = 144;

const BUS_TOKEN = 'f2d10fe4-45df-4463-8bf9-86aa475b1402';

export class GeolocationError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

export function parseStatusResponse(value: unknown): StatusResponse | null {
	if (!isRecord(value)) return null;
	if (
		(value.status !== 'on_time' &&
			value.status !== 'late' &&
			value.status !== 'early') ||
		typeof value.scheduledTime !== 'number' ||
		typeof value.estimatedTime !== 'number' ||
		!isRecord(value.nearest)
	) {
		return null;
	}

	const nearest = value.nearest;
	if (
		typeof nearest.stopId !== 'string' ||
		typeof nearest.stopName !== 'string' ||
		typeof nearest.stopLat !== 'number' ||
		typeof nearest.stopLon !== 'number' ||
		typeof nearest.distance !== 'number' ||
		!Array.isArray(nearest.routeIds) ||
		!nearest.routeIds.every((routeId) => typeof routeId === 'string')
	) {
		return null;
	}

	return {
		status: value.status,
		scheduledTime: value.scheduledTime,
		estimatedTime: value.estimatedTime,
		delay: typeof value.delay === 'number' ? value.delay : null,
		keyword:
			typeof value.keyword === 'string'
				? value.keyword
				: value.keyword === null
					? null
					: undefined,
		nearest: {
			stopId: nearest.stopId,
			stopName: nearest.stopName,
			stopLat: nearest.stopLat,
			stopLon: nearest.stopLon,
			distance: nearest.distance,
			routeIds: nearest.routeIds,
		},
	};
}

function xorEncrypt(text: string, key: string): string {
	let result = '';
	for (let index = 0; index < text.length; index++) {
		result += String.fromCharCode(
			text.charCodeAt(index) ^ key.charCodeAt(index % key.length),
		);
	}
	return btoa(result);
}

export function getPosition(): Promise<Coordinates> {
	return new Promise((resolve, reject) => {
		navigator.geolocation.getCurrentPosition(
			(position) =>
				resolve({
					lat: position.coords.latitude,
					lon: position.coords.longitude,
				}),
			(error) => reject(new GeolocationError(error.message)),
		);
	});
}

export function encryptLocation(location: Coordinates): string {
	return xorEncrypt(JSON.stringify(location), BUS_TOKEN);
}

export function haversine(
	lat1: number,
	lon1: number,
	lat2: number,
	lon2: number,
): number {
	const toRad = (degrees: number) => (degrees * Math.PI) / 180;
	const dLat = toRad(lat2 - lat1);
	const dLon = toRad(lon2 - lon1);
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
	return 6_371_000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatTime(seconds: number): string {
	return new Date(seconds * 1000).toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		hour12: true,
	});
}

export function formatDistance(distance: number): string {
	return distance >= 1000
		? `${(distance / 1000).toFixed(2)}km`
		: `${distance.toFixed(2)}m`;
}

export function getStopTransitionDuration(): number {
	const offset = window.matchMedia('(max-width: 600px)').matches ? 1.2 : 2;
	const rem = Number.parseFloat(
		window.getComputedStyle(document.documentElement).fontSize,
	);
	const stopFinal = window.innerWidth / 2 + offset * rem;
	return ((window.innerWidth - stopFinal) / ROAD_SPEED) * 0.5;
}
