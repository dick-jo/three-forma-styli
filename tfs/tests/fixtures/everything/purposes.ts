import { definePurposes } from 'three-forma-styli';

// Everything but the colour `duo`, so the "not said" case is covered.
export const purposes = definePurposes({
	colors: {
		bg: 'page background',
		ev: 'surfaces raised off the page: cards, menus',
		ink: 'text and icons',
		neu: 'neutral accent: quiet buttons, borders',
		pri: 'the main action or highlight',
		shd: 'shadows only',
	},
	colorGroups: { accents: 'the hues a component can be tinted with' },
	spacing: {
		'ctl-h': 'shared height for anything that can sit in a row with a button',
		icon: 'icon size',
	},
	shadows: {
		'glow-pri': 'a glow around the main action',
		'glow-duo': 'a glow around the second accent',
	},
	time: { anim: 'longer animation' },
	easings: { neu: 'calm; most things', pri: 'overshoots a little', duo: 'constant speed' },
	textRoles: {
		prose: 'sentences and paragraphs',
		heading: 'titles',
		label: 'buttons, tags, form labels',
	},
	rank: { pri: 'the one main thing in view', duo: 'sits beside pri', tri: 'routine controls' },
});
