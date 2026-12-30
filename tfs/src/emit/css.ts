import { GENERATED_HEADER } from '../const.js';
import type { ModalValues, ResolvedSystem } from '../resolve/index.js';
import type { Polarity } from '../runtime/luminance.js';
import { COLOR_SCHEMES } from '../runtime/theme.js';
import { familiesOf } from './families.js';
import { tokensFor, type FontStacks, type Token } from './tokens.js';

type Values = ReadonlyMap<string, string>;

const REFERENCE = /var\(--([a-z0-9-]+)\)/g;

function toMap(tokens: readonly Token[]): Values {
	return new Map(tokens.map((token) => [token.name, token.value]));
}

function block(
	selector: string,
	names: readonly string[],
	values: Values,
	colorScheme?: string,
	comments: Values = new Map()
): string {
	const lines = [
		...(colorScheme ? [`\tcolor-scheme: ${colorScheme};`] : []),
		...names.flatMap((name) => [
			...(comments.has(name) ? [`\t/* ${comments.get(name)} */`] : []),
			`\t--${name}: ${values.get(name)};`,
		]),
	];
	return lines.length === 0 ? '' : `${selector} {\n${lines.join('\n')}\n}\n`;
}

/** `normal` where no polarity is set, so a nested mode without one still resets the scheme. */
function colorScheme(values: ModalValues): string {
	const polarity = values.colors?.polarity as Polarity | undefined;
	return polarity ? COLOR_SCHEMES[polarity] : 'normal';
}

function modeSelector(attribute: string, mode: string): string {
	return `[${attribute}="${mode}"]`;
}

/** Rules for whoever opens tokens.css instead of the guide. */
const RULES = `/*
 * Use only these names; never invent one or hard-code a value they cover.
 * Light, dark and size changes happen by themselves when a mode is set.
 * Text takes a class from typography.css. The comments say what each name is for.
 */
`;

/**
 * tokens.css: every token on :root, then one block per mode.
 *
 * A custom property that references another is evaluated where it is declared, so
 * when a mode changes a token, everything referring to it is re-declared in that
 * mode's block. Each block declares every token its axis controls, so selecting a
 * mode with no changes (e.g. `regular`) restores ordinary values inside another mode.
 *
 * A token whose own value follows one axis but whose references follow another (a
 * Shadow's shape follows Size while its colour follows Scheme) also gets combined
 * selectors, so the other axis never resets its shape. They follow the nearest
 * ancestor's mode through one level of re-nesting on the same axis
 * (small → regular → light); deeper same-axis re-nesting is not supported.
 *
 * A mode with a media query also applies while the root names no mode of its axis (no
 * attribute, or a value that is not a mode, such as `system`). Its `@media` block sets
 * only the tokens its axis owns; whatever refers to them is evaluated on the root anyway.
 * Another axis's block re-declares some of those tokens with ordinary values, so they are
 * set again there; where a mode of this axis is named, the combined selectors outrank that.
 * `:where()` keeps the root selector as weak as `:root`, so the app can still override it;
 * the `@media` blocks come last, so they win over the mode blocks.
 *
 * `color-scheme` follows colour polarity the same way: on :root, and on every mode
 * of the axis that changes polarity, so `light-dark()` and native controls match
 * the nearest palette.
 */
