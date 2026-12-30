// Each @ts-expect-error proves TypeScript rejects the mistake while typing.
// An unused directive fails typecheck, so every case must keep failing.
import {
	defineAnatomy,
	defineAxes,
	defineClamp,
	defineColors,
	defineFontSize,
	defineGap,
	defineLayers,
	definePurposes,
	defineShadows,
	defineSpacing,
	defineTextRoles,
	defineTime,
	oklch,
} from 'three-forma-styli';

const c = oklch(0.5, 0, 0);
const m = { fontSize: 2, lineHeight: 1.2, letterSpacing: 0 } as const;

// ---- Modes ----

defineAxes({
	scheme: {
		modes: ['dark', 'light'],
		// @ts-expect-error `lite` is not one of the axis's modes.
		activation: { attribute: 'data-scheme-mode', media: { lite: '(prefers-color-scheme: light)' } },
	},
});

defineSpacing({
	unit: 'px',
	min: 4,
	step: 8,
	count: 12,
	// @ts-expect-error `xl` is not a registered size mode.
	modes: { size: { xl: { step: 12 } } },
});

// @ts-expect-error `density` is not a registered axis.
defineGap({ min: 'min', s: 1, l: 2, max: 3, modes: { density: { s: { max: 2 } } } });

// ---- Purposes ----

// @ts-expect-error `prii` is not a colour in the palette.
definePurposes({ colors: { prii: 'the main action' } });
// @ts-expect-error `tints` is not a colour group.
definePurposes({ colorGroups: { tints: 'tints' } });
// @ts-expect-error `colour` is not a section.
definePurposes({ colour: {} });

// ---- Anatomy and clamp ----

// @ts-expect-error `hues` is not a colour group.
defineAnatomy({ clrway: 'hues' });
// @ts-expect-error at least one rank.
defineAnatomy({ rank: [] });
// @ts-expect-error no `max`.
defineClamp({ unit: 'px', min: 640, s: 960, l: 1200 });

// ---- Spacing ranges: symmetric around base ----

// @ts-expect-error `s` without `l`.
defineSpacing({ unit: 'px', min: 4, step: 8, count: 12, ranges: { a: { s: 1, base: 2 } } });
// @ts-expect-error `min` without `max`.
defineSpacing({ unit: 'px', min: 4, step: 8, count: 12, ranges: { a: { min: 1, base: 2 } } });
// @ts-expect-error no `base`.
defineSpacing({ unit: 'px', min: 4, step: 8, count: 12, ranges: { a: { s: 1, l: 2 } } });

defineFontSize({
	unit: 'rem',
	min: 0.625,
	start: 0.75,
	step: 0.125,
	count: 12,
	// @ts-expect-error `huge` is not a registered size mode.
	modes: { size: { huge: { start: 1 } } },
});

// ---- Colours ----

// @ts-expect-error The group lists a colour the palette does not have.
defineColors({ tokens: { bg: c, pri: c }, groups: { accents: { identities: ['pri', 'tri'] } } });

defineColors({
	tokens: { bg: c, ink: c },
	constraints: {
		// @ts-expect-error The rule names a colour the palette does not have.
		luminance: { minimumLuminanceDelta: 0.3, backgroundColors: ['bgg'], foregroundColors: ['ink'] },
	},
});

// @ts-expect-error A mode cannot introduce a colour missing from the ordinary palette.
defineColors({ tokens: { bg: c }, modes: { scheme: { light: { tokens: { fg: c } } } } });

// ---- Layers ----

// @ts-expect-error every position is required.
defineLayers({ min: -1, lo: 2, hi: 4, max: 12 });
// @ts-expect-error `min` is always just behind the page.
defineLayers({ min: 0, 'lo-x': 1, lo: 2, hi: 4, 'hi-x': 6, max: 12 });

// ---- Shadow ----

defineShadows({
	unit: 'px',
	// @ts-expect-error `nope` is not a registered colour.
	min: [{ x: 0, y: 1, blur: 2, color: { color: 'nope' } }],
});

defineShadows({
	unit: 'px',
	// @ts-expect-error `half` is not an Alpha position.
	min: [{ x: 0, y: 1, blur: 2, color: { color: 'shd', alpha: 'half' } }],
});

// @ts-expect-error offset needs directions on its set.
defineShadows({ unit: 'px', min: [{ offset: 1, blur: 2, color: { color: 'shd' } }] });

defineShadows({
	unit: 'px',
	// @ts-expect-error `sideways` is not a direction.
	directions: ['sideways'],
	min: [{ offset: 1, blur: 2, color: { color: 'shd' } }],
	lo: [{ offset: 1, blur: 2, color: { color: 'shd' } }],
	hi: [{ offset: 1, blur: 2, color: { color: 'shd' } }],
	max: [{ offset: 1, blur: 2, color: { color: 'shd' } }],
});

// ---- Time ----

// @ts-expect-error Time needs all four values.
defineTime({ unit: 'ms', values: { min: 50, lo: 100, hi: 200 } });

// ---- Text roles ----

defineTextRoles({
	// @ts-expect-error `s` without `l`: sizes are symmetric around base.
	caption: { font: 'sans', weights: 400, sizes: { s: { ...m, fontSize: 1 }, base: m } },
});

defineTextRoles({
	// @ts-expect-error `serif` is not a declared font.
	quote: { font: 'serif', weights: 400, sizes: { base: m } },
});

defineTextRoles({
	// @ts-expect-error A one-weight role's sizes cannot name a weight.
	caption: { font: 'sans', weights: 400, sizes: { base: { ...m, weight: 'lo' } } },
});

defineTextRoles({
	// @ts-expect-error A several-weight role's size must state its weight.
	label: { font: 'mono', weights: { min: 400, max: 700 }, sizes: { base: m } },
});

defineTextRoles({
	badge: {
		font: 'mono',
		weights: { min: 500, max: 700 },
		// @ts-expect-error `hi` is not offered; only min and max.
		sizes: { base: { ...m, weight: 'hi' } },
	},
});

defineTextRoles({
	badge: {
		font: 'mono',
		weights: { min: 500, max: 700 },
		sizes: { base: { ...m, weight: 'min' } },
		// @ts-expect-error A mode cannot add a size the role does not have.
		modes: { size: { l: { sizes: { l: { lineHeight: 1 } } } } },
	},
});

defineTextRoles({
	badge: {
		font: 'mono',
		weights: { min: 500, max: 700 },
		sizes: { base: { ...m, weight: 'min' } },
		// @ts-expect-error A mode cannot change which weights exist.
		modes: { size: { s: { weights: { min: 400, max: 700 } } } },
	},
});

defineTextRoles({
	// @ts-expect-error Unknown physical style.
	code: { font: 'mono', weights: 400, styles: ['oblique'], sizes: { base: m } },
});
