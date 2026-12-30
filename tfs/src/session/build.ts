import { readdir, readFile, rename, rm, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, normalize, relative } from 'node:path';
import { emitAnatomyCss, emitAnatomyJs, emitAnatomyTypes } from '../emit/anatomy.js';
import { emitColorThemeJs, emitColorThemeTypes } from '../emit/color-theme.js';
import { emitTokensCss } from '../emit/css.js';
import { emitFigmaJson } from '../emit/figma.js';
import { emitGuide } from '../emit/guide.js';
import { emitFontsJs, emitFontsTypes } from '../emit/fonts.js';
import { emitTokensJs, emitTokensTypes } from '../emit/tokens-module.js';
import {
	emitTypographyCss,
	emitTypographyJs,
	emitTypographyModuleCss,
	emitTypographyModuleTypes,
	emitTypographyTypes,
} from '../emit/typography.js';
import { prepareFonts, writeFontAssets, type PreparedFonts } from '../fonts/prepare.js';
import { Issues, TfsError } from '../resolve/issues.js';
import { checkKeys } from '../resolve/rules.js';
import { resolveSystem, type ResolvedSystem } from '../resolve/index.js';
import { resolveTheme } from '../resolve/names.js';
import { GENERATED_HEADER } from '../const.js';
import type { LoadedConfig } from './config.js';

type BuildResult = {
	readonly resolved: ResolvedSystem;
	readonly fonts: PreparedFonts | undefined;
};

/** Every text file TFS can write. */
const TEXT_FILES = [
	'styles.css',
	'tokens.css',
	'tokens.js',
	'tokens.d.ts',
	'fonts.css',
	'fonts.js',
	'fonts.d.ts',
	'typography.css',
	'typography.module.css',
	'typography.module.css.d.ts',
	'typography.js',
	'typography.d.ts',
	'anatomy.css',
	'anatomy.js',
	'anatomy.d.ts',
	'color-theme.js',
	'color-theme.d.ts',
	'figma.json',
	'guide.md',
] as const;
type TextFiles = Partial<Record<(typeof TEXT_FILES)[number], string>>;

/** Whether TFS could have written this file. Anything else in the folder is left alone. */
function isOurs(file: string): boolean {
	return (
		(TEXT_FILES as readonly string[]).includes(file) || /^fonts[\\/][^\\/]+\.woff2$/.test(file)
	);
}

/** This build's text files, by name. Font files are added separately. */
function textFiles(
	loaded: LoadedConfig,
	resolved: ResolvedSystem,
	fonts: PreparedFonts | undefined
): TextFiles {
	const stacks = fonts?.stacks ?? {};
	const files: TextFiles = {
		'tokens.css': emitTokensCss(resolved, stacks),
		'tokens.js': emitTokensJs(resolved, stacks),
		'tokens.d.ts': emitTokensTypes(resolved, stacks),
		'guide.md': emitGuide(resolved, stacks),
	};
	const styles = ['tokens.css'];
	if (fonts && fonts.css) {
		files['fonts.css'] = GENERATED_HEADER + fonts.css;
		files['fonts.js'] = emitFontsJs(fonts.files);
		files['fonts.d.ts'] = emitFontsTypes(fonts.files);
		styles.push('fonts.css');
	}
	if (resolved.input.textRoles) {
		Object.assign(files, {
			'typography.css': emitTypographyCss(resolved),
			'typography.module.css': emitTypographyModuleCss(resolved),
			'typography.module.css.d.ts': emitTypographyModuleTypes(resolved),
			'typography.js': emitTypographyJs(resolved),
			'typography.d.ts': emitTypographyTypes(resolved),
		} satisfies TextFiles);
		styles.push('typography.css');
	}
	if (resolved.input.anatomy) {
		Object.assign(files, {
			'anatomy.css': emitAnatomyCss(resolved),
			'anatomy.js': emitAnatomyJs(resolved),
			'anatomy.d.ts': emitAnatomyTypes(resolved),
		} satisfies TextFiles);
		styles.push('anatomy.css');
	}
	const colorThemes = loaded.config.runtime?.colorThemes;
	if (colorThemes) {
		files['color-theme.js'] = emitColorThemeJs(resolved, colorThemes);
		files['color-theme.d.ts'] = emitColorThemeTypes(resolved, colorThemes);
	}
	const figma = loaded.config.output?.figma;
	if (figma) files['figma.json'] = emitFigmaJson(resolved, stacks, figma);
	files['styles.css'] = GENERATED_HEADER + styles.map((file) => `@import "./${file}";\n`).join('');
	return files;
}

const GIT_IGNORE = '.gitignore';

