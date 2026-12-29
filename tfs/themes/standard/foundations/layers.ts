import { defineLayers } from 'three-forma-styli';

// Stacking within the page. The page itself is 0: it needs no z-index, so no token.
// Dialogs and popovers in the browser's top layer (showModal(), popover) need none either.
export const layers = defineLayers({
	min: -1, // behind the content: decorative backdrops
	'lo-x': 1, // lifted within the content: hover cards
	lo: 2, // sticky section and table headers
	hi: 4, // fixed site header and nav
	'hi-x': 6, // anchored popups outside the top layer
	max: 12, // skip link, dev overlays
});
