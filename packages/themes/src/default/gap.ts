import { DesignSystem, GapMode } from '@three-forma-styli/core';

export const gapThemes: Record<string, GapMode> = {
	default: {
		isDefault: true,
		tokens: {
			spacingMode: 'default', // Explicitly based on default spacing
			min: 'min', // Use spacing min
			s: 1, // 1x base spacing
			base: 2, // 2x base spacing
			l: 3, // 3x base spacing
			max: 4, // 4x base spacing
		},
	},
	small: {
		tokens: {
			spacingMode: 'small', // Explicitly based on small spacing
			min: 'min',
			s: 1,
			base: 2,
			l: 3,
			max: 4,
		},
	},
	large: {
		tokens: {
			spacingMode: 'large', // Explicitly based on large spacing
			min: 'min',
			s: 1,
			base: 2,
			l: 3,
			max: 4,
		},
	},
};

// Export combined gap configuration
export const gap: DesignSystem['gap'] = {
	modes: Object.entries(gapThemes).map(([name, theme]) => ({
		name,
		...theme,
	})),
};
