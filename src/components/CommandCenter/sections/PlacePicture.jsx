// src/components/CommandCenter/sections/PlacePicture.jsx
//
// Connections — A PLACE'S PICTURE IN ITS ROUND WINDOW: one of the 54 drawings of a plan's idea, or one of the eight that were made for the places
// (src/data/ideaPictures.js). No other file draws a place, and none but this one knows the eight. The colors of a drawing are that file's own
// (docs/BUILD_RULES.md section 10); the window's ground and its ring are the app's.
// A place's name always stands beside its picture, so a screen reader is told nothing of it.

import React from 'react';
import { IDEA_PICTURES, PLACE_PICTURES } from '../../../data/ideaPictures';
import { cssVar } from '../../../theme/cssTokens';
import { C, tint } from '../hub/hubStyle';
import { shapeOf } from './MonitorPicture';

/** What the window shows of a drawing, in the drawing's own numbers: it stands on 0, is about 200 wide, and the window reaches a little under its ground. */
const WINDOW = '-13 -178 226 226';

/** The shapes alone, so that a press elsewhere never draws them again. */
const Drawn = /* @__PURE__ */ React.memo(function Drawn({ id }) {
  return (PLACE_PICTURES[id] ?? IDEA_PICTURES[id]).shapes.map(shapeOf);
});

/** The ring of a picture that is nothing special: in the walk, and on the shelf. */
const plainRing = () => `inset 0 0 0 1.5px ${tint('scrim', 0.16)}`;

/**
 * @param {string} p.id      the drawing's id, a place's `picture`
 * @param {number|string} p.size  its width and height
 * @param {string} [p.ring]  its ring and glow, as a box-shadow
 */
export default function PlacePicture({ id, size, ring = plainRing() }) {
  return (
    <span aria-hidden="true" data-hub-place-picture={id} style={{ display: 'block', flex: 'none', width: size, height: size, borderRadius: '50%', overflow: 'hidden', background: `radial-gradient(circle at 50% 30%, ${cssVar('bg-elevated')}, ${C.surface})`, boxShadow: ring }}>
      <svg viewBox={WINDOW} style={{ display: 'block', width: '100%', height: '100%' }}><Drawn id={id} /></svg>
    </span>
  );
}
