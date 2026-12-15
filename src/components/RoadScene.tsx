import { useState } from 'react';
import { getStopTransitionDuration, ROAD_SPEED } from '../utils/busStatus';

interface RoadSceneProps {
	hasBus: boolean;
	headlightsOn: boolean;
	stopVisible: boolean;
	isChristmas: boolean;
	isNewYears: boolean;
}

export function RoadScene({
	hasBus,
	headlightsOn,
	stopVisible,
	isChristmas,
	isNewYears,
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
			{isChristmas && (
				<span className="road-snowman" aria-hidden="true">
					☃️
				</span>
			)}
			{isChristmas && (
				<span className="christmas-tree" aria-hidden="true">
					🎄
				</span>
			)}
			<div className={`bus-container${hasBus ? '' : ' hidden'}`}>
				<img className="bus" src="/bus.svg" alt="Bus" />
				{isChristmas && <span className="santa-hat" aria-hidden="true" />}
				{isNewYears && <span className="party-hat" aria-hidden="true" />}
			</div>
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
