import type { IR, ShadowContractComposite } from '../generator/types.js';

export interface ShadowCssConfig {
	/** Global helper prefix. Defaults to shadow; TFS adds `--`. */
	classPrefix?: string;
	/** Ordinary global classes by default; `zero` wraps them in :where(). */
	specificity?: 'class' | 'zero';
	/** Module output omits the global namespace but retains kebab-case names. */
	scope?: 'global' | 'module';
}

const cssNamespacePattern = /^[a-z][a-z0-9-]*$/i;

function selector(
	kind: 'box' | 'text',
	composite: string,
	position: string,
	config: Required<ShadowCssConfig>
): string {
	const local = position === 'base' ? `${kind}-${composite}` : `${kind}-${composite}-${position}`;
	const className = config.scope === 'module' ? local : `${config.classPrefix}--${local}`;
	const ordinary = `.${className}`;
	return config.scope === 'global' && config.specificity === 'zero'
		? `:where(${ordinary})`
		: ordinary;
}

function recipeBlocks(
	kind: 'box' | 'text',
	name: string,
	composite: ShadowContractComposite,
	config: Required<ShadowCssConfig>
): string[] {
	const property = kind === 'box' ? 'box-shadow' : 'text-shadow';
	return [
		[selector(kind, name, 'base', config), composite.base.token],
		...Object.entries(composite.range).map(([position, value]) => [
			selector(kind, name, position, config),
			value.token,
		]),
	].map(([currentSelector, token]) => `${currentSelector} {\n  ${property}: var(--${token});\n}`);
}

/** Emit optional low-complexity helper classes for generated shadow composites. */
export function toShadowCss(ir: IR, options: ShadowCssConfig = {}): string {
	if (!ir.shadows) return '';
	const config: Required<ShadowCssConfig> = {
		classPrefix: options.classPrefix ?? 'shadow',
		specificity: options.specificity ?? 'class',
		scope: options.scope ?? 'global',
	};
	if (!cssNamespacePattern.test(config.classPrefix)) {
		throw new Error('Shadow classPrefix must be a CSS-safe namespace beginning with a letter');
	}
	const blocks = [
		...Object.entries(ir.shadows.box).flatMap(([name, composite]) =>
			recipeBlocks('box', name, composite, config)
		),
		...Object.entries(ir.shadows.text).flatMap(([name, composite]) =>
			recipeBlocks('text', name, composite, config)
		),
	];
	return blocks.length ? `${blocks.join('\n\n')}\n` : '';
}

/** Declaration file for the kebab-case CSS Module helper surface. */
export function toShadowCssModuleTypes(ir: IR): string {
	if (!ir.shadows) return '';
	const names = [
		...Object.entries(ir.shadows.box).flatMap(([name, composite]) => [
			`box-${name}`,
			...Object.keys(composite.range).map((position) => `box-${name}-${position}`),
		]),
		...Object.entries(ir.shadows.text).flatMap(([name, composite]) => [
			`text-${name}`,
			...Object.keys(composite.range).map((position) => `text-${name}-${position}`),
		]),
	];
	return [
		'declare const styles: {',
		...names.map((name) => `  readonly ${JSON.stringify(name)}: string;`),
		'};',
		'export default styles;',
		'',
	].join('\n');
}
