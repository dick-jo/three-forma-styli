import type { ModeCatalogue } from './axes.js';
import type { SpacingPicksDraft } from './spacing.js';

type BorderDraft = {
	readonly radius: SpacingPicksDraft;
	readonly width: {
		readonly unit: string;
		readonly value: number;
		readonly modes?: ModeCatalogue<{ readonly value?: number }>;
	};
};

export function defineBorder<const T extends BorderDraft>(border: T): T {
	return border;
}
