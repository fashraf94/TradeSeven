// src/components/Flagship/StockSheet.jsx
//
// TAP ANY STOCK and this comes up from the bottom, always in the same place:
// its plan on one line, what both agents say, and the way to its own page.

import React from 'react';
import { C, LAYER, ONE_LINE, tint, type } from './gameStyle';
import { Button, CloseButton } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { BothSay } from './parts/Figure';
import { PlanLine, StylePicker } from './parts/PlanParts';

export default function StockSheet({ sheet, coach, direction, onClose, onSee, onStyle, onAct, boxRef }) {
  const { symbol, name, inDirection, plan, shadow, coach: gold, see, act } = sheet;
  return (
    <section ref={boxRef} aria-label={symbol} style={{ position: 'absolute', zIndex: LAYER.bar, left: 10, right: 10, bottom: 8, maxHeight: 'calc(100% - 118px)', overflowY: 'auto', borderRadius: 22, border: `1.5px solid ${tint('white', 20)}`, background: C.sheet, boxShadow: `0 -10px 44px ${C.shade}`, padding: '10px 8px 14px 14px', animation: 'fg-sheet .24s ease-out both' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={type(21, 25, 800, -0.02)}>{symbol}</span>
        <span style={{ flex: 1, minWidth: 0, ...type(13, 17), color: C.ink3, ...ONE_LINE }}>{name}</span>
        {inDirection && <DirectionMark id={direction} size={18} label="Fits your direction" />}
        <CloseButton onPress={onClose} />
      </div>
      {plan && (
        <div style={{ margin: '0 8px 11px 0' }}>
          {plan.when && <div style={{ marginBottom: 5, ...type(12.5, 16, 600), color: C.ink2 }}>{plan.when}</div>}
          <PlanLine plan={plan} size={14} height={7} gap={11} />
          {plan.canChange && <div style={{ marginTop: 11 }}><StylePicker value={plan.picked} onPick={onStyle} />{plan.from && <div style={{ marginTop: 6, ...type(12.5, 17), color: C.ink2 }}>{plan.from}</div>}</div>}
        </div>
      )}
      <BothSay coach={coach} shadow={shadow} coachSays={gold} style={{ paddingRight: 8 }} />
      <div style={{ display: 'flex', gap: 8, margin: '12px 6px 0 0' }}>
        <Button kind="see" onPress={onSee} label={`${see}, ${symbol}`} style={{ width: 'auto', flex: '1 1 0' }}>{see}</Button>
        {act && <Button onPress={onAct} style={{ width: 'auto', flex: '1.7 1 0', height: 46 }} text={{ fontSize: 15 }}>{act.text}</Button>}
      </div>
    </section>
  );
}
