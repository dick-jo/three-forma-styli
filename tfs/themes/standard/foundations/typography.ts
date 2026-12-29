import { defineFonts, defineFontSize } from 'three-forma-styli';

export const fontSize = defineFontSize({
	unit: 'rem',
	min: 0.625, // --fs-min
	start: 0.75, // --fs-1
	step: 0.125, // --fs-n = start + step × (n − 1)
	count: 12,
	modes: {
		size: {
			s: { start: 0.6875 },
			l: { min: 0.6875, start: 0.8125 },
		},
	},
});

// File paths start from the folder tfs.config.ts is in.
export const fonts = defineFonts({
	// The platform's own interface font: nothing to load.
	sans: { name: 'system-ui', fallbacks: ['sans-serif'] },
	// JetBrains Mono, SIL Open Font License (fonts/OFL.txt).
	mono: {
		files: ['./fonts/JetBrainsMono[wght].ttf', './fonts/JetBrainsMono-Italic[wght].ttf'],
		category: 'mono',
	},
});
