// src/components/Flagship/Huddle.jsx
//
// THE HUDDLE: the player and their two agents in one place. It opens over the
// tab the player is on, under the score, and closes back to it. Three parts:
// what the team is about now, the plans and the orders, and the record.

import React, { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { C, LAYER, TOUCH, tint, type } from './gameStyle';
import NowPart from './huddle/NowPart';
import PlansPart from './huddle/PlansPart';
import RecordPart from './huddle/RecordPart';
import { Choices } from './parts/Buttons';
import { useDialog } from './parts/useDialog';
import { momentOf } from './model/huddleModel';

const PARTS = [{ id: 'now', label: 'Now' }, { id: 'plans', label: 'Plans' }, { id: 'record', label: 'Record' }];
const BODY = { now: NowPart, plans: PlansPart, record: RecordPart };

/** @param {Object} on close(), to(part), and what the three parts need (see each of them) */
export default function Huddle({ facts, ui, calm, on }) {
  const box = useRef(null), part = ui.huddlePart, Body = BODY[part], moment = momentOf(facts);
  useDialog(box, on.close, false);
  // a button that answered the team is gone with its question: keep the keyboard in the Huddle
  useEffect(() => { if (document.activeElement === document.body) box.current?.focus({ preventScroll: true }); }, [moment, part]);
  return (
    <section ref={box} aria-label="Huddle" tabIndex={-1} style={{ position: 'absolute', zIndex: LAYER.bar, inset: '8px 0 0', display: 'flex', flexDirection: 'column', borderRadius: '26px 26px 0 0', background: `linear-gradient(180deg, ${C.sheet} 0%, ${C.panel} 190px)`, boxShadow: `0 -1.5px 0 ${tint('white', 17)}, 0 -16px 44px ${C.drop}`, overflow: 'hidden', outline: 'none', animation: 'fg-sheet .26s ease-out both' }}>
      <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: 8, width: 40, height: 4, marginLeft: -20, borderRadius: 2, background: tint('white', 30) }} />
      <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 50, padding: '8px 8px 0 18px' }}>
        <h1 style={{ margin: 0, ...type(20, 25, 800, -0.03) }}>Huddle</h1>
        <button type="button" onClick={on.close} aria-label="Close the Huddle" style={{ width: TOUCH, height: TOUCH, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0, border: 0, background: 'transparent', color: C.ink2, cursor: 'pointer' }}><ChevronDown aria-hidden="true" size={24} strokeWidth={2.4} /></button>
      </div>
      <div style={{ flex: 'none', padding: '0 16px' }}><Choices label="The Huddle's parts" options={PARTS} value={part} onPick={on.to} height={40} size={14} radius={15} /></div>
      <div key={part} data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '0 16px 20px' }}><Body facts={facts} ui={ui} calm={calm} on={on} /></div>
    </section>
  );
}
