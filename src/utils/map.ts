export function getMapUrl(
	latitude: number,
	longitude: number,
	locationName: string,
): string {
	if (typeof navigator === 'undefined') {
		return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${latitude},${longitude}`)}`;
	}

	const coordinatePair = `${latitude},${longitude}`;
	const isAppleDevice =
		/iphone|ipad|ipod|macintosh|mac os x|macintel|macppc/i.test(
			navigator.userAgent,
		) ||
		/macintosh|macintel|macppc/i.test(navigator.platform) ||
		(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
	const isAndroidDevice = /android/i.test(navigator.userAgent);

	if (isAppleDevice) {
		return `https://maps.apple.com/?ll=${coordinatePair}&q=${encodeURIComponent(locationName || coordinatePair)}`;
	}

	if (isAndroidDevice) {
		const androidQuery = locationName
			? `${coordinatePair}(${encodeURIComponent(locationName).replace(/%20/g, '+')})`
			: coordinatePair;
		return `geo:0,0?q=${androidQuery}`;
	}

	return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinatePair)}`;
}
