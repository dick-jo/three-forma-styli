/** Fixed positions for semantic size ranges. `base` is emitted unsuffixed. */
export const SIZE_RANGE_POSITIONS = ['min', 's', 'base', 'l', 'max'] as const;
export type SizeRangeIdentity = (typeof SIZE_RANGE_POSITIONS)[number];

/** Fixed positions for semantic strength ranges. `base` is emitted unsuffixed. */
export const STRENGTH_RANGE_POSITIONS = ['min', 'lo', 'base', 'hi', 'max'] as const;
export type StrengthRangeIdentity = (typeof STRENGTH_RANGE_POSITIONS)[number];
