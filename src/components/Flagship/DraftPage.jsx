// src/components/Flagship/DraftPage.jsx
//
// THE DRAFT: one pick is the player's, the next one the team's. On top whose
// turn it is and the seven places filling up; under it what each agent wants,
// with its plan; then the board. The team says what each of the two wants
// before it takes a stock, so the player sees why.

import React, { useEffect, useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { BOTH, C, HIDDEN, ONE_LINE, digits, glide, inkOf, soft, tint, type, wash } from './gameStyle';
import { Button } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { Figure, YouMark } from './parts/Figure';
import { Likes, LikesHead, PlanEnds } from './parts/ListParts';
import Over from './parts/Over';
import PickClock from './parts/PickClock';
import { PlanLine } from './parts/PlanParts';
import { useLowScreen } from './parts/useMedia';
import { draftModel } from './model/draftModel';
import { likedText } from './words';

const TONES = { shadow: { name: 'teal', ink: C.shadow, on: C.onTeal, title: 'Shadow' }, coach: { name: 'gold', ink: C.coach, on: C.onGold, title: 'Coach' } };
/** How an agent stands while it takes a stock, waits for its turn, or looks. */
const MOODS = { takes: 'confident', waits: 'waiting', wants: 'researching', yours: 'idle', quiet: 'idle' };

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
        <div style={{ ...type(11.5, 14, 600), color: inkOf(ink), whiteSpace: 'nowrap' }}>{who}</div><div style={{ height: 14, ...digits(11.5, 14) }}>{symbol}</div>
      </div>
    ))}
  </div>
);

/** A stock's name on a card, and the way to its own page. */
const Name = ({ symbol, name, size, ink, onSee, style }) => (
  <button type="button" onClick={onSee} aria-label={`See the plan for ${symbol}`} style={{ position: 'relative', display: 'block', maxWidth: 'calc(100% + 24px)', padding: '8px 12px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', ...style }}>
    <span style={{ display: 'flex', alignItems: 'center', gap: 3, ...type(size, size + 2, 800, -0.03) }}>{symbol}<ChevronRight aria-hidden="true" size={18} strokeWidth={2.6} style={{ flex: 'none', color: ink }} /></span>
    <span style={{ display: 'block', ...type(12.5, 16), color: C.ink3, ...ONE_LINE }}>{name}</span>
  </button>
);

/** The button under what an agent wants: the player drafts it, or it says what the agent does about it. */
function Take({ want, onDraft, style }) {
  const { who, symbol, state, text } = want, tone = TONES[who], lit = state === 'yours' || state === 'takes';
  return <Button onPress={() => onDraft(symbol)} disabled={state !== 'yours'} style={{ flex: 'none', height: 44, borderRadius: 13, background: lit ? tone.ink : tint('white', 7), color: lit ? tone.on : C.ink2, transition: glide('background', 0.3), ...style }} text={type(14.5, 20, 700)}>{text}</Button>;
}

const CARD = { position: 'relative', minWidth: 0, minHeight: 246, padding: 12, borderRadius: 22, overflow: 'hidden', display: 'flex', flexDirection: 'column', transition: glide('opacity, border-color, box-shadow', 0.35) };
const edgeOf = ({ who, state }) => (state === 'takes' ? TONES[who].ink : state === 'yours' ? soft(TONES[who].ink, 42) : tint('white', 12));
const glowOf = ({ who, state }) => (state === 'takes' ? `0 0 34px ${soft(TONES[who].ink, 35)}` : 'none');

/** One agent and the stock it wants. */
function Want({ want, coach, calm, on }) {
  const { who, symbol, name, plan, line, more, state } = want, { name: tone, ink, title } = TONES[who];
  return (
    <section aria-label={`${title} wants ${symbol}`} style={{ ...CARD, border: `1.5px solid ${edgeOf(want)}`, background: `linear-gradient(170deg, ${wash(tone, 16)} 0%, ${C.panel} 58%)`, boxShadow: glowOf(want), opacity: state === 'waits' ? 0.42 : state === 'quiet' ? 0.62 : 1 }}>
      {who === 'shadow' ? <Figure size={96} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: -14, top: -14 }} /> : <Figure coach={coach} size={92} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: 0, top: -8 }} />}
      <div style={{ ...type(13, 16, 700), color: ink }}>{title}</div>
      <Name symbol={symbol} name={name} size={30} ink={ink} onSee={() => on.see(symbol)} style={{ margin: '-2px -12px 0' }} />
      <div style={type(13, 17)}>{line}</div><div style={{ ...type(12.5, 17), color: C.ink2 }}>{more}</div>
      <div style={{ marginTop: 'auto', paddingTop: 6 }}><PlanLine plan={plan} size={13} /></div>
      <Take want={want} onDraft={on.draft} style={{ marginTop: 9 }} />
    </section>
  );
}

