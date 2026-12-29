import type { LAYER_BEHIND, LO_HI_X_POSITIONS } from '../const.js';

type LayersDraft = { readonly min: typeof LAYER_BEHIND } & Readonly<
	Record<Exclude<(typeof LO_HI_X_POSITIONS)[number], 'min'>, number>
>;

/** Stacking order within the page (--z-*). The page itself is 0 and has no token. */
export function defineLayers<const T extends LayersDraft>(layers: T): T {
	return layers;
}
