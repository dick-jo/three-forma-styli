import { defineClamp } from 'three-forma-styli';

// The widest a block of content may get: width: min(100%, var(--clamp-l)).
export const clamp = defineClamp({ unit: 'px', min: 640, s: 960, l: 1200, max: 1600 });
