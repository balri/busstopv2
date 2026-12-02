import {
	getMoonIllumination,
	getMoonPosition,
	getPosition as getSunPosition,
	getTimes,
} from 'suncalc';
import type { Coordinates, SkyState } from '../types';

function getMoonPhaseEmoji(phase: number): string {
	if (phase < 0.03 || phase > 0.97) return '🌑';
	if (phase < 0.22) return '🌒';
	if (phase < 0.28) return '🌓';
	if (phase < 0.47) return '🌔';
	if (phase < 0.53) return '🌕';
	if (phase < 0.72) return '🌖';
	if (phase < 0.78) return '🌗';
	return '🌘';
}

export function getSkyState({ lat, lon }: Coordinates): SkyState {
	const now = new Date();
	const times = getTimes(now, lat, lon);
	const sunPosition = getSunPosition(now, lat, lon);
	const hasDaylight =
		times.dawn && times.dusk
			? now >= times.dawn && now < times.dusk
			: sunPosition.altitude > 0;
	const isNight = !hasDaylight;
	const isTwilight =
		isNight &&
		((times.dusk !== null &&
			times.night !== null &&
			now >= times.dusk &&
			now < times.night) ||
			(times.nightEnd !== null &&
				times.dawn !== null &&
				now >= times.nightEnd &&
				now < times.dawn));
	const moonPosition = getMoonPosition(now, lat, lon);
	const toPosition = (azimuthDegrees: number, altitudeDegrees: number) => {
		// SunCalc 2.x is north-based; the original 1.9 formula was south-based.
		const originalAzimuth = ((azimuthDegrees - 180) * Math.PI) / 180;
		return {
			left: `${50 + 40 * Math.sin(originalAzimuth)}%`,
			top: `${90 - 140 * (altitudeDegrees / 90)}%`,
		};
	};

	return {
		background: isNight
			? isTwilight
				? 'linear-gradient(to bottom, #415a77 0%, #778da9 100%)'
				: 'linear-gradient(to bottom, #232526 0%, #414345 100%)'
			: 'linear-gradient(to bottom, #87ceeb 0%, #f0f8ff 100%)',
		color: isNight ? (isTwilight ? '#cfe2ff' : '#fffbe6') : '#444',
		isNight,
		isTwilight,
		sunPosition: toPosition(sunPosition.azimuth, sunPosition.altitude),
		moonPosition: toPosition(moonPosition.azimuth, moonPosition.altitude),
		moonPhase: getMoonPhaseEmoji(getMoonIllumination(now).phase),
	};
}
