import js from '@eslint/js';
import globals from 'globals';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
	{
		ignores: ['dist/**', 'node_modules/**', '.vercel/**'],
	},
	js.configs.recommended,
	...tseslint.configs.recommended,
	{
		files: ['**/*.{ts,tsx,mts}'],
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node,
			},
		},
		plugins: {
			react,
			'react-hooks': reactHooks,
		},
		settings: {
			react: { version: 'detect' },
		},
		rules: {
			'react/jsx-uses-vars': 'error',
			...reactHooks.configs.recommended.rules,
			// Polling and arrival effects synchronize state from external events.
			'react-hooks/set-state-in-effect': 'off',
		},
	},
	{
		files: ['eslint.config.mjs'],
		languageOptions: {
			globals: globals.node,
		},
	},
);
