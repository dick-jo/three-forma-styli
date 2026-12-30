import stylelint from 'stylelint';

/**
 * The order of blocks inside a rule. Stock `order/order` can't tell a state that only sets
 * variables from one that sets properties, or a container declaration from any other.
 *
 * It reports and never fixes: moving a block can change which one wins (`:hover` over `:active`).
 */
export const BLOCK_ORDER_RULE = 'tfs/block-order';

const KINDS = [
	'container properties',
	'local variables',
	'states that only set variables',
	'properties',
	'states and queries that set properties',
	'pseudo-elements and children',
] as const;

/** The parts of PostCSS's tree this reads; Stylelint does not re-export its types. */
type Node = {
	type: string;
	prop?: string;
	selector?: string;
	nodes?: readonly Node[];
};

/** `&:hover`, `&.rank--duo`, `&[data-open]`, but not `&::before`, `& > .icon` or `&:hover .icon`. */
const isOwnState = (selector: string) => {
	if (/::|:(before|after)\b/.test(selector)) return false;
	// Arguments of :not(), :has() and friends may hold spaces and combinators of their own.
	let bare = selector;
	for (let last = ''; last !== bare;) [last, bare] = [bare, bare.replace(/\([^()]*\)/g, '')];
	bare = bare.replace(/\[[^\]]*\]/g, '[]');
	return bare.split(',').every((part) => /^&[^\s>+~]+$/.test(part.trim()));
};

const onlySetsVariables = (node: Node): boolean =>
	(node.nodes ?? []).every((child) =>
		child.type === 'decl' ? child.prop!.startsWith('--') : onlySetsVariables(child)
	);

/** Where a node belongs, or undefined for comments and statements such as `@include`. */
function kindOf(node: Node): number | undefined {
	if (node.type === 'decl') {
		if (node.prop!.startsWith('--')) return 1;
		return /^container(-|$)/.test(node.prop!) ? 0 : 3;
	}
	if (!node.nodes) return undefined;
	if (node.type === 'atrule') return onlySetsVariables(node) ? 2 : 4;
	if (node.type !== 'rule') return undefined;
	if (!isOwnState(node.selector!)) return 5;
	return onlySetsVariables(node) ? 2 : 4;
}

const messages = stylelint.utils.ruleMessages(BLOCK_ORDER_RULE, {
	rejected: (found: string, after: string) =>
		`Put ${found} before ${after}. Order: ${KINDS.join(', ')}`,
});

const rule: stylelint.Rule = (primary) => (root, result) => {
	if (!stylelint.utils.validateOptions(result, BLOCK_ORDER_RULE, { actual: primary })) return;
	root.walkRules((parent) => {
		let furthest = 0;
		for (const node of parent.nodes) {
			const kind = kindOf(node as Node);
			if (kind === undefined) continue;
			if (kind < furthest)
				stylelint.utils.report({
					result,
					ruleName: BLOCK_ORDER_RULE,
					node,
					message: messages.rejected,
					messageArgs: [KINDS[kind]!, KINDS[furthest]!],
				});
			else furthest = kind;
		}
	});
};
rule.ruleName = BLOCK_ORDER_RULE;
rule.messages = messages;

export const blockOrder = stylelint.createPlugin(BLOCK_ORDER_RULE, rule);
