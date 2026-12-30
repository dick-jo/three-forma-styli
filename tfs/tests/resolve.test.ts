import { describe, expect, it } from 'vitest';
import { resolveSystem, TfsError, type SystemInput } from 'three-forma-styli';
import config from './fixtures/everything/tfs.config.js';

const system = config.system as unknown as SystemInput;

/** Resolve a changed copy of the everything-project and return the reported problems. */
function problems(change: (system: any) => void): string[] {
	const copy = structuredClone(system) as any;
	change(copy);
	try {
		resolveSystem(copy);
	} catch (error) {
		if (error instanceof TfsError)
			return error.issues.map((issue) => `${issue.path}: ${issue.message}`);
		throw error;
	}
	return [];
}

describe('the everything-project resolves', () => {
	const resolved = resolveSystem(system);

	it('expands a directional set into one set per direction', () => {
		const { ordinary, ranges } = resolved.ordinary.shadows!;
		expect(ordinary).toBeUndefined();
		expect(Object.keys(ranges)).toEqual(['down', 'up', 'left', 'right', 'glow-pri', 'glow-duo']);
		// lo[0]: offset 1, x 1 (shifts down/up), y 1 (shifts left/right).
		const at = (direction: string) => {
			const { x, y } = ranges[direction]!.lo![0]!;
			return [x, y];
		};
		expect(at('down')).toEqual([1, 1]);
		expect(at('up')).toEqual([1, -1]);
		expect(at('left')).toEqual([-1, 1]);
		expect(at('right')).toEqual([1, 1]);
		expect(ranges.down!.lo![0]).not.toHaveProperty('offset');
	});

	it('mode changes reach every direction', () => {
		const small = resolved.modes.find((m) => m.axis === 'size' && m.mode === 's')!.values;
		for (const direction of ['down', 'up', 'left', 'right'])
			expect(small.shadows!.ranges[direction]!.max![1]!.blur).toBe(32);
		expect(small.shadows!.ranges.up!.max![1]!.y).toBe(-12);
	});

	it('has one entry per registered mode', () => {
		expect(resolved.modes.map((mode) => `${mode.axis}.${mode.mode}`)).toEqual([
			'scheme.dark',
			'scheme.light',
			'size.regular',
			'size.s',
			'size.l',
		]);
		expect(resolved.modes[1]!.attribute).toBe('data-scheme-mode');
	});

	it('applies only the selected mode', () => {
		const mode = (axis: string, name: string) =>
			resolved.modes.find((m) => m.axis === axis && m.mode === name)!.values;
		expect(resolved.ordinary.spacing).toMatchObject({ min: 4, step: 8 });
		expect(mode('size', 's').spacing).toMatchObject({ min: 3, step: 6 });
		expect(mode('size', 'regular').spacing).toEqual(resolved.ordinary.spacing);
		expect(mode('scheme', 'light').spacing).toEqual(resolved.ordinary.spacing);
		expect(mode('scheme', 'light').colors!.tokens.pri).toEqual({
			mode: 'oklch',
			l: 0.45,
			c: 0.18,
			h: 285,
		});
		expect(mode('scheme', 'light').colors!.polarity).toBe('positive');
		expect(mode('size', 's').colors).toEqual(resolved.ordinary.colors);
		expect(mode('size', 'l').fontSize).toMatchObject({ min: 0.6875, start: 0.8125, step: 0.125 });
	});

	it('writes groups out as literal lists', () => {
		expect(resolved.groups).toEqual({ accents: ['pri', 'duo'] });
	});
});

