import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { RoadScene } from './RoadScene';
import { SkyScene } from './SkyScene';
import type { SkyState } from '../types';

const daySky: SkyState = {
	background: 'day',
	color: '#444',
	isNight: false,
	isTwilight: false,
	sunPosition: { left: '50%', top: '50%' },
	moonPosition: { left: '40%', top: '30%' },
	moonPhase: '🌕',
};

const nightSky: SkyState = {
	...daySky,
	isNight: true,
	moonPhase: '🌒',
};

describe('RoadScene', () => {
	it('reflects bus and headlight visibility in its markup', () => {
		const hiddenBus = renderToStaticMarkup(
			<RoadScene hasBus={false} headlightsOn={false} stopVisible={false} />,
		);
		const visibleBus = renderToStaticMarkup(
			<RoadScene hasBus headlightsOn stopVisible={false} />,
		);

		expect(hiddenBus).toContain('class="bus hidden"');
		expect(hiddenBus).toContain('class="headlight-beam"');
		expect(visibleBus).toContain('class="bus"');
		expect(visibleBus).toContain('class="headlight-beam on"');
	});
});

describe('SkyScene', () => {
	it('shows the sun for daytime and keeps the star canvas hidden', () => {
		const markup = renderToStaticMarkup(<SkyScene sky={daySky} />);

		expect(markup).toContain('class="star-canvas"');
		expect(markup).toContain('style="display:none"');
		expect(markup).toContain('☀️');
	});

	it('shows the moon and star canvas at night', () => {
		const markup = renderToStaticMarkup(<SkyScene sky={nightSky} />);

		expect(markup).toContain('style="display:block"');
		expect(markup).toContain('🌒');
	});
});
