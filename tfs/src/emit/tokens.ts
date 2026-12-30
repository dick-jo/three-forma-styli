import { LO_HI_X_POSITIONS, LO_HI_POSITIONS, PREFIXES as P, S_L_POSITIONS } from '../const.js';
import { formatOklch } from '../runtime/oklch.js';
import type { Easing, ShadowLayer, ShadowLayerRange, SpacingRef } from '../resolve/input.js';
import type { ModalValues, ResolvedSystem } from '../resolve/index.js';
import { TfsError } from '../resolve/issues.js';
import { cssVar, length, name, num } from './format.js';
import { sizedName, sizesInOrder } from './names.js';

/** CSS font-family value for each role, from prepareFonts(). */
export type FontStacks = Readonly<Record<string, string>>;

/** One CSS custom property: name without the leading `--`, and its CSS value. */
export type Token = { readonly name: string; readonly value: string };

const ALPHA_WITH_NON = ['non', ...LO_HI_X_POSITIONS] as const;

function spacingRef(ref: SpacingRef): string {
	return cssVar(name(P.spacing, ref));
}

function layerCss(layer: ShadowLayer, unit: string): string {
	const color =
		layer.color.alpha === undefined
			? name(P.color, layer.color.color)
			: name(P.color, layer.color.color, P.alpha, layer.color.alpha);
	return [
		...(layer.inset ? ['inset'] : []),
		length(layer.x, unit),
		length(layer.y, unit),
		length(layer.blur, unit),
		...(layer.spread !== undefined ? [length(layer.spread, unit)] : []),
		cssVar(color),
	].join(' ');
}

function shadowTokens(prefix: string, range: ShadowLayerRange, unit: string): Token[] {
	return LO_HI_POSITIONS.map((position) => ({
		name: `${prefix}-${position}`,
		value: range[position]!.map((layer) => layerCss(layer, unit)).join(', '),
	}));
}

function easingCss(easing: Easing): string {
	if (easing.type === 'cubicBezier') return `cubic-bezier(${easing.value.map(num).join(', ')})`;
	const points = easing.value;
	const identity =
		points.length === 2 &&
		points[0]![0] === 0 &&
		points[0]![1] === 0 &&
		points[1]![0] === 1 &&
		points[1]![1] === 1;
	return identity
		? 'linear'
		: `linear(${points.map(([input, output]) => `${num(output!)} ${num(input! * 100)}%`).join(', ')})`;
}

