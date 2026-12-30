/**
 * Axes, modes and the project registration that lets every define…() check
 * names from other files. Register once in tfs.config.ts:
 *
 *   declare module 'three-forma-styli' {
 *     interface Register { axes: typeof axes; colors: typeof colors; fonts: typeof fonts }
 *   }
 */

export interface Register {}

export type AxisCatalogue = Readonly<
	Record<
		string,
		{
			readonly modes: readonly [string, ...string[]];
			readonly activation: {
				/** Set on `<html>`, or on any element for everything inside it. */
				readonly attribute: string;
				/** Mode → the media query that selects it while `<html>` names no mode; the last match wins. */
				readonly media?: Readonly<Record<string, string>>;
			};
		}
	>
>;

/** Rejects media queries for modes the axis does not have. */
type MediaCheck<T> = {
	readonly [A in keyof T]: T[A] extends {
		readonly modes: readonly (infer Mode)[];
		readonly activation: { readonly media: infer Media };
	}
		? {
				readonly activation: {
					readonly media: { readonly [M in keyof Media]: M extends Mode ? Media[M] : never };
				};
			}
		: unknown;
};

/** The project's axes once registered; any axis/mode names before that. */
export type Axes = Register extends { readonly axes: infer A extends AxisCatalogue }
	? A
	: AxisCatalogue;

/** Named mode entries supply only changes. */
export type ModeCatalogue<Fields> = {
	readonly [Axis in keyof Axes]?: {
		readonly [Mode in Axes[Axis]['modes'][number]]?: Fields;
	};
};

/** Rejects axis or mode names that axes.ts does not register. */
export type ModesCheck<T> = T extends { readonly modes: infer M }
	? {
			readonly modes: {
				readonly [A in keyof M]: A extends keyof Axes
					? {
							readonly [Mode in keyof M[A]]: Mode extends Axes[A]['modes'][number]
								? M[A][Mode]
								: never;
						}
					: never;
			};
		}
	: unknown;

export function defineAxes<const T extends AxisCatalogue>(axes: T & MediaCheck<T>): T {
	return axes;
}
