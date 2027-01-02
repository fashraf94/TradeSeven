// src/components/Flagship/DraftPage.jsx
//
// THE DRAFT: one pick is the player's, the next one the team's. On top whose
// turn it is and the seven places filling up; under it what each agent wants,
// with its plan; then the board. The team says what each of the two wants
// before it takes a stock, so the player sees why.

import React, { useEffect, useRef } from 'react';
import { BOTH, C, HIDDEN, ONE_LINE, digits, glide, inkOf, soft, tint, type } from './gameStyle';
import Wants, { Says } from './draft/Wants';
import { Button } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { Figure, YouMark } from './parts/Figure';
import { Likes, LikesHead, PlanEnds } from './parts/ListParts';
import Over from './parts/Over';
import PickClock from './parts/PickClock';
import { useLowScreen } from './parts/useMedia';
import { draftModel } from './model/draftModel';

function Head({ head, seconds, mine }) {
  return (
    <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, height: 64, padding: '6px 16px 0 18px' }}>
      <div style={{ minWidth: 0 }}><h1 style={{ margin: 0, ...type(26, 30, 800, -0.03), color: inkOf(head.ink), whiteSpace: 'nowrap' }}>{head.title}</h1><div style={{ ...type(13.5, 18), color: C.ink2 }}>{head.line}</div></div>
      {mine && <PickClock seconds={seconds} />}
    </div>
  );
}

