import { useEffect, useState } from 'react';
import type { Coordinates, SkyState } from '../types';
import { getSkyState } from '../utils/sky';

export function useSky(location: Coordinates | null) {
	const [sky, setSky] = useState<SkyState | null>(null);

	useEffect(() => {
		if (!location) return;
		const updateSky = () => setSky(getSkyState(location));
		updateSky();
		const timer = window.setInterval(updateSky, 60_000);
		return () => window.clearInterval(timer);
	}, [location]);

	return sky;
}
