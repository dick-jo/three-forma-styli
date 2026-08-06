import type {
	MotionEasing,
	MotionCompositeBase,
	MotionRangeValue,
	ReducedMotionRangeValue,
	MotionSystem,
	TimeReference,
	TimeSystem,
} from '../types.js';
import { STRENGTH_RANGE_POSITIONS } from '../grammar.js';
import type {
	GeneratorConfig,
	MotionContract,
	MotionContractTimeValue,
	MotionContractValue,
	MotionGeneratorResult,
	TokenValue,
} from './types.js';
import { getDefaultEntry } from './utils.js';

type ResolvedMotionValue = {
	duration: 0 | TimeReference;
	easing: string;
	delay: 0 | TimeReference;
};

function number(value: number): string {
	return Object.is(value, -0) ? '0' : String(value);
}

function easingCss(value: MotionEasing): string {
	return `cubic-bezier(${value.map(number).join(', ')})`;
}

function timeValue(
	reference: TimeReference,
	time: TimeSystem,
	config: GeneratorConfig
): MotionContractTimeValue {
	const defaultScale = getDefaultEntry(time.scales);
	const scaleName = typeof reference === 'object' ? reference.scale : defaultScale.name;
	const step = typeof reference === 'object' ? reference.step : reference;
	const scale = time.scales.find((candidate) => candidate.name === scaleName)!;
	const prefix =
		scale === defaultScale ? config.prefixes.time : `${config.prefixes.time}-${scale.name}`;
	const token = `${prefix}-${step}`;
	const sourceValue = step === 'min' ? scale.tokens.min : scale.tokens.base * step;
	const milliseconds = scale.tokens.unit === 's' ? sourceValue * 1000 : sourceValue;

	return {
		token,
		css: `var(--${token})`,
		milliseconds,
		seconds: milliseconds / 1000,
	};
}

function zeroTimeValue(): MotionContractTimeValue {
	return {
		token: null,
		css: '0ms',
		milliseconds: 0,
		seconds: 0,
	};
}

function resolvedValue(
	base: MotionCompositeBase,
	...overrides: Array<MotionRangeValue | ReducedMotionRangeValue | undefined>
): ResolvedMotionValue {
	let value: ResolvedMotionValue = {
		duration: base.duration,
		easing: base.easing,
		delay: base.delay ?? 0,
	};
	for (const override of overrides) {
		if (!override) continue;
		value = {
			duration: override.duration ?? value.duration,
			easing: override.easing ?? value.easing,
			delay: override.delay ?? value.delay,
		};
	}
	return value;
}

function resolveValue(
	compositeName: string,
	position: import('../grammar.js').StrengthRangeIdentity,
	value: ResolvedMotionValue,
	system: MotionSystem,
	time: TimeSystem,
	config: GeneratorConfig,
	preference: 'default' | 'reduced-motion' = 'default'
): { tokens: TokenValue[]; contract: MotionContractValue } {
	const namespace = config.prefixes.motion;
	const prefix =
		position === 'base'
			? `${namespace}-${compositeName}`
			: `${namespace}-${compositeName}-${position}`;
	const duration = value.duration === 0 ? zeroTimeValue() : timeValue(value.duration, time, config);
	const delay = value.delay === 0 ? zeroTimeValue() : timeValue(value.delay, time, config);
	const easingName = value.easing;
	const easing = system.easings[easingName]!;
	const easingToken = `${namespace}-ease-${easingName}`;
	const metadata = {
		motionComposite: compositeName,
		motionRange: position,
		motionPreference: preference,
	};
	const tokens: TokenValue[] = [
		{
			family: 'motion',
			name: `${prefix}-duration`,
			value: duration.css,
			rawValue: duration.milliseconds,
			unit: 'ms',
			reference: duration.token ?? undefined,
			metadata,
		},
		{
			family: 'motion',
			name: `${prefix}-easing`,
			value: `var(--${easingToken})`,
			reference: easingToken,
			metadata,
		},
		{
			family: 'motion',
			name: `${prefix}-delay`,
			value: delay.css,
			rawValue: delay.milliseconds,
			unit: 'ms',
			reference: delay.token ?? undefined,
			metadata,
		},
		{
			family: 'motion',
			name: prefix,
			value: `var(--${prefix}-duration) var(--${prefix}-easing) var(--${prefix}-delay)`,
			metadata,
		},
	];

	return {
		tokens,
		contract: {
			token: prefix,
			duration,
			delay,
			easing: {
				name: easingName,
				token: easingToken,
				css: easingCss(easing),
				value: easing,
			},
		},
	};
}