describe('problems are reported with their path', () => {
	it.each([
		[
			'spacing min must stay below step in every mode',
			(s: any) => (s.spacing.modes.size.s.min = 7),
			'spacing.min (size: s): must be at least 0 and less than step 6 (got 7)',
		],
		[
			'gap must point at an existing spacing position',
			(s: any) => (s.gap.max = 13),
			"gap.max: must be 'min' or a Spacing position 1–12 (got 13)",
		],
		[
			'gap must increase',
			(s: any) => (s.gap.l = 1),
			'gap.l: must point past the previous position',
		],
		[
			'spacing range is symmetric around base',
			(s: any) => delete s.spacing.ranges.icon.l,
			'spacing.ranges.icon.s: needs l as well (sizes are symmetric around base)',
		],
		[
			'spacing range needs base',
			(s: any) => delete s.spacing.ranges.icon.base,
			'spacing.ranges.icon: needs base',
		],
		[
			'spacing range positions only',
			(s: any) => (s.spacing.ranges.icon.xl = 9),
			'spacing.ranges.icon.xl: is not one of min, s, base, l, max',
		],
		[
			'spacing range must point at an existing spacing position',
			(s: any) => (s.spacing.ranges['ctl-h'].max = 13),
			"spacing.ranges.ctl-h.max: must be 'min' or a Spacing position 1–12 (got 13)",
		],
		[
			'spacing range must increase',
			(s: any) => (s.spacing.ranges['ctl-h'].l = 4),
			'spacing.ranges.ctl-h.l: must point past the previous position',
		],
		[
			'spacing range names are identities',
			(s: any) => (s.spacing.ranges.Ctl = { base: 1 }),
			'spacing.ranges.Ctl: "Ctl" must be lowercase letters, digits and single hyphens, starting with a letter',
		],
		[
			'spacing ranges are not changed by modes',
			(s: any) => (s.spacing.modes.size.s.ranges = {}),
			'spacing.modes.size.s.ranges: cannot be changed by a mode',
		],
		[
			'an undefined size is a missing size',
			(s: any) => (s.spacing.ranges.icon.l = undefined),
			'spacing.ranges.icon.s: needs l as well (sizes are symmetric around base)',
		],
		[
			'unknown domains',
			(s: any) => (s.layer = {}),
			'layer: is not one of axes, alpha, colors, spacing, gap, border, clamp, shadows, layers, time, easings, fontSize, fonts, textRoles, anatomy, purposes',
		],
		[
			'misspelled fields',
			(s: any) => (s.spacing.range = { 'ctl-h': { base: 5 } }),
			'spacing.range: is not one of unit, min, step, count, ranges, modes',
		],
		[
			'misspelled fields inside entries',
			(s: any) => (s.shadows.lo[0].blurr = 2),
			'shadows.lo[0].blurr: is not one of x, y, offset, blur, spread, inset, color',
		],
		[
			'a purpose for a colour that does not exist',
			(s: any) => (s.purposes.colors.brand = 'the brand'),
			'purposes.colors.brand: there is no "brand"',
		],
		[
			'a purpose of more than one line',
			(s: any) => (s.purposes.colors.pri = 'one\ntwo'),
			'purposes.colors.pri: must be one line of text',
		],
		[
			'a misspelled purposes section',
			(s: any) => (s.purposes.roles = {}),
			'purposes.roles: is not one of colors, colorGroups, alpha, spacing, shadows, time, easings, textRoles, rank',
		],
		[
			'a media query for a mode the axis lacks',
			(s: any) => (s.axes.scheme.activation.media.lite = 'print'),
			'axes.scheme.activation.media.lite: "lite" is not a mode of scheme',
		],
		[
			'a misspelled media feature',
			(s: any) => (s.axes.scheme.activation.media.light = '(prefers-colour-scheme: light)'),
			'axes.scheme.activation.media.light: "prefers-colour-scheme" is not a media feature',
		],
		[
			'alpha must increase',
			(s: any) => (s.alpha.values.hi = 0.2),
			'alpha.values: hi (0.2) must be greater than lo (0.25)',
		],
		[
			'alpha max below 1',
			(s: any) => (s.alpha.values.max = 1),
			'alpha.values.max: must be less than 1',
		],
		[
			'colour channels in range',
			(s: any) => (s.colors.tokens.ink.l = 1.2),
			'colors.tokens.ink: must be oklch(l 0–1, c ≥ 0, h finite)',
		],
		[
			'prefix group must select something',
			(s: any) => (s.colors.groups.accents = { match: { prefix: 'zz-' } }),
			'colors.groups.accents: selects no colours',
		],
		[
			'one axis per value',
			(s: any) => (s.colors.modes.size = { s: { tokens: { pri: s.colors.tokens.pri } } }),
			'colors.tokens.pri: is changed by both scheme and size; a value may follow only one axis',
		],
		[
			'modes must be registered',
			(s: any) => (s.spacing.modes.size.xl = { step: 12 }),
			'spacing.modes.size.xl: "xl" is not a mode of size',
		],
		[
			'mode cannot change count',
			(s: any) => (s.spacing.modes.size.s.count = 10),
			'spacing.modes.size.s.count: cannot be changed by a mode',
		],
		[
			'font size min below start in every mode',
			(s: any) => (s.fontSize.modes.size.l.min = 0.9),
			'fontSize.min (size: l): must be greater than 0 and less than start 0.8125 (got 0.9)',
		],
		[
			'role sizes grow',
			(s: any) => (s.textRoles.label.sizes.l.fontSize = 2),
			'textRoles.label.sizes.l.fontSize: must be larger than base',
		],
		[
			'role weight must be offered',
			(s: any) => (s.textRoles.label.sizes.base.weight = 'mid'),
			'textRoles.label.sizes.base.weight: must be one of min, lo, hi, max',
		],
		[
			'role sizes are symmetric around base',
			(s: any) => delete s.textRoles.label.sizes.min,
			'textRoles.label.sizes.max: needs min as well (sizes are symmetric around base)',
		],
		[
			'shadow blur not negative',
			(s: any) => (s.shadows.lo[0].blur = -1),
			'shadows.lo[0].blur: must be 0 or more',
		],
		[
			'shadow colour exists',
			(s: any) => (s.shadows.min[0].color.color = 'nope'),
			'shadows.min[0].color: "nope" is not a colour',
		],
		[
			'offset needs directions',
			(s: any) => {
				delete s.shadows.directions;
			},
			'shadows.min[0].offset: needs directions on its set (or use x and y)',
		],
		[
			'directions need offset',
			(s: any) => delete s.shadows.hi[0].offset,
			'shadows.hi[0].offset: must be a finite number',
		],
		[
			'only real directions',
			(s: any) => (s.shadows.directions = ['down', 'north']),
			'shadows.directions[1]: "north" is not a direction (down, up, left, right)',
		],
		[
			'no direction twice',
			(s: any) => (s.shadows.directions = ['down', 'down']),
			'shadows.directions[1]: "down" is listed twice',
		],
		[
			'down/up take y from offset',
			(s: any) => (s.shadows.directions = ['down', 'up']),
			'shadows.lo[0].y: down/up take y from offset; use x to shift sideways',
		],
		[
			'left/right take x from offset',
			(s: any) => (s.shadows.directions = ['left', 'right']),
			'shadows.lo[0].x: left/right take x from offset; use y to shift',
		],
		[
			'expanded names never collide',
			(s: any) => (s.shadows.ranges.up = s.shadows.ranges['glow-pri']),
			'shadows: two sets would both be named "up"; rename a range',
		],
		[
			'modes cannot change directions',
			(s: any) => (s.shadows.modes.size.s.ranges = { 'glow-pri': { directions: ['up'] } }),
			'shadows.modes.size.s.ranges.glow-pri.directions: cannot be changed by a mode',
		],
		[
			'mode layers follow the set kind',
			(s: any) =>
				(s.shadows.modes.size.s.max[0] = { x: 0, y: 2, blur: 4, color: { color: 'shd' } }),
			'shadows.modes.size.s.max[0].offset: must be a finite number',
		],
		[
			'layers increase',
			(s: any) => (s.layers.hi = 2),
			'layers: hi (2) must be greater than lo (2)',
		],
		[
			'only layers.min goes behind the page',
			(s: any) => (s.layers['lo-x'] = -1),
			'layers.lo-x: is required and must be a whole number 1–12, above the page (0)',
		],
		[
			'layers.min stays behind the page',
			(s: any) => (s.layers.min = 0),
			'layers.min: must be -1, just behind the page (0)',
		],
		[
			'every layer is required',
			(s: any) => delete s.layers['hi-x'],
			'layers.hi-x: is required and must be a whole number 1–12, above the page (0)',
		],
		[
			'layers stop at 12',
			(s: any) => (s.layers.max = 9999),
			'layers.max: is required and must be a whole number 1–12, above the page (0)',
		],
		[
			'layers have no names of their own',
			(s: any) => (s.layers.sticky = 3),
			'layers.sticky: is not one of min, lo-x, lo, hi, hi-x, max',
		],
		[
			'clamp increases',
			(s: any) => (s.clamp.l = 900),
			'clamp: l (900) must be greater than s (960)',
		],
		[
			'clamp needs every position',
			(s: any) => delete s.clamp.max,
			'clamp.max: must be a finite number (got undefined)',
		],
		['clamp widths are real', (s: any) => (s.clamp.min = 0), 'clamp.min: must be more than 0'],
		[
			'clamp units exist',
			(s: any) => (s.clamp.unit = 'pixels'),
			'clamp.unit: "pixels" is not a supported CSS length unit',
		],
		[
			'clamp has no modes',
			(s: any) => (s.clamp.modes = {}),
			'clamp.modes: is not one of unit, min, s, l, max',
		],
		[
			'clrway names a colour group',
			(s: any) => (s.anatomy.clrway = 'hues'),
			'anatomy.clrway: "hues" is not a colour group',
		],
		[
			'ranks are listed once',
			(s: any) => (s.anatomy.rank = ['pri', 'pri']),
			'anatomy.rank: lists a rank twice',
		],
		[
			'ranks are CSS-safe',
			(s: any) => s.anatomy.rank.push('Loud'),
			'anatomy.rank: "Loud" must be lowercase letters, digits and single hyphens, starting with a letter',
		],
		[
			'anatomy is a fixed set of choices',
			(s: any) => (s.anatomy.emphasis = ['hi']),
			'anatomy.emphasis: is not one of rank, clrway, fit',
		],
		[
			'purposes for ranks exist',
			(s: any) => (s.purposes.rank.pen = 'faint'),
			'purposes.rank.pen: there is no "pen"',
		],
		[
			'time increases',
			(s: any) => (s.time.values.hi = 50),
			'time.values: hi (50) must be greater than lo (100)',
		],
		[
			'linear easing inputs ordered',
			(s: any) =>
				(s.easings.duo = {
					type: 'linear',
					value: [
						[0, 0],
						[0.6, 0.5],
						[0.4, 1],
					],
				}),
			'easings.duo[2]: inputs must not go backwards',
		],
		[
			'font files are fonts',
			(s: any) => (s.fonts.sans.files = ['./notes.txt']),
			'fonts.sans.files: "./notes.txt" must be .woff2, .woff, .ttf or .otf',
		],
		[
			'identities are CSS-safe',
			(s: any) => (s.colors.tokens.Pri = s.colors.tokens.pri),
			'colors.tokens.Pri: "Pri" must be lowercase letters, digits and single hyphens, starting with a letter',
		],
		[
			'dependencies present',
			(s: any) => delete s.alpha,
			'colors: needs alpha (every colour gets an alpha ramp)',
		],
	])('%s', (_name, change, expected) => {
		expect(problems(change)).toContain(expected);
	});

	it('reports a layer problem once, at the authored path, not per direction', () => {
		expect(problems((s) => (s.shadows.min[0].blur = -1))).toEqual([
			'shadows.min[0].blur: must be 0 or more',
		]);
	});

	it('reports every problem at once', () => {
		const found = problems((s) => {
			s.gap.max = 13;
			s.time.values.hi = 50;
			s.shadows.lo[0].blur = -1;
		});
		expect(found).toHaveLength(3);
	});

	it('does not repeat an ordinary problem for every mode', () => {
		expect(problems((s) => (s.border.width.value = -1))).toEqual([
			'border.width.value: must be 0 or more',
		]);
	});
});