const Says = ({ shadow, coach, size = 13, line = 17 }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr)', gap: '5px 8px', ...type(size, line) }}>
    <span style={{ fontWeight: 700, color: C.shadow }}>Shadow</span><span>{shadow}</span><span style={{ fontWeight: 700, color: C.coach }}>Coach</span><span>{coach}</span>
  </div>
);

/** What both want: two cards, or one when it is the same stock. */
function Wants({ wants, coach, calm, on }) {
  const { shadow, coach: gold, agree } = wants;
  if (!agree) return <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, padding: '12px 16px 0' }}><Want want={shadow} calm={calm} on={on} /><Want want={gold} coach={coach} calm={calm} on={on} /></div>;
  const { symbol, name, plan, state } = shadow, quiet = state === 'quiet';
  return (
    <div style={{ padding: '12px 16px 0' }}>
      <section aria-label={`Both want ${symbol}`} style={{ ...CARD, border: `1.5px solid ${edgeOf(shadow)}`, background: BOTH, boxShadow: glowOf(shadow), opacity: quiet ? 0.62 : 1 }}>
        <Figure coach={coach} size={112} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: 2, top: -12 }} /><Figure size={112} alive calm={calm} mood={MOODS[state]} style={{ position: 'absolute', right: 88, top: -12 }} />
        <div style={type(13, 16, 700)}>They agree</div>
        <Name symbol={symbol} name={name} size={32} ink={C.ink} onSee={() => on.see(symbol)} style={{ alignSelf: 'flex-start', margin: '-2px -12px 4px' }} />
        <Says shadow={shadow.line} coach={gold.line} />
        <div style={{ marginTop: 'auto', paddingTop: 8 }}><PlanLine plan={plan} size={15} height={7} gap={12} /></div>
        <Take want={shadow} onDraft={on.draft} style={{ marginTop: 10 }} />
      </section>
    </div>
  );
}

/** One stock of the board. A tap opens what both say about it, its plan, and what the team would want after it. */
function Row({ row, direction, mine, calm, on }) {
  const { symbol, name, inDirection, plan, likes, open, shadow, coach, draft, after } = row, words = plan ? 'See the plan' : 'Make a plan', box = useRef(null);
  // a row near the foot opens out of sight: bring all of it up
  useEffect(() => { if (open) box.current?.scrollIntoView?.({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); }, [open, calm]);
  return (
    <li ref={box} style={{ borderBottom: `1px solid ${tint('white', 7)}` }}>
      <button type="button" onClick={() => on.open(symbol)} aria-expanded={open} aria-label={`${symbol}, ${name}${plan ? `, ${plan.win} if it works, ${plan.lose} if it fails` : ', no plan yet'}${inDirection ? ', fits your direction' : ''}${likedText(likes)}`}
        style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 46, padding: '0 4px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer' }}>
        <span style={{ flex: 'none', width: 58, ...type(16, 21, 700) }}>{symbol}</span><span style={{ flex: 1, minWidth: 0, ...type(13, 17), color: C.ink2, ...ONE_LINE }}>{name}</span>
        {inDirection && <DirectionMark id={direction} size={16} />}<PlanEnds plan={plan} /><Likes {...likes} />
      </button>
      {open && (
        <div style={{ padding: '6px 4px 14px', animation: 'fg-fade .2s ease-out both' }}>
          <Says shadow={shadow} coach={coach} size={13.5} line={18} />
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
  const model = draftModel(facts, ui), { full, mine, seconds, head, slots, round, wants, rows, team, finish } = model, coach = facts.coach.id, scroller = useRef(null), turn = useRef(mine);
  // when the turn changes, back to the top: that is where the next thing happens
  useEffect(() => { if (turn.current !== mine) { turn.current = mine; scroller.current?.scrollTo?.({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }, [mine, calm]);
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
            <Wants wants={wants} coach={coach} calm={calm} on={on} />
            <div style={{ display: 'flex', alignItems: 'center', height: 40, marginTop: 6, padding: '0 20px' }}><h2 style={{ margin: 0, ...type(16.5, 21, 700, -0.01) }}>The board</h2><span style={{ margin: '0 10px 0 auto', ...type(12.5, 16), color: C.ink3 }}>as your Star</span><LikesHead coach={coach} /></div>
            <ul style={{ margin: 0, padding: '0 16px 10px', listStyle: 'none' }}>{rows.map((row) => <Row key={row.symbol} row={row} direction={facts.loadout.direction} mine={mine} calm={calm} on={on} />)}</ul>
          </div>
          <div style={FOOT}><Button kind="plain" onPress={on.finish} disabled={finish.off}>{finish.text}</Button></div>
        </>
      )}
    </Over>
  );
}
