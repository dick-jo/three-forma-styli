import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { TfsError } from 'three-forma-styli';
import { resolveTheme } from '../src/resolve/names.js';
import { buildProject } from '../src/session/build.js';
import { loadConfig, type LoadedConfig } from '../src/session/config.js';
import { project, resolved, system } from './everything.js';

const temporary = await mkdtemp(join(tmpdir(), 'tfs-theme-'));
afterAll(() => rm(temporary, { recursive: true, force: true }));

/** The same config with its font file swapped for a system font: converting it proves nothing here. */
function withoutFontFiles(loaded: LoadedConfig): LoadedConfig {
	const config = structuredClone(loaded.config) as any;
	for (const { system } of [config, config.extends].filter(Boolean))
		system.fonts.mono = { name: 'Courier New', fallbacks: ['monospace'] };
	return { ...loaded, config };
}

describe('a theme (extends)', () => {
	const load = () => loadConfig(join(project, 'alice.config.ts'));

	it('changes only values: everything an app imports by name stays identical', async () => {
		const [base, alice] = await Promise.all([loadConfig(project), load()]);
		const baseDir = join(temporary, 'generated');
		const outDir = join(baseDir, 'alice');
		await Promise.all([
			buildProject({ ...withoutFontFiles(base), outDir: baseDir }),
			buildProject({ ...withoutFontFiles(alice), outDir }),
		]);
		const read = (directory: string, file: string) => readFile(join(directory, file), 'utf8');
		for (const file of [
			'tokens.d.ts',
			'typography.d.ts',
			'typography.css',
			'anatomy.css',
			'color-theme.d.ts',
		])
			expect(await read(outDir, file)).toBe(await read(baseDir, file));
		const css = await read(outDir, 'tokens.css');
		expect(css).toContain('--clr-pri: oklch(0.78 0.15 150);');
		expect(css).toContain('--bdr-max: var(--sp-6);');
		expect(css).toContain('--text-prose-font-family: "Georgia", serif;');
		expect(css).toContain('--sp-1: 8px;');
	});

	it('configs in one folder load side by side without mixing', async () => {
		const loads = await Promise.all(
			Array.from({ length: 10 }, (_, i) => (i % 2 ? load() : loadConfig(project)))
		);
		expect(loads.map(({ config }) => config.extends !== undefined)).toEqual(
			loads.map((_, i) => i % 2 === 1)
		);
	});

	it('writes to its own folder', async () => {
		const loaded = await load();
		expect(loaded.outDir).toBe(join(project, 'generated/alice'));
		const config = { ...loaded.config, output: { directory: 'generated' } };
		await expect(buildProject({ ...loaded, config })).rejects.toThrow(
			"output.directory: must be this theme's own folder"
		);
	});

	it("a problem in the base is reported as the base's", async () => {
		const loaded = await load();
		const config = structuredClone(loaded.config) as any;
		config.extends.system.spacing.step = 3;
		await expect(buildProject({ ...loaded, config })).rejects.toThrow('extends.spacing.min:');
	});
});

function problems(change: (s: any) => void): string[] {
	const theme = structuredClone(system);
	change(theme);
	try {
		resolveTheme(resolved, theme);
		return [];
	} catch (error) {
		if (!(error instanceof TfsError)) throw error;
		return error.issues.map((issue) => `${issue.path}: ${issue.message}`);
	}
}

const MISSING = 'is missing; the config it extends has it';
const ADDED = 'is not in the config it extends; a theme changes values, not names';

it('any value may differ', () => {
	expect(
		problems((s) => {
			s.spacing.step = 10;
			s.spacing.ranges.icon = { s: 1, base: 3, l: 4 };
			s.colors.polarity = 'positive';
			s.layers.hi = 3;
			s.clamp = { unit: 'rem', min: 30, s: 50, l: 70, max: 90 };
			delete s.purposes;
			s.axes.size.activation.media.s = '(width < 30rem)';
			s.fonts.sans = { name: 'Georgia', fallbacks: ['serif'] };
			s.textRoles.heading.textTransform = 'none';
			s.textRoles.heading.font = 'mono';
			delete s.border.modes;
			delete s.spacing.modes;
		})
	).toEqual([]);
});

it.each<[string, (s: any) => void, string[]]>([
	['a missing piece is one problem', (s) => delete s.easings, [`easings: ${MISSING}`]],
	[
		'a missing role is one problem',
		(s) => delete s.textRoles.label,
		[`textRoles.label: ${MISSING}`],
	],
	['an extra easing', (s) => (s.easings.tri = s.easings.duo), [`easings.tri: ${ADDED}`]],
	[
		'counts',
		(s) => (s.spacing.count = 14),
		['spacing.count: must be 12, as in the config it extends'],
	],
	[
		'the attribute an app sets',
		(s) => (s.axes.scheme.activation.attribute = 'data-look'),
		['axes.scheme.activation.attribute: must be data-scheme-mode, as in the config it extends'],
	],
	[
		'the media queries an app can read',
		(s) => delete s.axes.scheme.activation.media,
		[`axes.scheme.activation.media.light: ${MISSING}`],
	],
	[
		'shadow directions',
		(s) => s.shadows.directions.pop(),
		[`shadows.directions.right: ${MISSING}`],
	],
	[
		'weights on offer',
		(s) => delete s.textRoles.prose.weights.hi,
		[`textRoles.prose.weights.hi: ${MISSING}`],
	],
	['a rank', (s) => s.anatomy.rank.pop(), [`anatomy.rank.tri: ${MISSING}`]],
	[
		'the hues on offer',
		(s) => s.colors.groups.accents.identities.pop(),
		[`colors.groups.accents.duo: ${MISSING}`],
	],
	['fit', (s) => delete s.anatomy.fit, [`anatomy.fit: ${MISSING}`]],
	['clamp', (s) => delete s.clamp, [`clamp: ${MISSING}`]],
	[
		'styles on offer',
		(s) => delete s.textRoles.prose.styles,
		[`textRoles.prose.styles.italic: ${MISSING}`],
	],
])('%s', (_name, change, expected) => {
	expect(problems(change)).toEqual(expected);
});

it('a purpose for a name the theme does not have still fails', () => {
	expect(problems((s) => (s.purposes = { colors: { brand: 'the brand' } }))).toEqual([
		'purposes.colors.brand: there is no "brand"',
	]);
});

it('a forgotten or misspelled colour', () => {
	const found = problems((s) => {
		s.colors = { tokens: { ...s.colors.tokens, evv: s.colors.tokens.ev } };
		delete s.colors.tokens.ev;
	});
	expect(found).toContain(`colors.tokens.ev: ${MISSING}`);
	expect(found).toContain(`colors.tokens.evv: ${ADDED}`);
});
