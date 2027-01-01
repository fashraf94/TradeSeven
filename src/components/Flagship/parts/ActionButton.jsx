// src/components/Flagship/parts/ActionButton.jsx
//
// What the player can do about a stock right now (model/pageModel.js
// actionsOf): at the foot of its page on a phone, in the Huddle beside it on a
// wide screen.

import React from 'react';
import { C, tint, type } from '../gameStyle';
import { AtComma } from './Buttons';

const edge = (color) => `1.5px solid ${color}`;
const KINDS = {
  primary: { background: C.teal, color: C.onTeal }, gold: { background: C.gold, color: C.onGold }, you: { background: C.you, color: C.onYou }, ghost: { border: edge(tint('white', 26)) },
  watching: { border: edge(tint('teal', 50)), background: tint('teal', 14), color: C.teal }, off: { background: tint('white', 7), color: C.ink2, cursor: 'default' },
};

/** @param {{ id: string, text: string, kind: string }} action `off` only says why there is nothing to do */
export default function ActionButton({ action: { id, text, kind }, onAct, style }) {
  return (
    <button type="button" onClick={() => onAct(id)} disabled={kind === 'off'} aria-pressed={id === 'watch' ? kind === 'watching' : undefined}
      style={{ minWidth: 0, height: 50, padding: '0 6px', borderRadius: 12, border: edge('transparent'), background: 'transparent', cursor: 'pointer', ...KINDS[kind], ...style }}><span style={{ display: 'block', ...type(14.5, 18, 700, -0.01) }}><AtComma>{text}</AtComma></span></button>
  );
}
