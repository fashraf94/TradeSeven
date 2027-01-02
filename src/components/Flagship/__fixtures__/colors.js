// src/components/Flagship/__fixtures__/colors.js
//
// EVERY COLOR IS THE APP'S (BUILD_RULES §10), read from what is really drawn:
// the style of an element, or a style sheet. Each color in it has to be a token
// that src/theme/tokens.css defines, or a mix of such tokens. It knows the few
// other words a color may stand between, and calls everything else strange: a
// named color, a hex number, a color function, a picture from somewhere.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../theme/tokens.css'), 'utf8');
/** The names of the app's tokens, without --ft-. */
export const TOKENS = new Set([...CSS.matchAll(/^\s*--ft-([a-z0-9-]+)\s*:/gm)].map((m) => m[1]));

const PAINTS = /^(?:color|background(?:-color|-image)?|(?:border|outline)[a-z-]*|box-shadow|text-shadow|filter|backdrop-filter|fill|stroke|caret-color|accent-color|-webkit-text[a-z-]*)$/;
const PLAIN = new Set(['var', 'color-mix', 'in', 'srgb', 'transparent', 'currentcolor', 'inherit', 'none', 'initial', 'linear-gradient', 'repeating-linear-gradient', 'radial-gradient', 'drop-shadow', 'deg', 'px', 'em', 'vmax', 'at', 'to', 'circle', 'ellipse', 'left', 'right', 'top', 'bottom', 'center', 'solid', 'dashed', 'inset', 'auto', 'hidden', 'padding-box', 'border-box', 'separate', 'collapse', 'important']);

/**
 * @param {string} css declarations, as an element's style attribute has them
 * @returns {string[]} what in them is no color of the app's
 */
export function strangeColors(css) {
  return css.split(/[;{}]/).flatMap((line) => {
    const [, prop, value] = /^\s*([a-z-]+)\s*:([\s\S]+)$/.exec(line) ?? [];
    if (!prop || !PAINTS.test(prop)) return [];
    const unknown = [...value.matchAll(/--ft-([a-z0-9-]+)/g)].filter(([, name]) => !TOKENS.has(name)).map(([name]) => name);
    // rgb() may hold the three numbers of a token, and none of its own
    const words = value.replace(/rgba?\(var\(--ft-[a-z0-9-]+-rgb\)/g, '(').replace(/--ft-[a-z0-9-]+/g, '').match(/#[0-9a-z]+|[a-z][a-z-]*/gi) ?? [];
    return [...unknown, ...words.filter((word) => !PLAIN.has(word.toLowerCase()))].map((word) => `${prop}: ${word}`);
  });
}
