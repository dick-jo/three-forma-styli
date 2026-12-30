import { definePurposes } from 'three-forma-styli';

// What each name is for, one short line each. Agents read these in generated/guide.md.
// Add a line when you add a name; TFS already words its own (gap, layers, shadow directions…).
export const purposes = definePurposes({
	colors: {
		bg: 'page background; text on a solid fill',
		ev: 'surfaces raised off the page: cards, menus',
		ink: 'text and icons',
		neu: 'neutral accent: quiet buttons, borders',
		pri: 'the main action or highlight',
		pos: 'success',
		neg: 'errors and destructive actions',
		shd: 'shadows only',
	},
	colorGroups: {
		colorways: 'the hues a component can be tinted with',
	},
	spacing: {
		'ctl-h':
			'shared height for anything that can sit in a row with a button: inputs, selects, tabs, chips',
	},
	shadows: {
		glow: 'a soft glow around something highlighted',
	},
	time: {
		anim: 'longer animation: loaders, entrances',
	},
	easings: {
		neu: 'calm; most things',
		pri: 'overshoots a little: playful entrances',
		duo: 'constant speed: spinners, progress',
	},
	textRoles: {
		prose: 'sentences and paragraphs',
		heading: 'titles',
		label: 'buttons, tags, form labels',
	},
});
