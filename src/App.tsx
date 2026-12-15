import { FireworksScene } from './components/FireworksScene';
import { RoadScene } from './components/RoadScene';
import { SkyScene } from './components/SkyScene';
import { StatusHeading, StatusPanel } from './components/StatusPanel';
import { useBusStatus } from './hooks/useBusStatus';
import { useSky } from './hooks/useSky';
import {
	isChristmasThemeActive,
	isNewYearsThemeActive,
} from './utils/seasonalTheme';

function App() {
	const {
		screen,
		status,
		location,
		distance,
		now,
		stopVisible,
		isStatusLoading,
	} = useBusStatus();
	const sky = useSky(location);
	const isChristmas = isChristmasThemeActive();
	const isNewYears = isNewYearsThemeActive();
	const headlightsOn =
		sky?.isNight &&
		(screen === 'loading' ||
			screen === 'active' ||
			screen === 'not-close' ||
			screen === 'arrived');

	return (
		<main
			className={`app${sky?.isNight ? ' night' : ''}${isChristmas ? ' christmas' : ''}`}
			style={
				{
					background: sky?.background,
					'--copy-color': sky?.color ?? '#444',
				} as React.CSSProperties
			}
		>
			{isChristmas && (
				<>
					<div className="christmas-snow" aria-hidden="true" />
					<div
						className="christmas-holly christmas-holly-left"
						aria-hidden="true"
					>
						<span className="holly-leaf" />
						<span className="holly-leaf" />
						<span className="holly-leaf" />
						<span className="holly-berries" />
					</div>
					<div
						className="christmas-holly christmas-holly-right"
						aria-hidden="true"
					>
						<span className="holly-leaf" />
						<span className="holly-leaf" />
						<span className="holly-leaf" />
						<span className="holly-berries" />
					</div>
				</>
			)}
			{isNewYears && <FireworksScene />}
			<SkyScene sky={sky} />
			<StatusHeading screen={screen} status={status} distance={distance} />
			<RoadScene
				hasBus={Boolean(status)}
				headlightsOn={Boolean(headlightsOn)}
				stopVisible={stopVisible}
				isChristmas={isChristmas}
				isNewYears={isNewYears}
			/>
			<StatusPanel
				screen={screen}
				status={status}
				now={now}
				isLoading={screen === 'loading' || isStatusLoading}
			/>
			<a
				href="https://www.geocaching.com/account/messagecenter?recipientId=6d39c562-596e-43d8-9bb0-6285f731f563&gcCode=GCBCF1A"
				className="help-link"
				target="_blank"
				rel="noreferrer"
			>
				Help
			</a>
		</main>
	);
}

export default App;
