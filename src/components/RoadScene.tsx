import { useState } from 'react';
import { getStopTransitionDuration, ROAD_SPEED } from '../utils/busStatus';

interface RoadSceneProps {
	hasBus: boolean;
	headlightsOn: boolean;
	stopVisible: boolean;
}

export function RoadScene({
	hasBus,
	headlightsOn,
	stopVisible,
}: RoadSceneProps) {
	const [roadMoving, setRoadMoving] = useState(true);
	const roadStyle: React.CSSProperties & {
		'--road-animation-duration': string;
	} = {
		'--road-animation-duration': `${32 / ROAD_SPEED}s`,
	};
	const stopTransitionDuration = stopVisible
		? getStopTransitionDuration()
		: null;

	return (
		<div className={`road${roadMoving ? '' : ' stopped'}`} style={roadStyle}>
			<img
				className={`bus${hasBus ? '' : ' hidden'}`}
				src="/bus.svg"
				alt="Bus"
			/>
			<div
				className={`headlight-beam${headlightsOn ? ' on' : ''}`}
				aria-hidden="true"
			/>
			<div
				className={`bus-stop${stopVisible ? ' visible' : ''}`}
				style={
					stopTransitionDuration === null
						? undefined
						: { transitionDuration: `${stopTransitionDuration}s` }
				}
				onTransitionEnd={(event) => {
					if (stopVisible && event.propertyName === 'left') {
						setRoadMoving(false);
					}
				}}
				aria-hidden="true"
			>
				🚏
			</div>
		</div>
	);
}
