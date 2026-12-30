import { defineAnatomy } from 'three-forma-styli';

// The choices every component shares. What a rank or size looks like stays in the component.
export const anatomy = defineAnatomy({
	rank: ['pri', 'duo', 'tri', 'tet', 'pen'], // how loud, strongest first
	clrway: 'colorways', // which hue: a colour group from color.ts
	fit: true, // who sizes it, per axis: itself (intrinsic) or its parent (extrinsic)
});