/** Every token for one resolved selection, in a stable reading order. */
export function tokensFor(
	resolved: ResolvedSystem,
	values: ModalValues,
	stacks: FontStacks = {}
): Token[] {
	const { input } = resolved;
	const tokens: Token[] = [];
	const add = (name: string, value: string) => tokens.push({ name, value });

	if (input.alpha) {
		add(name(P.alpha, 'non'), '0');
		for (const position of LO_HI_X_POSITIONS)
			add(name(P.alpha, position), num(input.alpha.values[position]!));
		for (const [scaleName, scale] of Object.entries(input.alpha.scales ?? {})) {
			add(name(P.alpha, scaleName, 'non'), '0');
			for (const position of LO_HI_X_POSITIONS)
				add(name(P.alpha, scaleName, position), num(scale.values[position]!));
		}
	}
	if (values.colors && input.alpha) {
		const alpha = { non: 0, ...input.alpha.values } as Record<string, number>;
		for (const [colorName, color] of Object.entries(values.colors.tokens)) {
			add(name(P.color, colorName), formatOklch(color));
			for (const position of ALPHA_WITH_NON)
				add(name(P.color, colorName, P.alpha, position), formatOklch(color, alpha[position]));
		}
	}
	if (values.spacing) {
		const { unit, count, min, step } = values.spacing;
		add(name(P.spacing, 'min'), length(min, unit));
		for (let n = 1; n <= count; n++) add(name(P.spacing, n), length(step * n, unit));
		for (const [rangeName, range] of Object.entries(input.spacing?.ranges ?? {})) {
			for (const [size, ref] of sizesInOrder(range))
				add(sizedName(name(P.spacing, rangeName), size), spacingRef(ref));
		}
	}
	if (values.gap)
		for (const position of S_L_POSITIONS)
			add(name(P.gap, position), spacingRef(values.gap[position]));
	if (values.radius)
		for (const position of S_L_POSITIONS)
			add(name(P.radius, position), spacingRef(values.radius[position]));
	if (values.width) add(P.width, length(values.width.value, values.width.unit));
	if (input.clamp)
		for (const position of S_L_POSITIONS)
			add(name(P.clamp, position), length(input.clamp[position], input.clamp.unit));
	if (values.shadows) {
		const { unit, ordinary, ranges } = values.shadows;
		if (ordinary) tokens.push(...shadowTokens(P.shadow, ordinary, unit));
		for (const [rangeName, range] of Object.entries(ranges))
			tokens.push(...shadowTokens(name(P.shadow, rangeName), range, unit));
	}
	if (input.layers)
		for (const position of LO_HI_X_POSITIONS)
			add(name(P.layer, position), num(input.layers[position]!));
	if (input.time) {
		const scales = [
			[P.time, input.time] as const,
			...Object.entries(input.time.scales ?? {}).map(
				([scaleName, scale]) => [name(P.time, scaleName), scale] as const
			),
		];
		for (const [prefix, scale] of scales) {
			for (const position of LO_HI_POSITIONS)
				add(`${prefix}-${position}`, `${num(scale.values[position]!)}${scale.unit}`);
		}
	}
	if (input.easings)
		for (const [easingName, easing] of Object.entries(input.easings))
			add(name(P.easing, easingName), easingCss(easing));
	if (values.fontSize) {
		const { unit, count, min, start, step } = values.fontSize;
		add(name(P.fontSize, 'min'), length(min, unit));
		for (let n = 1; n <= count; n++) add(name(P.fontSize, n), length(start + step * (n - 1), unit));
	}

	if (input.textRoles && values.roleSizes) {
		for (const [role, definition] of Object.entries(input.textRoles)) {
			const stack = stacks[role];
			if (stack === undefined)
				throw new Error(`No font-family stack for role "${role}"; prepare fonts first.`);
			const prefix = name(P.text, role);
			add(name(prefix, 'font-family'), stack);
			if (typeof definition.weights !== 'number') {
				for (const [weightName, weight] of Object.entries(definition.weights)) {
					add(name(prefix, 'font-weight', weightName), String(weight));
				}
			}
			if (definition.textTransform) add(name(prefix, 'text-transform'), definition.textTransform);
			for (const [size, sizeRow] of sizesInOrder(values.roleSizes[role]!)) {
				const row = name(P.text, sizedName(role, size));
				const weight =
					typeof definition.weights === 'number'
						? String(definition.weights)
						: cssVar(name(prefix, 'font-weight', sizeRow.weight!));
				add(name(row, 'font-size'), cssVar(name(P.fontSize, sizeRow.fontSize)));
				add(name(row, 'font-weight'), weight);
				add(name(row, 'line-height'), num(sizeRow.lineHeight));
				add(
					name(row, 'letter-spacing'),
					sizeRow.letterSpacing === 0 ? '0' : `${num(sizeRow.letterSpacing)}em`
				);
				const part = (field: string) => cssVar(name(row, field));
				add(
					row,
					`normal ${part('font-weight')} ${part('font-size')}/${part('line-height')} ${cssVar(name(prefix, 'font-family'))}`
				);
			}
		}
	}

	const seen = new Set<string>();
	const collisions = tokens.flatMap((token) =>
		seen.has(token.name) ? [token.name] : (seen.add(token.name), [])
	);
	if (collisions.length > 0) {
		throw new TfsError(
			collisions.map((name) => ({
				path: `--${name}`,
				message: 'two different values produce this token name; rename one identity',
			}))
		);
	}
	return tokens;
}
