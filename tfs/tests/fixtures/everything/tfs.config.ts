import { defineConfig } from 'three-forma-styli';
import { anatomy } from './anatomy.js';
import { axes } from './axes.js';
import { alpha, colors } from './foundations/color.js';
import { spacing, gap } from './foundations/spacing.js';
import { border } from './foundations/border.js';
import { clamp } from './foundations/clamp.js';
import { shadows } from './foundations/shadow.js';
import { layers } from './foundations/layers.js';
import { time, easings } from './foundations/motion.js';
import { fonts, fontSize } from './foundations/typography.js';
import { textRoles } from './roles/text.js';
import { purposes } from './purposes.js';

// Lets every define…() check mode, colour and font names across files while typing.
declare module 'three-forma-styli' {
	interface Register {
		axes: typeof axes;
		colors: typeof colors;
		fonts: typeof fonts;
	}
}

export default defineConfig({
	system: {
		axes,
		alpha,
		colors,
		spacing,
		gap,
		border,
		clamp,
		shadows,
		layers,
		time,
		easings,
		fontSize,
		fonts,
		textRoles,
		anatomy,
		purposes,
	},
	runtime: {
		// Colours customers may set in their own themes at runtime.
		colorThemes: { colors: ['bg', 'ev', 'ink', 'neu', 'pri', 'duo'] },
	},
	output: { directory: './generated' },
});