/** tfs.config.ts itself: like the system, a misspelled option fails instead of being ignored. */
function checkConfig({ config }: LoadedConfig): void {
	const issues = new Issues();
	checkKeys(issues, '', config, ['extends', 'system', 'runtime', 'output']);
	checkKeys(issues, 'runtime', config.runtime, ['colorThemes']);
	checkKeys(issues, 'runtime.colorThemes', config.runtime?.colorThemes, ['colors']);
	checkKeys(issues, 'output', config.output, ['directory', 'figma']);
	checkKeys(issues, 'output.figma', config.output?.figma, ['modes']);
	if (config.extends) {
		const folder = ({ output }: LoadedConfig['config']) =>
			normalize(`${output?.directory ?? './generated'}/`);
		issues.check(
			folder(config) !== folder(config.extends),
			'output.directory',
			`must be this theme's own folder, not the one of the config it extends`
		);
	}
	if (issues.list.length > 0) throw new TfsError(issues.list);
}

/** The system, checked. A theme must also offer exactly the names of what it extends. */
function resolveConfig({ config }: LoadedConfig): ResolvedSystem {
	if (!config.extends) return resolveSystem(config.system);
	let base: ResolvedSystem;
	try {
		base = resolveSystem(config.extends.system);
	} catch (error) {
		if (!(error instanceof TfsError)) throw error;
		throw new TfsError(
			error.issues.map(({ path, message }) => ({ path: `extends.${path}`, message }))
		);
	}
	return resolveTheme(base, config.system);
}

/** Runs every check and writes the complete output into `directory`. */
async function generateInto(loaded: LoadedConfig, directory: string): Promise<BuildResult> {
	checkConfig(loaded);
	const resolved = resolveConfig(loaded);
	const fonts = loaded.config.system.fonts
		? await prepareFonts(loaded.config.system, loaded.projectDir)
		: undefined;
	const files = textFiles(loaded, resolved, fonts);
	await mkdir(directory, { recursive: true });
	for (const [name, content] of Object.entries(files))
		await writeFile(join(directory, name), content);
	if (fonts && fonts.assets.length > 0) await writeFontAssets(fonts.assets, directory);
	return { resolved, fonts };
}

/**
 * Checks everything and generates into a staging folder first, so an invalid
 * system writes nothing. Then moves only the changed files into the existing
 * output folder and removes TFS files no longer generated; other files are left
 * alone. The folder itself is never replaced, so file watchers (Vite, editors) keep seeing changes. The staging
 * folder ignores itself for git, so an interrupted build can't be committed.
 */
export async function buildProject(loaded: LoadedConfig): Promise<BuildResult> {
	const staging = `${loaded.outDir}.tfs-staging-${process.pid}`;
	await rm(staging, { recursive: true, force: true });
	try {
		await mkdir(staging, { recursive: true });
		await writeFile(join(staging, GIT_IGNORE), '*\n');
		const result = await generateInto(loaded, staging);
		await mkdir(loaded.outDir, { recursive: true });
		const [all, current] = await Promise.all([listFiles(staging), listFiles(loaded.outDir)]);
		const fresh = all.filter((file) => file !== GIT_IGNORE);
		for (const file of fresh) {
			const target = join(loaded.outDir, file);
			const [next, previous] = await Promise.all([
				readFile(join(staging, file)),
				readFile(target).catch(() => undefined),
			]);
			if (previous?.equals(next)) continue;
			await mkdir(dirname(target), { recursive: true });
			await rename(join(staging, file), target);
		}
		for (const file of current.filter((f) => isOurs(f) && !fresh.includes(f)))
			await rm(join(loaded.outDir, file));
		return result;
	} finally {
		await rm(staging, { recursive: true, force: true });
	}
}

async function listFiles(directory: string, root = directory): Promise<string[]> {
	const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
	const nested = await Promise.all(
		entries.map((entry) =>
			entry.isDirectory()
				? listFiles(join(directory, entry.name), root)
				: [relative(root, join(directory, entry.name))]
		)
	);
	return nested.flat().sort();
}

/** Differences between what a build would write and what is committed. Empty means current. */
export async function checkProject(loaded: LoadedConfig): Promise<string[]> {
	const fresh = `${loaded.outDir}.tfs-check-${process.pid}`;
	await rm(fresh, { recursive: true, force: true });
	try {
		await generateInto(loaded, fresh);
		const [expected, actual] = await Promise.all([listFiles(fresh), listFiles(loaded.outDir)]);
		const differences = [
			...expected.filter((file) => !actual.includes(file)).map((file) => `missing: ${file}`),
			...actual
				.filter((file) => isOurs(file) && !expected.includes(file))
				.map((file) => `not generated by this config: ${file}`),
		];
		for (const file of expected.filter((f) => actual.includes(f))) {
			const [a, b] = await Promise.all([
				readFile(join(fresh, file)),
				readFile(join(loaded.outDir, file)),
			]);
			if (!a.equals(b)) differences.push(`out of date: ${file}`);
		}
		return differences;
	} finally {
		await rm(fresh, { recursive: true, force: true });
	}
}
