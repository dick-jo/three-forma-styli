import { SIZE_POSITIONS } from '../const.js';

/** A sized position's name: `label` for base, `label-s` otherwise. */
export function sizedName(prefix: string, size: string): string {
	return size === 'base' ? prefix : `${prefix}-${size}`;
}

/** The sizes present, smallest first. */
export function sizesInOrder<Value>(sizes: Readonly<Record<string, Value>>): [string, Value][] {
	return SIZE_POSITIONS.flatMap((size) => {
		const value = sizes[size];
		return value === undefined ? [] : [[size, value] as [string, Value]];
	});
}
