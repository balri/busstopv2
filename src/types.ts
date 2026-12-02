export interface Coordinates {
	lat: number;
	lon: number;
}

export interface NearestStop {
	stopId: string;
	stopName: string;
	stopLat: number;
	stopLon: number;
	distance: number;
	routeIds: string[];
}

export interface StatusResponse {
	status: 'on_time' | 'late' | 'early';
	scheduledTime: number;
	estimatedTime: number;
	delay: number | null;
	keyword?: string | null;
	nearest: NearestStop;
}

export interface SkyState {
	background: string;
	color: string;
	isNight: boolean;
	isTwilight: boolean;
	sunPosition: React.CSSProperties;
	moonPosition: React.CSSProperties;
	moonPhase: string;
}

export type Screen =
	| 'loading'
	| 'active'
	| 'no-stop'
	| 'server-error'
	| 'no-location'
	| 'no-service'
	| 'error'
	| 'not-close'
	| 'arrived';