export function emitTokensCss(resolved: ResolvedSystem, stacks: FontStacks = {}): string {
	const ordinaryTokens = tokensFor(resolved, resolved.ordinary, stacks);
	const names = ordinaryTokens.map((token) => token.name);
	const ordinary = toMap(ordinaryTokens);
	const modes = resolved.modes.map((mode) => ({
		...mode,
		tokens: toMap(tokensFor(resolved, mode.values, stacks)),
	}));
	const axes = [...new Set(modes.map((mode) => mode.axis))];

	// Which axis changes each token's own value.
	const ownAxis = new Map<string, string>();
	for (const mode of modes) {
		for (const name of names)
			if (mode.tokens.get(name) !== ordinary.get(name)) ownAxis.set(name, mode.axis);
	}

	// Tokens that refer, directly or through others, to any of `changed`.
	const referencedBy = new Map<string, string[]>();
	for (const [name, value] of ordinary) {
		for (const [, referenced] of value.matchAll(REFERENCE))
			referencedBy.set(referenced!, [...(referencedBy.get(referenced!) ?? []), name]);
	}
	const dependents = (changed: ReadonlySet<string>): Set<string> => {
		const found = new Set<string>();
		const queue = [...changed];
		while (queue.length > 0) {
			for (const dependent of referencedBy.get(queue.pop()!) ?? []) {
				if (!found.has(dependent) && !changed.has(dependent))
					(queue.push(dependent), found.add(dependent));
			}
		}
		return found;
	};

	const polarityAxis = resolved.modes.find(
		(mode) => mode.values.colors?.polarity !== resolved.ordinary.colors?.polarity
	)?.axis;
	const rootScheme = resolved.ordinary.colors?.polarity
		? colorScheme(resolved.ordinary)
		: undefined;

	const reach = new Map(
		axes.map((axis) => {
			const own = new Set(names.filter((name) => ownAxis.get(name) === axis));
			return [axis, { own, following: dependents(own) }];
		})
	);

	const purposes = new Map(
		familiesOf(resolved, ordinaryTokens).flatMap(({ purpose, tokens }) =>
			purpose === undefined || tokens.length === 0 ? [] : [[tokens[0]!, purpose] as const]
		)
	);
	let css = `${GENERATED_HEADER}${RULES}${block(':root', names, ordinary, rootScheme, purposes)}`;
	let combined = '';
	let media = '';
	for (const axis of axes) {
		const axisModes = modes.filter((mode) => mode.axis === axis);
		const { own, following } = reach.get(axis)!;
		const declared = names.filter((name) => own.has(name) || following.has(name));
		for (const mode of axisModes) {
			const values = new Map(
				declared.map((name) => [name, (own.has(name) ? mode.tokens : ordinary).get(name)!])
			);
			const scheme = axis === polarityAxis ? colorScheme(mode.values) : undefined;
			css += block(modeSelector(mode.attribute, mode.mode), declared, values, scheme);
		}
		const inner = `[${axisModes[0]!.attribute}]`;
		for (const other of modes.filter((mode) => mode.axis !== axis)) {
			const both = names.filter((name) => following.has(name) && ownAxis.get(name) === other.axis);
			const outer = modeSelector(other.attribute, other.mode);
			const anyOuter = `[${other.attribute}]`;
			// Same element, or a descendant whose nearest `other` axis ancestor is this mode.
			const nested = `${outer} ${inner}:not(${anyOuter}):not(${outer} ${anyOuter}:not(${outer}) ${inner})`;
			combined += block(`${outer}${inner},\n${nested}`, both, other.tokens);
		}

		const named = axisModes.map((mode) => modeSelector(mode.attribute, mode.mode));
		// In authored order: where two queries match, the later one wins.
		for (const [name, query] of Object.entries(resolved.input.axes[axis]!.activation.media ?? {})) {
			const { tokens, values } = axisModes.find((mode) => mode.mode === name)!;
			const scheme = axis === polarityAxis ? colorScheme(values) : undefined;
			let rules = block(`:root:where(:not(${named.join(', ')}))`, [...own], tokens, scheme);
			for (const other of axes.filter((other) => other !== axis)) {
				const { attribute } = resolved.input.axes[other]!.activation;
				const both = [...own].filter((name) => reach.get(other)!.following.has(name));
				rules += block(`[${attribute}]`, both, tokens);
			}
			if (rules) media += `@media ${query} {\n${rules.replace(/^(?=.)/gm, '\t')}}\n`;
		}
	}
	return css + combined + media;
}
