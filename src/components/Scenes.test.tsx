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
			<RoadScene
				hasBus={false}
				headlightsOn={false}
				stopVisible={false}
				isChristmas={false}
			/>,
		);
		const visibleBus = renderToStaticMarkup(
			<RoadScene hasBus headlightsOn stopVisible={false} isChristmas={false} />,
		);

		expect(hiddenBus).toContain('class="bus-container hidden"');
		expect(hiddenBus).toContain('class="headlight-beam"');
		expect(visibleBus).toContain('class="bus-container"');
		expect(visibleBus).toContain('class="headlight-beam on"');
	});

	it('adds a snowman and Santa hat to the Christmas road scene', () => {
		const markup = renderToStaticMarkup(
			<RoadScene hasBus headlightsOn={false} stopVisible={false} isChristmas />,
		);

		expect(markup).toContain('class="road-snowman"');
		expect(markup).toContain('class="santa-hat"');
		expect(markup).toContain('class="christmas-tree"');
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
