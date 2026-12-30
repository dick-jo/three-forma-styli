import { resolve } from 'node:path';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';
import tfs from '../src/stylelint/index.js';

const tokens = resolve(import.meta.dirname, 'fixtures/everything/expected/*.css');

async function lint(code: string, fix = false) {
	const { results, code: output } = await stylelint.lint({
		code,
		fix,
		config: { ...tfs, referenceFiles: [tokens] },
	});
	expect(results[0]!.invalidOptionWarnings).toEqual([]);
	return {
		output,
		found: results[0]!.warnings.map(({ line, rule, text }) => ({ line, rule, text })),
	};
}
const rules = async (code: string) => (await lint(code)).found.map(({ rule }) => rule);

/** The CSS style guide's own shape: this must never be reported. */
const GOOD = `
.host.card {
	container-type: inline-size;
	--loc-gap: var(--gap-s);
	--loc-clr-bd: transparent;
	--loc-t: var(--t-lo);
	&:hover {
		--loc-clr-bd: var(--clrway-a-lo);
	}
	&:not(.is-open, :has(> .icon)):active {
		--loc-clr-bd: var(--clrway);
	}
	@media (width < 40rem) {
		--loc-gap: var(--gap-min);
	}

	width: min(100%, var(--clamp-s));
	height: var(--fit-height, fit-content);
	padding: var(--loc-gap);
	position: relative;
	flex: 1;
	display: grid;
	gap: var(--loc-gap);
	background-color: var(--clr-ev);
	border: var(--bdw) solid var(--loc-clr-bd);
	color: var(--clr-ink);
	transition: border-color var(--loc-t) cubic-bezier(0.2, 0, 0, 1), opacity 0.2s;
	cursor: pointer;
	z-index: var(--z-lo);

	&:not(:last-child) {
		border-bottom: 0;
	}
	@media (width < 40rem) {
		flex-direction: column;
	}
	&:hover::before {
		content: '';
	}
	& > .icon {
		fill: currentColor;
	}
}`;

describe('three-forma-styli/stylelint', () => {
	it('accepts CSS written to the style guide', async () => {
		expect((await lint(GOOD)).found).toEqual([]);
	});

	it.each([
		['a misspelled variable', 'color: var(--clr-primary)', /Unknown variable --clr-primary/],
		['a misspelled variable with a fallback', 'color: var(--clr-primary, red)', /remove the fall/],
		['a fallback on a real one', 'gap: var(--gap-s, 8px)', /remove the fallback/],
		['a hex colour', 'color: #fff', /Use a colour from/],
		['a named colour', 'color: red', /Use a colour from/],
		['size tokens as space', 'padding: 0 calc(var(--sp-2) * 2)', /Space uses --gap/],
		['a bare transition', 'transition: var(--t-lo)', /Name what transitions/],
		['a transition of everything', 'transition: opacity 1s, all 0.2s', /Name what transitions/],
	])('reports %s', async (_, declaration, text) => {
		const { found } = await lint(`.a { ${declaration} }`);
		expect(found.map((warning) => warning.text).join('\n')).toMatch(text);
	});

	it('accepts a variable set from markup once it has a default', async () => {
		expect(await rules('.a { width: var(--loc-w) }')).toEqual(['no-unknown-custom-properties']);
		expect(await rules('.a { --loc-w: 1px; width: var(--loc-w) }')).toEqual([]);
	});

	it.each([
		[
			'variables after properties',
			'.a { top: 0; --loc-x: 1 }',
			'local variables before properties',
		],
		[
			'container after variables',
			'.a { --loc-x: 1; container-type: size }',
			'container properties',
		],
		['a variables-only state after', '.a { top: 0; &:hover { --loc-x: 1 } }', 'states that only'],
		['a property after a child', '.a { & > .b { top: 0 } left: 0 }', 'properties before pseudo'],
		['a state after a child', '.a { & > .b { top: 0 } &:hover { left: 0 } }', 'that set prop'],
	])('reports %s, and leaves it alone', async (_, code, text) => {
		const { found, output } = await lint(code, true);
		expect(found.map((warning) => warning.rule)).toEqual(['tfs/block-order']);
		expect(found[0]!.text).toContain(text);
		expect(output).toBe(code);
	});

	it('puts properties in order by itself', async () => {
		const { output, found } = await lint('.a { z-index: 1; color: inherit; width: 0 }', true);
		expect(output).toBe('.a { width: 0; color: inherit; z-index: 1 }');
		expect(found).toEqual([]);
	});
});
