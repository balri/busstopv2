import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('App', () => {
	it('renders the initial loading experience and help link', () => {
		const markup = renderToStaticMarkup(<App />);

		expect(markup).toContain('Finding the next bus...');
		expect(markup).toContain('Bus Status');
		expect(markup).toContain('>Help</a>');
	});
});
