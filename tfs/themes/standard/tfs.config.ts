import { defineConfig } from 'three-forma-styli';
import { anatomy } from './anatomy.js';
import { axes } from './axes.js';
import { border } from './foundations/border.js';
import { clamp } from './foundations/clamp.js';
import { alpha, colors } from './foundations/color.js';
import { layers } from './foundations/layers.js';
import { easings, time } from './foundations/motion.js';
import { shadows } from './foundations/shadow.js';
import { gap, spacing } from './foundations/spacing.js';
import { fonts, fontSize } from './foundations/typography.js';
import { purposes } from './purposes.js';
import { textRoles } from './roles/text.js';

// Lets every define…() check mode, colour and font names across files while you type.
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
	// figma: {} also writes generated/figma.json for the TFS Figma plugin (all modes).
	output: { directory: './generated', figma: {} },
});
