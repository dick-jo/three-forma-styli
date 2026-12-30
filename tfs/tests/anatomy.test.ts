import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { emitAnatomyCss, emitAnatomyJs, emitTokensCss, resolveSystem } from 'three-forma-styli';
import { fonts, resolved, system } from './everything.js';
import { fitClasses, type Fit } from './fixtures/everything/expected/anatomy.js';

// Real-browser proof of anatomy.css: fit holds in every parent layout, and a hue brings its steps.

/** px: every parent's slot, the probe's content, and a fixed sibling on the parent's main axis. */
const SLOT = { width: 240, height: 96 };
const CONTENT = { width: 60, height: 20 };
const SIBLING = 40;

/** Each parent, and the size an extrinsic probe takes in it. `null`: there is nothing to fill. */
type Parent = {
	readonly style: string;
	readonly probes?: 2;
	readonly sibling?: true;
	readonly width: number;
	readonly height: number | null;
};
const fixed = `height: ${SLOT.height}px;`;
const row = `${fixed} display: flex;`;
const column = `${row} flex-direction: column;`;
const PARENTS: Record<string, Parent> = {
	'block, height from content': { style: '', width: SLOT.width, height: null },
	'block, fixed height': { style: fixed, ...SLOT },
	'flex row + sibling': {
		style: row,
		sibling: true,
		width: SLOT.width - SIBLING,
		height: SLOT.height,
	},
	'flex row, two probes': { style: row, probes: 2, width: SLOT.width / 2, height: SLOT.height },
	'flex column + sibling': {
		style: column,
		sibling: true,
		width: SLOT.width,
		height: SLOT.height - SIBLING,
	},
	'flex column, two probes': {
		style: column,
		probes: 2,
		width: SLOT.width,
		height: SLOT.height / 2,
	},
	grid: { style: `${fixed} display: grid;`, ...SLOT },
	absolute: { style: `${fixed} position: relative;`, ...SLOT },
};
const FITS: Fit[] = ['intrinsic', 'extrinsic'];
const CELLS = Object.keys(PARENTS).flatMap((parent) =>
	FITS.flatMap((x) => FITS.map((y) => ({ parent, x, y })))
);
const cellId = ({ parent, x, y }: (typeof CELLS)[number]) =>
	`${parent}-${x}-${y}`.replaceAll(/[^a-z]+/g, '-');

const defaults = { x: 'intrinsic', y: 'intrinsic' } as const;
const fitCells = CELLS.map((cell) => {
	const { style, probes = 1, sibling } = PARENTS[cell.parent]!;
	const place = cell.parent === 'absolute' ? 'position: absolute; top: 0; left: 0;' : '';
	const probe = `<div style="display: inline-flex; ${place}" class="probe ${fitClasses({ fitX: cell.x, fitY: cell.y }, defaults)}"><span style="flex: none; width: ${CONTENT.width}px; height: ${CONTENT.height}px"></span></div>`;
	const beside = `<div style="flex: none; width: ${SIBLING}px; height: ${SIBLING}px"></div>`;
	return `<div id="${cellId(cell)}" style="width: ${SLOT.width}px; ${style}">${probe.repeat(probes)}${sibling ? beside : ''}</div>`;
}).join('\n');

const page = `<!doctype html>
<style>
	.control { height: 10px }
	${emitTokensCss(resolved, fonts.stacks)}${emitAnatomyCss(resolved)}
</style>
${fitCells}
<div style="display: flex; width: ${SLOT.width}px; height: ${SLOT.height}px">
	<div id="own-size" class="${fitClasses({}, defaults)}" style="--fit-width: 70px; --fit-height: 32px">
		<div id="own-size-child" class="${fitClasses({}, defaults)}"><div style="width: 9px; height: 9px"></div></div>
	</div>
</div>
${['row', 'column']
	.map((direction) => {
		const parent = `<div style="display: flex; flex-direction: ${direction}; width: 100px; height: 100px">`;
		const pushed = `--fit-width: 80px; --fit-height: 80px`;
		const long = `<div class="long-${direction} ${fitClasses({ fit: 'extrinsic' }, defaults)}"><div style="width: 300px; height: 300px"></div></div>`;
		return `${parent}${long}${long}</div>
