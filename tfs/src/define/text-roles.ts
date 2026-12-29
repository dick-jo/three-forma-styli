import type { FONT_STYLES, LO_HI_POSITIONS, Sized, TEXT_TRANSFORMS } from '../const.js';
import type { Axes, Register } from './axes.js';

/** The project's font names once registered; any name before that. */
type FontName = Register extends { readonly fonts: infer F } ? Extract<keyof F, string> : string;

type WeightName = (typeof LO_HI_POSITIONS)[number];

type RangeWeights = {
	readonly min: number;
	readonly lo?: number;
	readonly hi?: number;
	readonly max: number;
};

type Measurements = {
	readonly fontSize: 'min' | number;
	readonly lineHeight: number;
	readonly letterSpacing: number;
};

type RoleBase = {
	readonly font: FontName;
	readonly textTransform?: (typeof TEXT_TRANSFORMS)[number];
	readonly styles?: readonly (typeof FONT_STYLES)[number][];
};

/** One weight: role-wide; sizes never name it. */
type ScalarRole = RoleBase & {
	readonly weights: number;
	readonly sizes: Sized<Measurements & { readonly weight?: never }>;
};

/** Several weights: every size states the one it uses. */
type RangeRole<Weights extends RangeWeights> = RoleBase & {
	readonly weights: Weights;
	readonly sizes: Sized<Measurements & { readonly weight: Extract<keyof Weights, WeightName> }>;
};

type SizesOf<Role> = Role extends { readonly sizes: infer S } ? S : never;
type Row = Measurements & { readonly weight?: WeightName };

/** Modes change values in existing sizes; never font, weights, styles or which sizes exist. */
type RoleModes<Role> = Role extends { readonly modes: infer M }
	? {
			readonly modes: {
				readonly [A in keyof M]: A extends keyof Axes
					? {
							readonly [Mode in keyof M[A]]: Mode extends Axes[A]['modes'][number]
								? M[A][Mode] extends { readonly sizes: infer S }
									? {
											readonly sizes: {
												readonly [K in keyof S]: K extends keyof SizesOf<Role>
													? Partial<Row>
													: never;
											};
										}
									: never
								: never;
						}
					: never;
			};
		}
	: { readonly modes?: never };

type CheckRoles<Roles> = {
	[R in keyof Roles]: (Roles[R] extends { readonly weights: infer W }
		? W extends number
			? ScalarRole
			: W extends RangeWeights
				? RangeRole<W>
				: never
		: never) &
		RoleModes<Roles[R]>;
};

/** Each role: --text-{name}-* and .text--{name}, one row per size. */
export function defineTextRoles<const Roles extends Record<string, unknown>>(
	roles: Roles & CheckRoles<Roles>
): Roles {
	return roles;
}
