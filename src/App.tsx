import { RoadScene } from './components/RoadScene';
import { SkyScene } from './components/SkyScene';
import { StatusHeading, StatusPanel } from './components/StatusPanel';
import { useBusStatus } from './hooks/useBusStatus';
import { useSky } from './hooks/useSky';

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
	const headlightsOn =
		sky?.isNight &&
		(screen === 'loading' ||
			screen === 'active' ||
			screen === 'not-close' ||
			screen === 'arrived');

	return (
		<main
			className={sky?.isNight ? 'app night' : 'app'}
			style={
				{
					background: sky?.background,
					'--copy-color': sky?.color ?? '#444',
				} as React.CSSProperties
			}
		>
			<SkyScene sky={sky} />
			<StatusHeading screen={screen} status={status} distance={distance} />
			<RoadScene
				hasBus={Boolean(status)}
				headlightsOn={Boolean(headlightsOn)}
				stopVisible={stopVisible}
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