${parent}${`<div class="squeezed-${direction} ${fitClasses({}, defaults)}" style="${pushed}"></div>`.repeat(2)}</div>
${parent}<div class="grown-${direction} ${fitClasses({}, defaults)}" style="flex-grow: 1; ${pushed}"></div></div>`;
	})
	.join('\n')}
<div id="override" class="control ${fitClasses({ fitY: 'extrinsic' }, defaults)}"></div>
<div id="pri" class="clrway--pri"><i id="inside"></i><div id="duo" class="clrway--duo"></div></div>
<div data-scheme-mode="light"><div id="light" class="clrway--pri"></div></div>
`;

let browser: Browser;
let tab: Page;
beforeAll(async () => {
	browser = await chromium.launch();
	tab = await browser.newPage({ colorScheme: 'dark' });
	await tab.setContent(page);
});
afterAll(() => browser?.close());

const sizes = (selector: string) =>
	tab.$$eval(selector, (elements) =>
		elements.map((element) => {
			const { width, height } = element.getBoundingClientRect();
			return { width, height };
		})
	);
const read = (id: string, name: string) =>
	tab.$eval(
		`#${id}`,
		(element, property) => getComputedStyle(element).getPropertyValue(property),
		`--${name}`
	);

describe('fit', () => {
	it.each(CELLS)('$parent: x $x, y $y', async (cell) => {
		const parent = PARENTS[cell.parent]!;
		const width = cell.x === 'extrinsic' ? parent.width : CONTENT.width;
		const height = cell.y === 'extrinsic' ? parent.height : CONTENT.height;
		const found = await sizes(`#${cellId(cell)} > .probe`);
		expect(found).toHaveLength(parent.probes ?? 1);
		for (const size of found) {
			expect(size.width).toBeCloseTo(width, 0);
			if (height !== null) expect(size.height).toBeCloseTo(height, 0);
		}
	});

	it('a component may fix its own size, and its children do not inherit it', async () => {
		expect(await sizes('#own-size')).toEqual([{ width: 70, height: 32 }]);
		expect(await sizes('#own-size-child')).toEqual([{ width: 9, height: 9 }]);
	});

	it.each(['row', 'column'])(
		'two extrinsic in a %s share it, however long their content',
		async (direction) => {
			const share = direction === 'row' ? { width: 50, height: 100 } : { width: 100, height: 50 };
			expect(await sizes(`.long-${direction}`)).toEqual([share, share]);
		}
	);

	it.each(['row', 'column'])(
		'a %s can neither squeeze nor grow an intrinsic size',
		async (direction) => {
			const own = { width: 80, height: 80 };
			expect(await sizes(`.squeezed-${direction}`)).toEqual([own, own]);
			expect(await sizes(`.grown-${direction}`)).toEqual([own]);
		}
	);

	it('any component rule wins, even one that comes first', async () => {
		expect((await sizes('#override'))[0]!.height).toBe(10);
	});

	it('the axis wins over the shorthand, which wins over the default', () => {
		expect(fitClasses({}, { x: 'extrinsic', y: 'intrinsic' })).toBe(
			'fit-x--extrinsic fit-y--intrinsic'
		);
		expect(fitClasses({ fit: 'extrinsic', fitY: 'intrinsic' }, defaults)).toBe(
			'fit-x--extrinsic fit-y--intrinsic'
		);
	});
});

describe('clrway', () => {
	it('sets the hue and its steps, for everything inside', async () => {
		expect(await read('pri', 'clrway')).toBe(await read('pri', 'clr-pri'));
		expect(await read('inside', 'clrway-a-lo')).toBe(await read('pri', 'clr-pri-a-lo'));
		expect(await read('duo', 'clrway-a-min')).toBe(await read('duo', 'clr-duo-a-min'));
	});

	it('follows the mode it is in', async () => {
		expect(await read('light', 'clrway')).toBe('oklch(0.45 0.18 285)');
	});
});

it('writes only what was asked for', () => {
	const small = resolveSystem({ ...system, anatomy: { rank: ['pri'] }, purposes: {} });
	expect(emitAnatomyCss(small)).not.toMatch(/fit|clrway/);
	expect(emitAnatomyJs(small)).not.toContain('fitClasses');
});
