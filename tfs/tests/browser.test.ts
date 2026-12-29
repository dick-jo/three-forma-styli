import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { emitTokensCss, emitTypographyCss } from 'three-forma-styli';
import { fonts, resolved } from './everything.js';
import { typographyClassName } from './fixtures/everything/expected/typography.js';

// Real-browser proof that the generated CSS resolves correctly in nested and combined modes.
const css = emitTokensCss(resolved, fonts.stacks) + emitTypographyCss(resolved);

const page = `
<style>${css}</style>
<div id="root"></div>
<div data-size-mode="s"><div id="s"></div>
	<div data-size-mode="regular"><div id="s-regular"></div></div>
	<div data-scheme-mode="light"><div id="s-then-light"></div></div>
</div>
<div data-scheme-mode="light"><div id="light"></div>
	<div data-size-mode="s"><div id="light-then-s"></div></div>
	<div data-scheme-mode="dark"><div id="light-dark"></div></div>
</div>
<div data-scheme-mode="light" data-size-mode="s"><div id="both"></div></div>
<p id="label" class="${typographyClassName({ role: 'label', size: 's' })}">x</p>
<p id="label-choice" class="${typographyClassName({ role: 'label', size: 's', fontStyle: 'italic', weight: 'max' })}">x</p>
<div data-size-mode="s"><p id="label-small" class="${typographyClassName({ role: 'label', size: 's' })}">x</p></div>
<p id="whole-row" style="font: var(--text-label-s)">x</p>
<div data-size-mode="s"><div data-size-mode="regular"><div data-scheme-mode="light"><div id="s-regular-light"></div></div></div></div>
<div data-size-mode="regular"><div data-size-mode="s"><div data-scheme-mode="light"><div id="regular-s-light"></div></div></div></div>
<div data-size-mode="s"><div data-size-mode="regular"><div data-scheme-mode="light" data-size-mode="s"><div id="s-regular-both"></div></div></div></div>
<div style="position: relative; width: 10px; height: 10px">
	<div style="position: absolute; inset: 0; z-index: var(--z-hi)" id="z-hi"></div>
	<div style="position: absolute; inset: 0; z-index: var(--z-lo)" id="z-lo"></div>
</div>
<p id="scheme-root" style="color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255))">x</p>
<div data-scheme-mode="light"><p id="scheme-light" style="color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255))">x</p>
	<div data-scheme-mode="dark"><p id="scheme-light-dark" style="color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255))">x</p></div>
	<div data-size-mode="s"><p id="scheme-light-s" style="color: light-dark(rgb(0, 0, 0), rgb(255, 255, 255))">x</p></div>
</div>
`;

const DARK_SHD = 'oklch(0.06 0 0 / 0.25)';
const LIGHT_SHD = 'oklch(0.2 0 0 / 0.25)';
const ORDINARY_MAX = (c: string) => `0px 3px 6px ${c}, 0px 20px 48px -8px ${c}`;
const SMALL_MAX = (c: string) => `0px 2px 4px ${c}, 0px 12px 32px -6px ${c}`;

let browser: Browser;
let tab: Page;
const read = (id: string, name: string) =>
	tab.$eval(
		`#${id}`,
		(element, property) => getComputedStyle(element).getPropertyValue(property).trim(),
		`--${name}`
	);

const style = (id: string) =>
	tab.$eval(`#${id}`, (element) => {
		const s = getComputedStyle(element);
		return {
			fontSize: s.fontSize,
			fontWeight: s.fontWeight,
			fontStyle: s.fontStyle,
			lineHeight: s.lineHeight,
			letterSpacing: s.letterSpacing,
			textTransform: s.textTransform,
			fontFamily: s.fontFamily,
		};
	});

beforeAll(async () => {
	browser = await chromium.launch();
	tab = await browser.newPage();
	await tab.setContent(page);
});
afterAll(() => browser?.close());

