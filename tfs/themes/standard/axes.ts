import { defineAxes } from 'three-forma-styli';

export const axes = defineAxes({
	scheme: {
		modes: ['dark', 'light'],
		// Add `media: { light: '(prefers-color-scheme: light)' }` to follow the visitor's setting.
		activation: { attribute: 'data-scheme-mode' },
	},
	size: {
		modes: ['regular', 's', 'l'],
		activation: { attribute: 'data-size-mode' },
	},
});
