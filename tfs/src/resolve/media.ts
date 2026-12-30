/** Media features in Media Queries 4 and 5. Range features also take `min-` and `max-`. */
const RANGE_FEATURES = [
	'width',
	'height',
	'aspect-ratio',
	'resolution',
	'color',
	'color-index',
	'monochrome',
	'device-width',
	'device-height',
	'device-aspect-ratio',
	'horizontal-viewport-segments',
	'vertical-viewport-segments',
] as const;
const FEATURES: ReadonlySet<string> = new Set([
	...RANGE_FEATURES.flatMap((feature) => [feature, `min-${feature}`, `max-${feature}`]),
	'any-hover',
	'any-pointer',
	'color-gamut',
	'display-mode',
	'dynamic-range',
	'environment-blending',
	'forced-colors',
	'grid',
	'hover',
	'inverted-colors',
	'nav-controls',
	'orientation',
	'overflow-block',
	'overflow-inline',
	'pointer',
	'prefers-color-scheme',
	'prefers-contrast',
	'prefers-reduced-data',
	'prefers-reduced-motion',
	'prefers-reduced-transparency',
	'scan',
	'scripting',
	'update',
	'video-color-gamut',
	'video-dynamic-range',
]);

// The grammar, with `#` standing for each bracketed part already checked.
const CONDITION = /^(?:not #|#(?: and #)*|#(?: or #)*)$/;
const TYPED = /^(?:(?:only|not) )?(?:all|screen|print)(?: and not #|(?: and #)*)$/;
/** `hover`, `hover: none`, `width < 40rem`, `20rem <= width < 40rem` */
const FEATURE = /^(?:[^<>=:]+(?:[<>]=?|=) ?)?([a-z-]+) ?(?:$|[:<>=])/;

/**
 * What is wrong with a media query, or undefined. Browsers ignore a query they can't
 * read, so a slip would otherwise just never apply. Feature values are not checked.
 */
export function mediaQueryProblem(query: unknown): string | undefined {
	const invalid = `${JSON.stringify(query)} is not a media query, e.g. "(width < 40rem)"`;
	if (typeof query !== 'string' || !/^[\w ,.:<>=()/%+*-]+$/.test(query)) return invalid;
	// calc(…) and other functions are values.
	const reduce = (text: string): string => {
		const next = text.replace(/[a-z-]+\([^()]*\)/g, '0');
		return next === text ? text : reduce(next);
	};
	let rest = reduce(query.toLowerCase());
	for (let group; (group = /\(([^()]*)\)/.exec(rest));) {
		const inner = group[1]!.trim().replace(/ +/g, ' ');
		if (!CONDITION.test(inner)) {
			const feature = FEATURE.exec(inner)?.[1];
			if (feature === undefined) return invalid;
			if (!FEATURES.has(feature)) return `"${feature}" is not a media feature`;
		}
		rest = rest.replace(group[0], '#');
	}
	const parts = rest.split(',').map((part) => part.trim().replace(/ +/g, ' '));
	return parts.every((part) => CONDITION.test(part) || TYPED.test(part)) ? undefined : invalid;
}