describe('tokens.css in a browser', () => {
	it('ordinary values at the root', async () => {
		expect(await read('root', 'sp-1')).toBe('8px');
		expect(await read('root', 'gap-s')).toBe('8px');
		expect(await read('root', 'shd-down-max')).toBe(ORDINARY_MAX(DARK_SHD));
	});

	it('references follow a mode (gap follows spacing)', async () => {
		expect(await read('s', 'gap-s')).toBe('6px');
		expect(await read('s', 'bdr-max')).toBe('18px');
	});

	it('spacing ranges follow spacing; base is unsuffixed', async () => {
		expect(await read('root', 'sp-ctl-h')).toBe('40px');
		expect(await read('root', 'sp-ctl-h-min')).toBe('24px');
		expect(await read('s', 'sp-ctl-h')).toBe('30px');
		expect(await read('s-regular', 'sp-ctl-h')).toBe('40px');
	});

	it('layers stack by position, not by source order', async () => {
		const top = await tab.$eval('#z-lo', (element) => {
			const { x, y } = element.getBoundingClientRect();
			return document.elementFromPoint(x + 1, y + 1)?.id;
		});
		expect(top).toBe('z-hi');
	});

	it('a mode with no changes restores ordinary values inside another mode', async () => {
		expect(await read('s-regular', 'gap-s')).toBe('8px');
		expect(await read('light-dark', 'clr-pri')).toBe('oklch(0.7 0.16 285)');
		expect(await read('light-dark', 'shd-down-lo')).toContain(DARK_SHD);
	});

	it('shadow colour follows scheme', async () => {
		expect(await read('light', 'shd-down-max')).toBe(ORDINARY_MAX(LIGHT_SHD));
		expect(await read('light', 'shd-glow-pri-lo')).toBe(
			'0px 0px 12px oklch(0.45 0.18 285 / 0.125)'
		);
	});

	it('shadow shape follows size while colour follows scheme, however they are nested', async () => {
		expect(await read('s-then-light', 'shd-down-max')).toBe(SMALL_MAX(LIGHT_SHD));
		expect(await read('light-then-s', 'shd-down-max')).toBe(SMALL_MAX(LIGHT_SHD));
		expect(await read('both', 'shd-down-max')).toBe(SMALL_MAX(LIGHT_SHD));
	});

	it('the nearest size mode wins when size is re-nested', async () => {
		expect(await read('s-regular-light', 'shd-down-max')).toBe(ORDINARY_MAX(LIGHT_SHD));
		expect(await read('regular-s-light', 'shd-down-max')).toBe(SMALL_MAX(LIGHT_SHD));
		expect(await read('s-regular-both', 'shd-down-max')).toBe(SMALL_MAX(LIGHT_SHD));
	});

	it('a typography class applies the whole size row', async () => {
		expect(await style('label')).toEqual({
			fontSize: '12px',
			fontWeight: '500',
			fontStyle: 'normal',
			lineHeight: '15px',
			letterSpacing: '0.18px',
			textTransform: 'uppercase',
			fontFamily: fonts.stacks.label,
		});
	});

	it('style and weight classes override the row', async () => {
		expect(await style('label-choice')).toMatchObject({
			fontWeight: '700',
			fontStyle: 'italic',
			fontSize: '12px',
		});
	});

	it('typography follows size modes', async () => {
		expect(await style('label-small')).toMatchObject({ fontSize: '11px' });
	});

	it('the whole-row token sets family, size, weight and line height in one', async () => {
		expect(await style('whole-row')).toMatchObject({
			fontSize: '12px',
			fontWeight: '500',
			lineHeight: '15px',
			fontFamily: fonts.stacks.label,
		});
	});

	it('color-scheme follows the nearest palette polarity, so light-dark() resolves per scheme', async () => {
		const scheme = (id: string) =>
			tab.$eval(`#${id}`, (element) => {
				const s = getComputedStyle(element);
				return { colorScheme: s.colorScheme, color: s.color };
			});
		const DARK = { colorScheme: 'dark', color: 'rgb(255, 255, 255)' };
		const LIGHT = { colorScheme: 'light', color: 'rgb(0, 0, 0)' };
		expect(await scheme('scheme-root')).toEqual(DARK);
		expect(await scheme('scheme-light')).toEqual(LIGHT);
		expect(await scheme('scheme-light-dark')).toEqual(DARK);
		expect(await scheme('scheme-light-s')).toEqual(LIGHT);
	});

	it('font sizes follow size', async () => {
		expect(await read('both', 'fs-1')).toBe('0.6875rem');
		expect(await read('light', 'fs-1')).toBe('0.75rem');
	});
});
