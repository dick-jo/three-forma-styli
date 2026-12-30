import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { emitAnatomyCss, emitGuide, resolveSystem } from 'three-forma-styli';
import { familiesOf } from '../src/emit/families.js';
import { tokensFor } from '../src/emit/tokens.js';
import { missingPurposes } from '../src/resolve/purposes.js';
import { loadConfig } from '../src/session/config.js';
import { fonts, resolved, system } from './everything.js';

const standard = await loadConfig(fileURLToPath(new URL('../themes/standard', import.meta.url)));
const standardSystem = resolveSystem(standard.config.system);
const stacks = { prose: 'x', heading: 'x', label: 'x' };

describe.each([
	['everything', resolved, fonts.stacks],
	['the standard theme', standardSystem, stacks],
])('%s', (_name, project, projectStacks) => {
	const tokens = tokensFor(project, project.ordinary, projectStacks).map((token) => token.name);
	const guide = emitGuide(project, projectStacks);

	it('every token belongs to exactly one family, so the guide leaves none out', () => {
		const families = familiesOf(project, tokensFor(project, project.ordinary, projectStacks));
		expect(families.flatMap((family) => family.tokens).sort()).toEqual([...tokens].sort());
	});

	it('every variable the guide writes in full exists', () => {
		const written = [...guide.matchAll(/`--([a-z0-9-]+)`/g)].map((match) => match[1]!);
		expect(written.length).toBeGreaterThan(15);
		const anatomy = emitAnatomyCss(project);
		const exists = (name: string) => tokens.includes(name) || anatomy.includes(`--${name}`);
		expect(written.filter((name) => !exists(name))).toEqual([]);
	});
});

it('the standard theme says what every name is for', () => {
	expect(missingPurposes(standardSystem.input, standardSystem.groups)).toEqual([]);
});

it('a name without a purpose is reported, and the guide does not guess', () => {
	expect(missingPurposes(resolved.input, resolved.groups)).toEqual(['colors.duo']);
	expect(emitGuide(resolved, fonts.stacks)).toContain(
		'| `--clr-duo` | not said; ask before using |'
	);
});

it('roles whose names start alike keep their own tokens', () => {
	const { label } = system.textRoles!;
	const alike = resolveSystem({
		...system,
		textRoles: { ...system.textRoles, 'label-nav': label! },
	});
	const all = { ...fonts.stacks, 'label-nav': 'x' };
	const families = familiesOf(alike, tokensFor(alike, alike.ordinary, all));
	const of = (role: string) =>
		families.find((family) => family.kind === 'text' && family.label === role)!.tokens;
	expect(of('label').some((token) => token.startsWith('text-label-nav'))).toBe(false);
	expect(of('label-nav')).toHaveLength(of('label').length);
});

it('a small system gets a small guide', () => {
	const guide = emitGuide(
		resolveSystem({ axes: {}, spacing: { unit: 'rem', min: 0.25, step: 0.5, count: 4 } })
	);
	expect(guide).toContain('| `--sp-{p}` | `min` 0.25rem · `1`–`4` from 0.5rem, 0.5rem apart |');
	expect(guide).not.toMatch(/## (Modes|Colour|Text|Depth|Motion|Components)|undefined|3\. Never/);
});
