import { defineSpacing, defineGap } from 'three-forma-styli';

export const spacing = defineSpacing({
	unit: 'px',
	min: 4, // --sp-min
	step: 8, // --sp-n = 8 × n
	count: 12, // --sp-1 … --sp-12
	// Named ranges of positions, symmetric around base; they follow Spacing through modes.
	ranges: {
		'ctl-h': { min: 3, s: 4, base: 5, l: 6, max: 7 }, // --sp-ctl-h-min … --sp-ctl-h-max
		icon: { s: 2, base: 3, l: 4 }, // --sp-icon-s, --sp-icon, --sp-icon-l
	},
	modes: {
		size: {
			s: { min: 3, step: 6 },
			l: { min: 5, step: 10 },
		},
	},
});

// Each position points at a Spacing position and follows it through Size modes.
export const gap = defineGap({
	min: 'min',
	s: 1,
	l: 3,
	max: 6,
});
