import type { S_L_POSITIONS } from '../const.js';

type ClampDraft = { readonly unit: string } & Readonly<
	Record<(typeof S_L_POSITIONS)[number], number>
>;

/** The widest a block of content may get (--clamp-*): `width: min(100%, var(--clamp-l))`. */
export function defineClamp<const T extends ClampDraft>(clamp: T): T {
	return clamp;
}
