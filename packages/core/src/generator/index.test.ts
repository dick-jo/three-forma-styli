import { describe, expect, it } from 'vitest';
import type { PartialDesignSystem } from '../types.js';
import { generate, resolveGeneratorConfig, ValidationError } from './index.js';
import { defaultGeneratorConfig } from './types.js';

const alpha: NonNullable<PartialDesignSystem['alpha']> = {
	defaultScale: 'standard',
	scales: {
		standard: {
			values: { min: 0.1, 'lo-x': 0.2, lo: 0.3, hi: 0.6, 'hi-x': 0.8, max: 0.9 },
		},
	},
};

function colorsWithOverride(name: string): NonNullable<PartialDesignSystem['colors']> {
	return {
		modes: [
			{
				name: 'default',
				isDefault: true,
				tokens: { bg: { mode: 'oklch', l: 0.2, c: 0, h: 0 } },
			},
			{
				name,
				tokens: { bg: { mode: 'oklch', l: 0.9, c: 0, h: 0 } },
			},
		],
	};
}

describe('generate mode identity', () => {
	it('rejects an override name shared by color and size categories', () => {
		expect(() =>
			generate({
				alpha,
				colors: colorsWithOverride('compact'),
				spacing: {
					modes: [
						{
							name: 'default',
							isDefault: true,
							tokens: { unit: 'px', base: 8, min: 4, range: 4 },
						},
						{
							name: 'compact',
							tokens: { unit: 'px', base: 6, min: 3, range: 4 },
						},
					],
				},
			})
		).toThrowError(ValidationError);
	});

	it('allows one size-mode name to coordinate multiple size families', () => {
		const result = generate({
			spacing: {
				modes: [
					{
						name: 'default',
						isDefault: true,
						tokens: { unit: 'px', base: 8, min: 4, range: 4 },
					},
					{
						name: 'compact',
						tokens: { unit: 'px', base: 6, min: 3, range: 4 },
					},
				],
			},
			border: {
				radius: {
					modes: [
						{
							name: 'default',
							isDefault: true,
							tokens: { min: 'min', s: 1, base: 2, l: 3, max: 4 },
						},
						{
							name: 'compact',
							tokens: { min: 'min', s: 1, base: 2, l: 3, max: 4 },
						},
					],
				},
				width: {
					modes: [
						{
							name: 'default',
							isDefault: true,
							tokens: { unit: 'px', value: 1 },
						},
					],
				},
			},
		});

		expect(result.modes.size.overrides).toEqual(['compact']);
		expect(result.overrideTokens.compact).toBeDefined();
	});

	it('allows a size mode to participate in only the family that needs it', () => {
		const result = generate({
			spacing: {
				modes: [
					{
						name: 'default',
						isDefault: true,
						tokens: { unit: 'px', base: 8, min: 4, range: 4 },
					},
				],
			},
			typography: {
				modes: [
					{
						name: 'default',
						isDefault: true,
						tokens: { unit: 'rem', base: 0.75, min: 0.625, increment: 0.125, range: 4 },
					},
					{
						name: 'display',
						tokens: { unit: 'px', base: 24, min: 16, increment: 16, range: 4 },
					},
				],
			},
		});

		expect(result.modes.size.overrides).toEqual(['display']);
		expect(Object.values(result.overrideTokens.display)).toHaveLength(5);
		expect(
			Object.values(result.overrideTokens.display).every(({ family }) => family === 'typography')
		).toBe(true);
	});
});

describe('generator configuration isolation', () => {
	it('publishes immutable defaults and returns a fresh resolved object for every generation', () => {
		expect(Object.isFrozen(defaultGeneratorConfig)).toBe(true);
		expect(Object.isFrozen(defaultGeneratorConfig.prefixes)).toBe(true);
		expect(Object.isFrozen(defaultGeneratorConfig.colorFormat)).toBe(true);

		const first = resolveGeneratorConfig();
		const second = resolveGeneratorConfig();
		expect(first).not.toBe(second);
		expect(first.prefixes).not.toBe(second.prefixes);
		expect(first.colorFormat).not.toBe(second.colorFormat);

		first.prefixes.color = 'mutated';
		first.colorFormat.base = 'hex';
		expect(resolveGeneratorConfig()).toMatchObject({
			prefixes: { color: 'clr' },
			colorFormat: { base: 'oklch' },
		});
	});
});