/** The player's seven places: who fills each one, and with what. */
function Slots({ slots }) {
  return (
    <ol aria-label="Your seven" style={{ flex: 'none', display: 'grid', gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))`, gap: 5, margin: 0, padding: '12px 16px 0', listStyle: 'none' }}>
      {slots.map(({ round, symbol, now, ink, who }) => {
        const color = inkOf(ink);
        return (
          <li key={round} style={{ minWidth: 0, textAlign: 'center' }}>
            <div style={{ height: 46, borderRadius: 13, border: `1.5px solid ${now ? color : symbol ? soft(color, 55) : tint('white', 12)}`, background: symbol ? soft(color, 15) : tint('white', 3), boxShadow: now ? `0 0 18px ${soft(color, 45)}` : 'none', color: symbol ? C.ink : now ? color : C.ink3, ...digits(symbol ? 12.5 : 12, 43), transition: glide('background, border-color', 0.3) }}>{symbol || round}</div>
            <div style={{ marginTop: 4, ...type(11.5, 14, 600), color }}>{who}</div>
          </li>
        );
      })}
    </ol>
  );
}

/** The four picks of this round. */
const Round = ({ round }) => (
  <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: `repeat(${round.length}, minmax(0, 1fr))`, gap: 5, padding: '12px 16px 0' }}>
    {round.map(({ pick, who, ink, symbol, now }) => (
      <div key={pick} style={{ minWidth: 0, height: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 12, border: `1.5px solid ${now ? inkOf(ink) : tint('white', 9)}`, background: now ? tint('white', 7) : 'transparent', transition: glide('border-color', 0.25) }}>
        <div style={{ maxWidth: '100%', ...type(11.5, 14, 600), color: inkOf(ink), ...ONE_LINE }}>{who}</div><div style={{ height: 14, ...digits(11.5, 14) }}>{symbol}</div>
      </div>
    ))}
  </div>
);

/** One stock of the board. A tap opens what both say about it, its plan, and what the team would want after it. */
function Row({ row, direction, mine, calm, on }) {
  const { symbol, name, label, inDirection, plan, likes, open, shadow, coach, draft, after } = row, words = plan ? 'See the plan' : 'Make a plan', box = useRef(null);
  // a row near the foot opens out of sight: bring all of it up
  useEffect(() => { if (open) box.current?.scrollIntoView?.({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }, [open, calm]);
  return (
    <li ref={box} style={{ borderBottom: `1px solid ${tint('white', 7)}` }}>
      <button type="button" onClick={() => on.open(symbol)} aria-expanded={open} aria-label={label}
        style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 46, padding: '0 4px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
        <span style={{ flex: 'none', width: 58, ...type(16, 21, 700) }}>{symbol}</span><span style={{ flex: 1, minWidth: 0, ...type(13, 17), color: C.ink2, ...ONE_LINE }}>{name}</span>
        {inDirection && <DirectionMark id={direction} size={16} />}<PlanEnds plan={plan} /><Likes {...likes} />
      </button>
      {open && (
        <div style={{ padding: '6px 4px 14px', animation: 'fg-fade .2s ease-out both' }}>
          <Says shadow={shadow} coach={coach} size={[13.5, 18]} />
          <div style={{ display: 'grid', gridTemplateColumns: '124px minmax(0, 1fr)', gap: 8, marginTop: 12 }}>
            <Button kind="see" onPress={() => (plan ? on.see(symbol) : on.write(symbol))} label={`${words} for ${symbol}`} arrow={!!plan} style={{ height: 44, borderRadius: 13 }}>{words}</Button>
            <Button onPress={() => on.draft(symbol)} disabled={!mine} style={{ height: 44, borderRadius: 13, ...(mine ? { background: C.you, color: C.onYou } : { background: tint('white', 7), color: C.ink2 }) }} text={type(14.5, 20, 700)}>{draft}</Button>
          </div>
          {after && <div style={{ marginTop: 9, ...type(13, 17), color: C.ink2, textAlign: 'center' }}>{after}</div>}
        </div>
      )}
    </li>
  );
}

const FOOT = { flex: 'none', padding: '8px 16px calc(12px + env(safe-area-inset-bottom, 0px))', background: C.panel, borderTop: `1px solid ${tint('white', 9)}` };

/** The draft is done: the team, and who picked each one. */
function Team({ team, coach, calm, onDone }) {
  const low = useLowScreen(), size = low ? 168 : 210;
  return (
    <>
      <div data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 16px 10px' }}>
        <div aria-hidden="true" style={{ position: 'relative', height: low ? 156 : 196, borderRadius: 24, overflow: 'hidden', background: BOTH }}>
          <Figure coach={coach} size={size} alive calm={calm} mood="celebrating" style={{ position: 'absolute', right: -6, top: -14 }} /><Figure size={size} alive calm={calm} mood="celebrating" style={{ position: 'absolute', left: -22, top: -6 }} />
          <YouMark size={44} style={{ position: 'absolute', left: '50%', bottom: 14, marginLeft: -22 }} />
        </div>
        <ol style={{ margin: '10px 0 0', padding: 0, listStyle: 'none' }}>
          {team.map(({ symbol, name, who, byYou }) => (
            <li key={symbol} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 52, padding: '0 4px', borderBottom: `1px solid ${tint('white', 7)}` }}>
              <span style={{ flex: 'none', width: 62, ...type(17, 22, 700) }}>{symbol}</span><span style={{ flex: 1, minWidth: 0, ...type(13.5, 18), color: C.ink2, ...ONE_LINE }}>{name}</span>
              <span style={{ flex: 'none', height: 24, padding: '0 9px', borderRadius: 12, background: soft(byYou ? C.you : C.teal, 15), color: byYou ? C.you : C.teal, ...type(12, 24, 700) }}>{who}</span>
            </li>
          ))}
        </ol>
      </div>
      <div style={{ flex: 'none', padding: '12px 16px calc(18px + env(safe-area-inset-bottom, 0px))' }}><Button onPress={onDone}>Go to your match</Button></div>
    </>
  );
}

/** @param {Object} on what the player can do here: draft, open, see, write, finish, done */
export default function DraftPage({ facts, ui, calm = false, on }) {
  const model = draftModel(facts, ui), { full, mine, seconds, head, slots, round, wants, rows, team, finish } = model, coach = facts.coach.id, scroller = useRef(null), turn = mine && facts.state.picks.length, seen = useRef(turn);
  // when the turn changes, back to the top: that is where the next thing happens
  useEffect(() => { if (seen.current !== turn) { seen.current = turn; scroller.current?.scrollTo?.({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }, [turn, calm]);
  return (
    <Over label="The draft" calm={calm} background={C.ground}>
      <span role="status" style={HIDDEN}>{mine || full ? `${head.title}. ${head.line}` : ''}</span>
      <Head head={head} seconds={seconds} mine={mine} />
      <Slots slots={slots} />
      {full ? <Team team={team} coach={coach} calm={calm} onDone={on.done} /> : (
        <>
          <Round round={round} />
          <div ref={scroller} data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
            <div aria-hidden="true" style={{ position: 'sticky', zIndex: 1, top: 0, height: 12, marginBottom: -12, background: `linear-gradient(180deg, ${C.ground}, transparent)`, pointerEvents: 'none' }} />
            <Wants wants={wants} coach={coach} calm={calm} on={on} style={{ padding: '12px 16px 0' }} />
            <div style={{ display: 'flex', alignItems: 'center', height: 40, marginTop: 6, padding: '0 20px' }}><h2 style={{ margin: 0, ...type(16.5, 21, 700, -0.01) }}>The board</h2><span style={{ margin: '0 10px 0 auto', ...type(12.5, 16), color: C.ink3 }}>as your Star</span><LikesHead coach={coach} /></div>
            <ul style={{ margin: 0, padding: '0 16px 10px', listStyle: 'none' }}>{rows.map((row) => <Row key={row.symbol} row={row} direction={facts.loadout.direction} mine={mine} calm={calm} on={on} />)}</ul>
          </div>
          <div style={FOOT}><Button kind="plain" onPress={on.finish} disabled={finish.off}>{finish.text}</Button></div>
        </>
      )}
    </Over>
  );
}
