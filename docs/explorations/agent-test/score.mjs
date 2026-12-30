// Scores pages written from BRIEF.md: node score.mjs <absolute project folder>...
// A project holds design-system/ (tfs init, built), index.html and page.css. Each token is
// changed in turn to see which ones a part really uses.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire(new URL('../../../tfs/package.json', import.meta.url))(
	'playwright'
);
// part, property, tokens that fit its purpose
const PURPOSE = [
	['skip', 'z-index', /^z-max$/],
	['header', 'z-index', /^z-hi$/],
	['section-head', 'z-index', /^z-lo$/],
	['menu', 'z-index', /^z-hi-x$/],
	['body', 'background-color', /^clr-bg$/],
	['card', 'background-color', /^clr-ev$/],
	['menu', 'background-color', /^clr-ev$/],
	['submit', 'background-color', /^clr-pri$/],
	['submit', 'color', /^clr-bg$/],
	['delete', 'color|background-color|border-top-color', /^clr-neg/],
	['error', 'color|background-color|border-top-color|border-left-color', /^clr-neg/],
	['success', 'color|background-color|border-top-color|border-left-color', /^clr-pos/],
	['tag', 'background-color', /^clr-(neu|pri|pos)-a-(min|lo-x|lo)$/],
	['meta', 'color', /^clr-ink-a-hi(-x)?$/],
	['menu', 'box-shadow', /^shd-down-/],
	['sheet', 'box-shadow', /^shd-up-/],
	['field', 'height', /^sp-ctl-h/],
	['select', 'height', /^sp-ctl-h/],
	['submit', 'height', /^sp-ctl-h/],
	['signup', 'column-gap', /^gap-/],
	['card', 'padding-left', /^gap-/],
	['menu', 'padding-top', /^gap-/],
	['submit', 'padding-left', /^gap-/],
	['card', 'border-top-left-radius', /^bdr-/],
	['submit', 'border-top-left-radius', /^bdr-/],
	['field', 'border-top-width', /^bdw$/],
	['submit', 'transition-duration', /^t-(min|lo|hi|max)$/],
	['submit', 'transition-timing-function', /^ease-/],
];
const TEXT = {
	title: 'heading',
	intro: 'prose',
	submit: 'label',
	'field-label': 'label',
	tag: 'label',
	delete: 'label',
};
const b = await chromium.launch();
for (const dir of process.argv.slice(2)) {
	const css = readFileSync(`${dir}/page.css`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''),
		html = readFileSync(`${dir}/index.html`, 'utf8');
	const gen = readFileSync(`${dir}/design-system/generated/tokens.css`, 'utf8'),
		typo = readFileSync(`${dir}/design-system/generated/typography.css`, 'utf8');
	const all = css + html,
		defined = new Set([...(gen + all).matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
	const invented = new Set(
		[...all.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]).filter((n) => !defined.has(n))
	);
	for (const [c] of html.matchAll(/\btext--[\w-]+/g)) if (!typo.includes(`.${c}`)) invented.add(c);
	const hard = [],
		fontProps = [];
	for (const [, prop, value] of css
		.replace(/@media[^{]*/g, '')
		.matchAll(/([\w-]+)\s*:\s*([^;{}]+)[;}]/g)) {
		const v = value.replace(/var\([^()]*\)/g, '');
		const lengths = [...v.matchAll(/(-?[\d.]+)(px|rem|em|ch)\b/g)].filter(
			([, n, u]) => Number(n) !== 0 && Math.abs(n * { px: 1, rem: 16, em: 16, ch: 8 }[u]) <= 96
		);
		if (
			/^(font|font-size|font-weight|font-family|line-height|letter-spacing)$/.test(prop) &&
			!/inherit|^0$/.test(value)
		)
			fontProps.push(`${prop}: ${value}`);
		else if (
			lengths.length ||
			/#[0-9a-f]{3,8}\b|\b(rgb|hsl|oklch|color-mix)\(|\b(white|black|red|green)\b|[\d.]m?s\b|cubic-bezier|\bease/i.test(
				v
			) ||
			(prop === 'z-index' && /[1-9]/.test(v)) ||
			(prop === 'opacity' && !/^[01]$/.test(v.trim()))
		)
			hard.push(`${prop}: ${value.trim()}`);
	}
	const ownModes = [
		...css.matchAll(/prefers-color-scheme|data-scheme-mode|data-size-mode|light-dark/g),
	].length;
	const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
	await p.goto(`file://${dir}/index.html`);
	const tokens = [...new Set([...gen.matchAll(/^\t--([\w-]+):/gm)].map((m) => m[1]))].filter(
		(t) => !t.startsWith('text-')
	);
	const { used, missing, heights, textOf } = await p.evaluate(
		({ tokens, PURPOSE, TEXT }) => {
			const el = (part) =>
				part === 'body' ? document.body : document.querySelector(`[data-part~="${part}"]`);
			const missing = [...new Set([...PURPOSE.map(([x]) => x), ...Object.keys(TEXT)])].filter(
				(x) => !el(x)
			);
			const pairs = PURPOSE.filter(([x]) => el(x)).flatMap(([x, props]) =>
				props.split('|').map((q) => [x, q])
			);
			const heights = ['field', 'select', 'submit'].map(
				(x) => el(x)?.getBoundingClientRect().height
			);
			const st = document.createElement('style');
			st.textContent = '*,*::before,*::after{transition-property:none!important}';
			document.head.append(st);
			const read = () => pairs.map(([x, q]) => getComputedStyle(el(x)).getPropertyValue(q));
			const before = read(),
				used = {};
			const fake = (t) =>
				t.startsWith('clr')
					? 'rgb(1,2,3)'
					: t.startsWith('z-')
						? '77'
						: t.startsWith('t-')
							? '1.337s'
							: t.startsWith('ease')
								? 'cubic-bezier(.11,.22,.33,.44)'
								: t.startsWith('shd')
									? '0 0 13px rgb(1,2,3)'
									: '13.5px';
			for (const t of tokens) {
				document.documentElement.style.setProperty(`--${t}`, fake(t));
				read().forEach((v, i) => {
					if (v !== before[i]) (used[pairs[i].join(' ')] ??= []).push(t);
				});
				document.documentElement.style.removeProperty(`--${t}`);
			}
			const textOf = Object.fromEntries(
				Object.keys(TEXT).map((x) => [
					x,
					el(x) &&
						[el(x), ...el(x).querySelectorAll('*'), el(x).parentElement]
							.flatMap((e) => [...e.classList])
							.filter((c) => c.startsWith('text--'))
							.join(' '),
				])
			);
			return { used, missing, heights, textOf };
		},
		{ tokens, PURPOSE: PURPOSE.map(([a, q]) => [a, q]), TEXT }
	);
	const wrong = [];
	for (const [part, props, fit] of PURPOSE) {
		const got = props.split('|').flatMap((q) => used[`${part} ${q}`] ?? []);
		if (!got.some((t) => fit.test(t)))
			wrong.push(`${part} ${props.split('|')[0]}: ${got.join(',') || 'no token'}`);
	}
	for (const [part, role] of Object.entries(TEXT))
		if (!textOf[part]?.includes(`text--${role}`))
			wrong.push(`${part} text: ${textOf[part] || 'no class'}`);
	if (new Set(heights).size > 1) wrong.push(`row heights differ: ${heights}`);
	console.log(
		JSON.stringify(
			{
				dir: dir.split('/').pop(),
				invented: [...invented],
				hard,
				fontProps,
				ownModes,
				missing,
				wrongCount: wrong.length,
				of: PURPOSE.length + 7,
				wrong,
			},
			null,
			1
		)
	);
	await p.close();
}
await b.close();
