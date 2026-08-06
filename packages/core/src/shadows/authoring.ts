import type {
	BoxShadowLayer,
	ShadowColorReference,
	ShadowComposite,
	TextShadowLayer,
} from '../types.js';
import { STRENGTH_RANGE_POSITIONS, type StrengthRangeIdentity } from '../grammar.js';

type ShadowKind = 'box' | 'text';
type LayerFor<Kind extends ShadowKind> = Kind extends 'box' ? BoxShadowLayer : TextShadowLayer;
type RangePosition = Exclude<StrengthRangeIdentity, 'base'>;

export interface DerivedShadowRangeValue<AnchorName extends string> {
	between: readonly [AnchorName, AnchorName];
	/** Position between the two anchors. Defaults to the midpoint. */
	at?: number;
	/** Required per layer when the two anchors use different semantic colors. */
	colors?: readonly ShadowColorReference[];
}

type ShadowAnchors<Kind extends ShadowKind> = Partial<
	Record<RangePosition, readonly LayerFor<Kind>[]>
> & {
	base: readonly LayerFor<Kind>[];
};

export interface DeriveShadowRangeInput<
	Kind extends ShadowKind,
	Anchors extends ShadowAnchors<Kind>,
	Derived extends Partial<
		Record<RangePosition, DerivedShadowRangeValue<Extract<keyof Anchors, string>>>
	>,
> {
	kind: Kind;
	anchors: Anchors;
	derived: Derived;
}

export type DerivedShadowRange<Kind extends ShadowKind> = ShadowComposite<LayerFor<Kind>>;

function interpolate(from: number, to: number, at: number): number {
	return Number((from + (to - from) * at).toFixed(4));
}

function colorSignature(color: ShadowColorReference): string {
	return `${color.color}\0${color.alpha ?? ''}`;
}

/** Derive geometry only; layer structure, inset state and semantic colors remain explicit. */
export function deriveShadowRange<
	const Kind extends ShadowKind,
	const Anchors extends ShadowAnchors<Kind>,
	const Derived extends Partial<
		Record<RangePosition, DerivedShadowRangeValue<Extract<keyof Anchors, string>>>
	>,
>(input: DeriveShadowRangeInput<Kind, Anchors, Derived>): DerivedShadowRange<Kind> {
	if (!('base' in input.anchors)) throw new Error('Shadow range anchors must include base.');

	const range: Partial<Record<RangePosition, readonly LayerFor<Kind>[]>> = {};
	for (const name of STRENGTH_RANGE_POSITIONS) {
		if (name === 'base') continue;
		const anchor = input.anchors[name];
		const definition = input.derived[name];
		if (anchor && definition) {
			throw new Error(`Shadow range position "${name}" cannot be both an anchor and derived.`);
		}
		if (anchor) {
			range[name] = anchor.map((layer) => ({ ...layer })) as LayerFor<Kind>[];
			continue;
		}
		if (!definition) continue;
		const [fromName, toName] = definition.between;
		const from = input.anchors[fromName as RangePosition | 'base'] as
			readonly LayerFor<Kind>[] | undefined;
		const to = input.anchors[toName as RangePosition | 'base'] as
			readonly LayerFor<Kind>[] | undefined;
		if (!from || !to) {
			throw new Error(`Shadow range position "${name}" must interpolate between declared anchors.`);
		}
		if (from.length !== to.length) {
			throw new Error(
				`Shadow range position "${name}" cannot interpolate anchors with different layer counts.`
			);
		}
		const at = definition.at ?? 0.5;
		if (!Number.isFinite(at) || at <= 0 || at >= 1) {
			throw new Error(`Shadow range position "${name}" interpolation must be between 0 and 1.`);
		}
		if (definition.colors && definition.colors.length !== from.length) {
			throw new Error(`Shadow range position "${name}" colors must provide one value per layer.`);
		}
		range[name] = from.map((fromLayer, index) => {
			const toLayer = to[index]!;
			const fromInset = input.kind === 'box' && 'inset' in fromLayer && Boolean(fromLayer.inset);
			const toInset = input.kind === 'box' && 'inset' in toLayer && Boolean(toLayer.inset);
			if (fromInset !== toInset) {
				throw new Error(
					`Shadow range position "${name}" cannot interpolate layer ${index} across inset state.`
				);
			}
			const explicitColor = definition.colors?.[index];
			if (!explicitColor && colorSignature(fromLayer.color) !== colorSignature(toLayer.color)) {
				throw new Error(
					`Shadow range position "${name}" cannot derive layer ${index} from different semantic colors; provide colors explicitly.`
				);
			}
			const layer = {
				x: interpolate(fromLayer.x, toLayer.x, at),
				y: interpolate(fromLayer.y, toLayer.y, at),
				blur: interpolate(fromLayer.blur, toLayer.blur, at),
				color: explicitColor ?? { ...fromLayer.color },
			};
			if (input.kind === 'text') return layer as LayerFor<Kind>;
			const fromBox = fromLayer as BoxShadowLayer;
			const toBox = toLayer as BoxShadowLayer;
			return {
				...layer,
				spread: interpolate(fromBox.spread ?? 0, toBox.spread ?? 0, at),
				...(fromInset ? { inset: true } : {}),
			} as LayerFor<Kind>;
		});
	}

	return {
		base: input.anchors.base.map((layer) => ({ ...layer })) as LayerFor<Kind>[],
		range,
	};
}
