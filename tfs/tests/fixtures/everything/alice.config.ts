// A theme: the same names as tfs.config.ts, some different values, its own output.
import { defineBorder, defineColors, defineConfig, defineFonts, oklch } from 'three-forma-styli';
import base from './tfs.config.js';

const { border, colors, fonts } = base.system;

export default defineConfig({
	extends: base,
	system: {
		border: defineBorder({ ...border, radius: { min: 'min', s: 2, l: 4, max: 6 } }),
		colors: defineColors({ ...colors, tokens: { ...colors.tokens, pri: oklch(0.78, 0.15, 150) } }),
		fonts: defineFonts({ ...fonts, sans: { name: 'Georgia', fallbacks: ['serif'] } }),
	},
	output: { directory: './generated/alice' },
});
