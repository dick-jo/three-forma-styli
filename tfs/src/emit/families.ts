import {
	LO_HI_POSITIONS,
	LO_HI_X_POSITIONS,
	PREFIXES as P,
	S_L_POSITIONS,
	type SHADOW_DIRECTIONS,
} from '../const.js';
import type { ResolvedSystem } from '../resolve/index.js';
import { name } from './format.js';
import { sizedName, sizesInOrder } from './names.js';
import type { Token } from './tokens.js';

type FamilyKind = 'alpha' | 'color' | 'space' | 'depth' | 'motion' | 'fontSize' | 'text';

/** Tokens that share one purpose, and how to write their names. */
export type Family = {
	readonly kind: FamilyKind;
	/** The authored or fixed name, e.g. `pri`, `ctl-h`, `down`. */
	readonly label: string;
	/** `--gap-{p}`; `{p}` stands for a position. */
	readonly pattern: string;
	/** Position → token. The unsuffixed one is ''. */
	readonly positions: readonly (readonly [position: string, token: string])[];
	/** Undefined where the author chose the name and has not said. */
	readonly purpose: string | undefined;
	/** Every token covered, first to last. */
	readonly tokens: readonly string[];
};

const LAYER_PURPOSES: Record<(typeof LO_HI_X_POSITIONS)[number], string> = {
	min: 'behind the page: decorative backdrops',
	'lo-x': 'lifted within the content: hover cards',
	lo: 'sticky section and table headers',
	hi: 'fixed site header, nav and bottom bars',
	'hi-x': 'anchored popups: menus, dropdowns, tooltips',
	max: 'skip link; above everything',
};

const DIRECTION_PURPOSES: Record<(typeof SHADOW_DIRECTIONS)[number], string> = {
	down: 'elevation: cards, menus, most things',
	up: 'surfaces at the bottom edge: bottom sheets',
	left: 'surfaces at the right edge: drawers',
	right: 'surfaces at the left edge: drawers',
};

/** Every token in the system, grouped by purpose. What TFS names, TFS words. */
export function familiesOf(resolved: ResolvedSystem, tokens: readonly Token[]): Family[] {
	const { input } = resolved;
	const said = (section: string, key: string) => input.purposes?.[section]?.[key];
	const families: Family[] = [];
	const add = (
		kind: FamilyKind,
		label: string,
		prefix: string,
		positions: readonly (string | number)[],
		purpose: string | undefined
	) => {
		const pairs = positions.map(
			(position) => [String(position), position === '' ? prefix : name(prefix, position)] as const
		);
		families.push({
			kind,
			label,
			pattern: positions.length === 1 && positions[0] === '' ? `--${prefix}` : `--${prefix}-{p}`,
			positions: pairs,
			purpose,
			tokens: pairs.map(([, token]) => token),
		});
	};
	const numbered = (count: number) => [
		'min',
		...Array.from({ length: count }, (_, index) => index + 1),
	];
	const withNon = ['non', ...LO_HI_X_POSITIONS];

	if (input.alpha) {
		add('alpha', '', P.alpha, withNon, 'opacity steps, as in the faded colours');
		for (const scale of Object.keys(input.alpha.scales ?? {}))
			add('alpha', scale, name(P.alpha, scale), withNon, said('alpha', scale));
	}
	for (const color of Object.keys(input.colors?.tokens ?? {})) {
		const ramp = withNon.map((step) => name(P.alpha, step));
		add('color', color, name(P.color, color), ['', ...ramp], said('colors', color));
	}
	if (input.gap)
		add('space', 'gap', P.gap, S_L_POSITIONS, 'space between and inside things: `gap`, `padding`');
	if (input.spacing) {
		const { count, ranges = {} } = input.spacing;
		add('space', '', P.spacing, numbered(count), 'width, height, icon size; not gap or padding');
		for (const [range, sizes] of Object.entries(ranges)) {
			const positions = sizesInOrder(sizes).map(([size]) => sizedName('', size).slice(1));
			add('space', range, name(P.spacing, range), positions, said('spacing', range));
		}
	}
	if (input.border) {
		add('space', 'radius', P.radius, S_L_POSITIONS, 'corner radius');
		add('space', 'width', P.width, [''], 'every border');
	}
	if (input.clamp)
		add(
			'space',
			'clamp',
			P.clamp,
			S_L_POSITIONS,
			'the widest a block may get: `width: min(100%, var(--clamp-l))`; `min` suits reading text; not CSS `clamp()`'
		);
	if (input.shadows) {
		type Set = { readonly directions?: readonly (keyof typeof DIRECTION_PURPOSES)[] };
		const { directions, ranges = {} } = input.shadows as Set & {
			readonly ranges?: Readonly<Record<string, Set>>;
		};
		if (directions) {
			for (const direction of directions) {
				const prefix = name(P.shadow, direction);
				add('depth', direction, prefix, LO_HI_POSITIONS, DIRECTION_PURPOSES[direction]);
			}
		} else if (input.shadows.min) add('depth', '', P.shadow, LO_HI_POSITIONS, 'elevation');
		for (const [range, set] of Object.entries(ranges)) {
			for (const direction of set.directions ?? ['']) {
				const label = direction ? name(range, direction) : range;
				add('depth', label, name(P.shadow, label), LO_HI_POSITIONS, said('shadows', range));
			}
		}
	}
	if (input.layers)
		for (const position of LO_HI_X_POSITIONS)
			add('depth', position, name(P.layer, position), [''], LAYER_PURPOSES[position]);
	if (input.time) {
		add('motion', '', P.time, LO_HI_POSITIONS, 'interface feedback: hovers, toggles, menus');
		for (const scale of Object.keys(input.time.scales ?? {}))
			add('motion', scale, name(P.time, scale), LO_HI_POSITIONS, said('time', scale));
	}
	for (const easing of Object.keys(input.easings ?? {}))
		add('motion', easing, name(P.easing, easing), [''], said('easings', easing));
	if (input.fontSize)
		add('fontSize', '', P.fontSize, numbered(input.fontSize.count), 'used by the text classes');

	// A role's tokens feed its classes; the class is what an app uses.
	const listed = new Set(families.flatMap((family) => family.tokens));
	const rest = tokens.map((token) => token.name).filter((token) => !listed.has(token));
	const roles = Object.keys(input.textRoles ?? {}).sort((a, b) => b.length - a.length);
	const roleOf = (token: string) =>
		roles.find((role) => `${token}-`.startsWith(`${name(P.text, role)}-`));
	for (const [role, { sizes }] of Object.entries(input.textRoles ?? {})) {
		families.push({
			kind: 'text',
			label: role,
			pattern: `--${name(P.text, role)}-{p}`,
			positions: sizesInOrder(sizes).map(([size]) => [size, name(P.text, sizedName(role, size))]),
			purpose: said('textRoles', role),
			tokens: rest.filter((token) => roleOf(token) === role),
		});
	}
	return families;
}
