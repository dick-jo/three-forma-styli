/**
 * The order of CSS properties inside a rule, outside in: the box, where it sits, what it lays
 * out, then how it looks. Properties not listed (cursor, overflow, opacity…) may go anywhere.
 */
export const PROPERTY_ORDER: Readonly<Record<string, readonly string[]>> = {
	container: ['container', 'container-name', 'container-type'],
	box: [
		...['width', 'inline-size', 'min-width', 'min-inline-size', 'max-width', 'max-inline-size'],
		...['height', 'block-size', 'min-height', 'min-block-size', 'max-height', 'max-block-size'],
		'aspect-ratio',
		...['margin', 'margin-block', 'margin-block-start', 'margin-block-end'],
		...['margin-inline', 'margin-inline-start', 'margin-inline-end'],
		...['margin-top', 'margin-right', 'margin-bottom', 'margin-left'],
		...['padding', 'padding-block', 'padding-block-start', 'padding-block-end'],
		...['padding-inline', 'padding-inline-start', 'padding-inline-end'],
		...['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
		'box-sizing',
		...['position', 'inset', 'inset-block', 'inset-block-start', 'inset-block-end'],
		...['inset-inline', 'inset-inline-start', 'inset-inline-end'],
		...['top', 'right', 'bottom', 'left'],
	],
	'place in parent': [
		...['flex', 'flex-grow', 'flex-shrink', 'flex-basis'],
		...['grid-area', 'grid-column', 'grid-column-start', 'grid-column-end'],
		...['grid-row', 'grid-row-start', 'grid-row-end'],
		...['place-self', 'align-self', 'justify-self', 'order'],
	],
	layout: [
		...['display', 'flex-flow', 'flex-direction'],
		...['grid-template', 'grid-template-columns', 'grid-template-rows', 'grid-template-areas'],
		...['grid-auto-flow', 'grid-auto-columns', 'grid-auto-rows'],
		...['place-content', 'align-content', 'justify-content'],
		...['place-items', 'align-items', 'justify-items'],
		...['flex-wrap', 'gap', 'row-gap', 'column-gap'],
	],
	background: [
		...['background', 'background-color', 'background-image'],
		...['background-size', 'background-position', 'background-repeat'],
	],
	'border and effects': [
		...['border', 'border-width', 'border-style', 'border-color'],
		...['border-block', 'border-inline'],
		...['border-top', 'border-right', 'border-bottom', 'border-left'],
		...['border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width'],
		...['border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color'],
		...['border-radius', 'border-top-left-radius', 'border-top-right-radius'],
		...['border-bottom-right-radius', 'border-bottom-left-radius'],
		...['outline', 'outline-width', 'outline-style', 'outline-color', 'outline-offset'],
		'box-shadow',
	],
	text: [
		...['color', 'fill', 'stroke', 'stroke-width'],
		...['font', 'font-family', 'font-size', 'font-style', 'font-weight'],
		...['line-height', 'letter-spacing', 'text-transform', 'text-align'],
	],
	animation: [
		...['animation', 'animation-name', 'animation-duration', 'animation-delay'],
		...['animation-iteration-count', 'animation-direction', 'animation-fill-mode'],
		'animation-timing-function',
	],
	transition: [
		...['transition', 'transition-property', 'transition-duration'],
		...['transition-timing-function', 'transition-delay', 'transition-behavior'],
	],
	last: ['z-index'],
};
