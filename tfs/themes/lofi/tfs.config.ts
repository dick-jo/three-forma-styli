// Low fidelity: the standard theme in grey, for sketching in Figma before colours are chosen.
// Every colour keeps its lightness and only loses its hue, so contrast is already right. The names
// are the standard theme's, so syncing a real design system into the same file later recolours it.
import { defineColors, defineConfig, defineFonts, type Oklch } from 'three-forma-styli';
import standard from '../standard/tfs.config.js';

const { colors } = standard.system;
const { light } = colors.modes.scheme;

function grey<Tokens extends Record<string, Oklch>>(tokens: Tokens): Tokens {
	return Object.fromEntries(
		Object.entries(tokens).map(([name, color]) => [name, { ...color, c: 0 }])
	) as Tokens;
}

export default defineConfig({
	extends: standard,
	system: {
		colors: defineColors({
			...colors,
			tokens: grey(colors.tokens),
			modes: { scheme: { light: { ...light, tokens: grey(light.tokens) } } },
		}),
		// Fonts Figma has: it cannot use system-ui, so the standard theme's prose and headings
		// would get no text styles.
		fonts: defineFonts({
			sans: { name: 'Inter', fallbacks: ['sans-serif'] },
			mono: { name: 'JetBrains Mono', fallbacks: ['monospace'] },
		}),
	},
	output: {
		directory: './generated/lofi',
		// The first mode of each is what a new Figma file shows. One size is enough to sketch with.
		figma: { modes: { scheme: ['light', 'dark'], size: ['regular'] } },
	},
});