/** Generate property-agnostic semantic motion fragments and their JS contract. */
export function generateMotionTokens(
	system: MotionSystem,
	time: TimeSystem,
	config: GeneratorConfig
): MotionGeneratorResult {
	const namespace = config.prefixes.motion;
	const defaultTokens: TokenValue[] = [];
	const reducedMotionTokens: TokenValue[] = [];
	const easings: MotionContract['easings'] = {};
	const composites: MotionContract['composites'] = {};

	for (const [name, value] of Object.entries(system.easings)) {
		const token = `${namespace}-ease-${name}`;
		const css = easingCss(value);
		defaultTokens.push({
			family: 'motion',
			name: token,
			value: css,
		});
		easings[name] = { token, css, value };
	}

	for (const [compositeName, composite] of Object.entries(system.composites)) {
		const normalBaseValue = resolvedValue(composite.base);
		const base = resolveValue(compositeName, 'base', normalBaseValue, system, time, config);
		defaultTokens.push(...base.tokens);

		const range: Record<string, MotionContractValue> = {};
		const normalRangeValues: Record<string, ResolvedMotionValue> = {};
		for (const position of STRENGTH_RANGE_POSITIONS) {
			if (position === 'base') continue;
			const authored = composite.range?.[position];
			if (!authored) continue;
			const normalValue = resolvedValue(composite.base, authored);
			const resolved = resolveValue(compositeName, position, normalValue, system, time, config);
			defaultTokens.push(...resolved.tokens);
			range[position] = resolved.contract;
			normalRangeValues[position] = normalValue;
		}

		const reducedBaseBehavior = composite.reducedMotion === 'preserve' ? 'preserve' : 'override';
		const reducedBaseValue =
			composite.reducedMotion === 'preserve'
				? normalBaseValue
				: resolvedValue(composite.base, composite.reducedMotion.base);
		const reducedBase = resolveValue(
			compositeName,
			'base',
			reducedBaseValue,
			system,
			time,
			config,
			'reduced-motion'
		);
		if (reducedBaseBehavior === 'override') reducedMotionTokens.push(...reducedBase.tokens);

		const reducedRange: MotionContract['composites'][string]['reducedMotion']['range'] = {};
		for (const [position, normalValue] of Object.entries(normalRangeValues)) {
			const authored =
				composite.reducedMotion === 'preserve'
					? 'preserve'
					: composite.reducedMotion.range?.[
							position as Exclude<import('../grammar.js').StrengthRangeIdentity, 'base'>
						];
			const behavior = authored === 'preserve' ? 'preserve' : 'override';
			const reducedValue =
				authored === 'preserve'
					? normalValue
					: resolvedValue(
							composite.base,
							composite.range?.[
								position as Exclude<import('../grammar.js').StrengthRangeIdentity, 'base'>
							],
							composite.reducedMotion === 'preserve' ? undefined : composite.reducedMotion.base,
							authored
						);
			const resolved = resolveValue(
				compositeName,
				position as Exclude<import('../grammar.js').StrengthRangeIdentity, 'base'>,
				reducedValue,
				system,
				time,
				config,
				'reduced-motion'
			);
			if (behavior === 'override') reducedMotionTokens.push(...resolved.tokens);
			reducedRange[position as Exclude<import('../grammar.js').StrengthRangeIdentity, 'base'>] = {
				...resolved.contract,
				behavior,
			};
		}

		composites[compositeName] = {
			base: base.contract,
			range,
			rangeOrder: STRENGTH_RANGE_POSITIONS.filter(
				(position) => position === 'base' || range[position]
			),
			reducedMotion: {
				base: { ...reducedBase.contract, behavior: reducedBaseBehavior },
				range: reducedRange,
			},
		};
	}

	return {
		defaultTokens,
		reducedMotionTokens,
		contract: { namespace, easings, composites },
	};
}
