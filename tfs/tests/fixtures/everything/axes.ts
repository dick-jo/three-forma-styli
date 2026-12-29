import { defineAxes } from 'three-forma-styli';

export const axes = defineAxes({
	scheme: {
		modes: ['dark', 'light'],
		activation: { attribute: 'data-scheme-mode' },
	},
	size: {
		modes: ['regular', 's', 'l'],
		activation: { attribute: 'data-size-mode' },
	},
});
