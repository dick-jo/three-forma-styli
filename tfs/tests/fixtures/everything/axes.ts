import { defineAxes } from 'three-forma-styli';

export const axes = defineAxes({
	scheme: {
		modes: ['dark', 'light'],
		activation: {
			attribute: 'data-scheme-mode',
			media: { light: '(prefers-color-scheme: light)' },
		},
	},
	size: {
		modes: ['regular', 's', 'l'],
		activation: {
			attribute: 'data-size-mode',
			media: { s: '(width < 40rem)', l: '(width >= 120rem)' },
		},
	},
});
