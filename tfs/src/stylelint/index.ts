import type { Config } from 'stylelint';
import { PREFIXES } from '../const.js';
import { BLOCK_ORDER_RULE, blockOrder } from './block-order.js';
import { PROPERTY_ORDER } from './properties.js';

const names = Object.values(PREFIXES).join('|');
const spacing = '/^(gap|row-gap|column-gap|padding|margin)/';
const transition = '/^transition(-property)?$/';

const why: Readonly<Record<string, string>> = {
	fallback: 'A design system variable always has a value; remove the fallback',
	space: 'Space uses --gap-*; --sp-* is for width, height and icon size',
	transition: 'Name what transitions: a time alone, or "all", animates every property',
};

/**
 * Stylelint rules for an app that uses a TFS design system. The app adds `referenceFiles`
 * (its generated CSS), so a misspelled variable fails.
 */
const config: Config = {
	plugins: ['stylelint-order', blockOrder].flat(),
	rules: {
		'no-unknown-custom-properties': [
			true,
			{
				message: (name: string) =>
					`Unknown variable ${name}. Use a name from generated/guide.md; if markup sets it, give it a default here`,
			},
		],
		'color-no-hex': [true, { message: 'Use a colour from generated/guide.md' }],
		'color-named': ['never', { message: 'Use a colour from generated/guide.md' }],
		'declaration-property-value-disallowed-list': [
			{
				'/.*/': [`/var\\(\\s*--(${names})(-[\\w-]+)?\\s*,/`],
				[spacing]: ['/var\\(\\s*--sp-/'],
				[transition]: ['/(^|,)\\s*(all\\b|[\\d.]+m?s\\b|var\\(\\s*--(loc-)?t(-[\\w-]+)?\\s*\\))/'],
			},
			{
				message: (property: string, value: string) =>
					new RegExp(`var\\(\\s*--(${names})(-[\\w-]+)?\\s*,`).test(value)
						? why.fallback!
						: property.startsWith('transition')
							? why.transition!
							: why.space!,
			},
		],
		[BLOCK_ORDER_RULE]: true,
		'order/properties-order': [
			Object.entries(PROPERTY_ORDER).map(([groupName, properties]) => ({ groupName, properties })),
		],
	},
};

export default config;
