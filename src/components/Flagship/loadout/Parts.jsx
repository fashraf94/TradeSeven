// src/components/Flagship/loadout/Parts.jsx
//
// WHAT THE LOADOUT'S TWO SHEETS SHARE, on a phone and on a wide screen: how a
// coach trades with what the player can change about it, and the button that
// puts a change on.

import React from 'react';
import { C, soft, tint, type } from '../gameStyle';
import { Button, Choices } from '../parts/Buttons';

const H2 = { margin: 0, ...type(16.5, 21, 700, -0.01) };
/** Everything that has a size, on a phone and beside the large figure. */
const PHONE = {
  small: type(12.5, 16), fact: { marginTop: 1, minHeight: 36, ...type(14, 18, 600) }, push: { height: 44, size: 13.5, style: { marginTop: 8 } }, said: { marginTop: 7, ...type(13, 17), textAlign: 'center' },
  habits: 16, gap: 8, habit: { minHeight: 67, padding: '8px 12px', borderRadius: 15 }, name: type(13.5, 18, 700), line: type(12, 15),
};
const WIDE = {
  small: type(13, 17), fact: { marginTop: 2, minHeight: 40, ...type(15, 20, 600) }, push: { height: 46, size: 14, style: { marginTop: 10 } }, said: { marginTop: 9, minHeight: 36, ...type(13.5, 18) },
  habits: 14, gap: 10, habit: { minHeight: 74, padding: '10px 13px', borderRadius: 17 }, name: type(14, 18, 700), line: { marginTop: 2, ...type(12.5, 16) },
};

/**
 * What a coach drafts, what it does on a close call, how hard it pushes and its two habits.
 * @param {Object} sheet what ../model/loadoutModel.js coachSheet works out
 */
export function CoachDetails({ sheet, wide = false, on }) {
  const { drafts, atTwo, looksFor, pushes, push, pushLine, plans, habits } = sheet, at = wide ? WIDE : PHONE, small = { ...at.small, color: C.ink2 };
  const fact = (title, text) => <div><div style={small}>{title}</div><div style={at.fact}>{text}</div></div>;
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>{fact('Drafts', drafts)}{fact('On a close call', atTwo)}<div style={{ gridColumn: '1 / -1', marginTop: -6 }}>{fact('Looks for these patterns first', looksFor)}</div></div>
      {wide && <h2 style={{ ...H2, marginTop: 22 }}>How hard it pushes</h2>}
      <Choices label="How hard it pushes" options={pushes} value={push} onPick={(next) => on.tune({ push: next })} radius={15} on={C.gold} onInk={C.onGold} {...at.push} />
      <div style={{ ...at.said, color: C.ink2 }}>{pushLine}<br /><span style={{ fontWeight: 600, color: C.ink }}>{plans}</span></div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginTop: at.habits }}><h2 style={H2}>Two habits</h2><span style={small}>Pick two</span></div>
      <div role="group" aria-label="Two habits" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: at.gap }}>
        {habits.map((h) => (
          <button key={h.id} type="button" onClick={() => on.habit(h.id)} aria-pressed={h.on} style={{ minWidth: 0, ...at.habit, border: `1.5px solid ${h.on ? soft(C.gold, 75) : tint('white', 12)}`, background: h.on ? tint('gold', 12) : 'transparent', textAlign: 'left', cursor: 'pointer' }}>
            <span style={{ display: 'block', ...at.name, color: h.on ? C.ink : C.ink2 }}>{h.name}</span><span style={{ display: 'block', ...at.line, color: C.ink3 }}>{h.line}</span>
          </button>
        ))}
      </div>
    </>
  );
}

const TONES = { coach: { background: C.gold, color: C.onGold }, direction: { background: C.you, color: C.onYou }, off: { background: tint('white', 7), color: C.ink2 } };
/** Puts the change on. It waits while a habit is missing. */
export const Done = ({ what, done, onPress }) => <Button onPress={onPress} disabled={done.off} style={TONES[done.off ? 'off' : what]}>{done.text}</Button>;
