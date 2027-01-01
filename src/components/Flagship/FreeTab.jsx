// src/components/Flagship/FreeTab.jsx
//
// FREE AGENTS. It starts with a question, the one the score asks for first.
// Each agent brings back one stock, its plan stands open on the card with who
// makes room for it, and the rest of the market follows as a list.

import React, { useRef } from 'react';
import { Shield, TrendingUp } from 'lucide-react';
import { C, ONE_LINE, digits, glide, inkOf, soft, tint, type, wash } from './gameStyle';
import { Button } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { BothSay, Figure } from './parts/Figure';
import OurPlay from './parts/OurPlay';
import { Boldness, EmptyPlan, PlanCard } from './parts/PlanParts';
import { freeModel } from './model/freeModel';

const ICONS = { up: TrendingUp, safe: Shield };
const asked = (on) => ({ border: `1.5px solid ${on ? C.you : tint('white', 14)}`, background: on ? soft(C.you, 17) : 'transparent', color: on ? C.ink : C.ink2, transition: glide('border-color, background', 0.2), cursor: 'pointer' });
const H2 = { margin: 0, ...type(16.5, 21, 700, -0.01) };

function Questions({ big, small, onAsk }) {
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
        {big.map(({ id, lead, text, on }) => {
          const Icon = ICONS[id];
          return (
            <button key={id} type="button" onClick={() => onAsk(id)} aria-pressed={on} aria-label={`${lead} ${text}`} style={{ minWidth: 0, height: 68, padding: '0 12px', borderRadius: 18, textAlign: 'left', ...asked(on) }}>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 20 }}><span style={type(13.5, 18)}>{lead}</span><Icon aria-hidden="true" size={22} strokeWidth={2.4} color="currentColor" style={{ flex: 'none', color: on ? C.you : C.ink3 }} /></span>
              <span style={{ display: 'block', marginTop: 1, ...type(17, 20, 800, -0.03), whiteSpace: 'nowrap' }}>{text}</span>
            </button>
          );
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, marginTop: 8 }}>
        {small.map(({ id, text, on }) => (
          <button key={id} type="button" onClick={() => onAsk(id)} aria-pressed={on} style={{ minWidth: 0, height: 38, padding: '0 2px', borderRadius: 19, ...asked(on) }}><span style={{ ...type(12.5, 16, 600, -0.01), whiteSpace: 'nowrap' }}>{text}</span></button>
        ))}
      </div>
    </div>
  );
}

/** Both agents, looking through every free agent. */
function Looking({ title, line, coach, calm }) {
  return (
    <div role="status" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: 330, marginTop: 10, padding: '26px 26px 0', borderRadius: 22, background: `linear-gradient(112deg, ${wash('teal', 16)} 0%, ${wash('white', 3)} 48%, ${wash('gold', 17)} 100%)`, textAlign: 'center', animation: 'fg-fade .2s ease-out both' }}>
      <div style={{ display: 'flex', alignItems: 'center' }}><Figure size={136} alive calm={calm} mood="researching" style={{ marginRight: -6 }} /><Figure coach={coach} size={136} alive calm={calm} mood="researching" /></div>
      <div style={{ width: '100%', marginTop: 18 }}><EmptyPlan height={10} working /></div>
      <div style={{ marginTop: 16, ...type(18, 23, 700, -0.02) }}>{title}</div>
      <div style={{ marginTop: 2, ...type(14, 19), color: C.ink2 }}>{line}</div>
    </div>
  );
}

/** What each agent brought back: two halves to switch between, or one when they agree. */
function Picks({ picks, coach, onPick }) {
  if (picks.both) {
    const { symbol, on } = picks.both;
    return (
      <button type="button" onClick={() => onPick(symbol)} aria-pressed={on} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: 'calc(100% + 8px)', height: 44, margin: '-2px -4px 12px', borderRadius: 15, border: `1.5px solid ${on ? C.ink : tint('white', 20)}`, background: `linear-gradient(100deg, ${tint('teal', 20)} 0%, ${tint('bg-card', 60)} 50%, ${tint('gold', 20)} 100%)`, cursor: 'pointer' }}>
        <Figure size={40} style={{ margin: '-4px 0' }} /><span style={type(14.5, 20, 700)}>Both say {symbol}</span><Figure coach={coach} size={35} style={{ margin: '-2px 0' }} />
      </button>
    );
  }
  const half = (who, name, figure) => {
    const { symbol, on } = picks[who], ink = inkOf(who);
    return (
      <button type="button" onClick={() => onPick(symbol)} aria-pressed={on} aria-label={`${name} says ${symbol}`} style={{ minWidth: 0, height: 44, padding: '0 10px 0 4px', borderRadius: 15, border: `1.5px solid ${on ? ink : tint('white', 13)}`, background: on ? soft(ink, 15) : 'transparent', color: on ? C.ink : C.ink2, display: 'flex', alignItems: 'center', gap: 5, textAlign: 'left', cursor: 'pointer' }}>
        {figure}<span style={{ ...type(13, 17, 600), color: ink }}>{name}</span><span style={{ marginLeft: 'auto', ...type(16.5, 20, 800, -0.02) }}>{symbol}</span>
      </button>
    );
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, margin: '-2px -4px 12px' }}>
      {half('shadow', 'Shadow', <Figure size={40} style={{ margin: '-4px 0 -4px -2px' }} />)}{half('coach', 'Coach', <Figure coach={coach} size={35} style={{ margin: '-2px 1px -2px 0' }} />)}
    </div>
  );
}

const WAY = { 1: C.up, 0: C.ink2, [-1]: C.down };

/** Who leaves for the new one: three of ours, each with whose idea it is. */
function Room({ room, left, onDrop }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, ...type(12.5, 16, 600), color: C.ink3 }}><span id="fg-room">Who makes room?</span><span>{left}</span></div>
      <div role="group" aria-labelledby="fg-room" style={{ display: 'grid', gridTemplateColumns: `repeat(${room.choices.length}, minmax(0, 1fr))`, gap: 6, marginTop: 5 }}>
        {room.choices.map(({ symbol, on, by }) => (
          <button key={symbol} type="button" onClick={() => onDrop(symbol)} aria-pressed={on} style={{ minWidth: 0, height: 46, padding: '0 4px', borderRadius: 14, border: `1.5px solid ${on ? C.you : tint('white', 14)}`, background: on ? soft(C.you, 16) : 'transparent', cursor: 'pointer' }}>
            <span style={{ display: 'block', ...type(15, 18, 700) }}>{symbol}</span><span style={{ display: 'block', ...type(11.5, 14), color: by.who ? inkOf(by.who) : C.ink3, whiteSpace: 'nowrap' }}>{by.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** What the player can do with the stock on the card. */
function CardActions({ card, room, left, on }) {
  const { symbol, can, sign, watching, joined } = card, see = (style) => <Button kind="see" onPress={() => on.see(symbol)} label={`See the plan for ${symbol}`} style={style}>See the plan</Button>;
  const two = (button) => <div style={{ display: 'grid', gridTemplateColumns: '124px minmax(0, 1fr)', gap: 8 }}>{see({ height: 48 })}{button}</div>, words = type(15, 20, 700);
  if (can === 'write') return <Button onPress={() => on.write(symbol)} style={{ height: 48, marginTop: 13, background: C.you, color: C.onYou }} text={words}>Make a plan</Button>;
  if (can === 'see') return see({ marginTop: 12 });
  if (can === 'sign') return <><Room room={room} left={left} onDrop={on.drop} /><div style={{ marginTop: 9 }}>{two(<Button onPress={() => on.sign(symbol, room.drop)} style={{ height: 48 }} text={words}>{sign}</Button>)}</div></>;
  if (can === 'watch') {
    return <div style={{ marginTop: 14 }}>{two(<Button onPress={() => on.watch(symbol)} pressed={watching} text={words} style={{ height: 48, border: `1.5px solid ${watching ? tint('teal', 50) : 'transparent'}`, ...(watching ? { background: tint('teal', 14), color: C.teal } : null) }}>{watching ? 'Watching it' : 'Tell me when it starts'}</Button>)}</div>;
  }
  if (can !== 'signed') return null;
  return (
    <div style={{ marginTop: 12 }}>
      <div style={type(14, 19, 600)}>{joined.line}</div>
      <div style={{ ...type(13, 18), color: C.ink2 }}>{left}.</div>
      {joined.study && <Button onPress={() => on.study(symbol)} style={{ height: 48, marginTop: 10 }} text={words}>Dig deeper on {symbol}</Button>}
      {joined.studied && <div style={{ ...type(13, 18), color: C.ink2 }}>{joined.studied}</div>}
      {see({ marginTop: 10 })}
    </div>
  );
}

function AnswerCard({ model, coach, direction, on, boxRef }) {
  const { card, picks, room, left } = model, { symbol, name, inDirection, head, lately, tint: side, plan, planTitle, planLine, waits, making, shadow, coach: gold } = card, ink = side === 'coach' ? 'gold' : 'teal';
  return (
    <section ref={boxRef} tabIndex={-1} aria-label={`${symbol}${name ? `, ${name}` : ''}`} style={{ position: 'relative', marginTop: 10, padding: '12px 14px 14px', borderRadius: 22, border: `1.5px solid ${tint(ink, 42)}`, background: `linear-gradient(150deg, ${wash(ink, 17)} 0%, ${wash('white', 3)} 58%)`, overflow: 'hidden', outline: 'none' }}>
      {picks && <Picks picks={picks} coach={coach} onPick={on.look} />}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          {head && <div style={{ ...type(12.5, 16, 700), color: head.who ? inkOf(head.who) : C.ink2 }}>{head.text}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 7px', height: 34, overflow: 'hidden' }}>
            <h2 style={{ flex: 'none', margin: 0, ...type(31, 34, 800, -0.03) }}>{symbol}</h2>
            {inDirection && <DirectionMark id={direction} size={19} label="Fits your direction" />}
            <span style={{ flex: 'none', marginTop: 7, ...type(13, 17), color: C.ink2, whiteSpace: 'nowrap' }}>{name}</span>
          </div>
          <div style={{ ...type(13, 17), color: C.ink2, whiteSpace: 'nowrap' }}><span style={{ fontWeight: 700, color: WAY[lately.way] }}>{lately.text}</span> {lately.span}</div>
        </div>
        {plan && (
          <div style={{ flex: 'none', textAlign: 'right' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 7, ...type(15, 20, 700) }}><Boldness level={plan.bold} height={13} />{planTitle}</div>
            <div style={{ ...type(13, 17), color: waits ? C.gold : C.ink2 }}>{planLine}</div>
          </div>
        )}
      </div>
      <div style={{ marginTop: 13 }}>
        {plan ? <PlanCard plan={plan} /> : <div role={making ? 'status' : undefined}><EmptyPlan working={!!making} /><div style={{ marginTop: 10, ...type(14, 19, 600) }}>{making || `Nobody has written a plan for ${symbol} yet.`}</div></div>}
      </div>
      <BothSay coach={coach} shadow={shadow} coachSays={gold} size={13} line={17} style={{ marginTop: 13 }} />
      <CardActions card={card} room={room} left={left} on={on} />
    </section>
  );
}

const READ = { up: C.up, down: C.down, wait: C.gold };
const Dot = ({ lit, color }) => <span style={{ flex: 'none', width: 28, display: 'flex', justifyContent: 'center' }}><span style={{ width: 11, height: 11, borderRadius: '50%', background: lit ? color : tint('white', 13), boxShadow: lit ? `0 0 8px ${soft(color, 70)}` : 'none' }} /></span>;

/** One stock of the list. The one of ours that would go is dashed, so what stands above it beats ours. */
function Row({ row, onPress }) {
  const { symbol, ours, read, ink, has, win, lose, likes } = row, both = likes && likes.shadow && likes.coach;
  const liked = !likes ? '' : both ? ', both like it' : likes.shadow ? ', Shadow likes it' : likes.coach ? ', Coach likes it' : '';
  return (
    <button type="button" onClick={onPress} aria-label={`${symbol}, ${read}${has ? `, ${win} if it works, ${lose} if it fails` : ', no plan yet'}${liked}`}
      style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 46, textAlign: 'left', cursor: 'pointer', background: 'transparent', ...(ours
        ? { width: 'calc(100% + 16px)', margin: '-1px -8px 0', padding: '0 12px', border: `1.5px dashed ${soft(C.you, 75)}`, borderWidth: '1.5px 0', background: soft(C.you, 9) }
        : { width: '100%', padding: '0 4px', border: 0, borderBottom: `1px solid ${tint('white', 7)}` }) }}>
      <span style={{ flex: 'none', width: 54, ...type(16, 21, 700) }}>{symbol}</span>
      <span style={{ flex: 1, minWidth: 0, ...type(13, 17, ours ? 600 : 500), color: ours ? C.ink : READ[ink] || C.ink2, ...ONE_LINE }}>{read}</span>
      {has ? <span style={{ flex: 'none', ...digits(12.5, 17, 700, -0.04), whiteSpace: 'nowrap', color: C.out }}>{lose}<span style={{ marginLeft: 7, color: C.bank }}>{win}</span></span> : <span style={{ flex: 'none', ...type(13, 17, 700), color: C.you, whiteSpace: 'nowrap' }}>+ Plan</span>}
      {ours ? <span style={{ flex: 'none', width: 64 }} /> : <><Dot lit={likes.shadow} color={C.shadow} /><Dot lit={likes.coach} color={C.coach} /></>}
    </button>
  );
}

/** @param {Object} on what the player can do here: ask, look, drop, see, write, sign, watch, study, play */
export default function FreeTab({ facts, ui, calm = false, on }) {
  const model = freeModel(facts, ui), { open, big, small, looking, say, ours, oursTitle, title, rows } = model, coach = facts.coach.id, card = useRef(null);
  /** A stock from the list goes up to the card, and so does the player. */
  const lookUp = (symbol) => {
    on.look(symbol);
    const box = card.current?.closest('[data-scroll]');
    box?.scrollTo?.({ top: Math.max(0, card.current.offsetTop - 10), behavior: calm ? 'auto' : 'smooth' });
    card.current?.focus({ preventScroll: true });
  };
  return (
    <div style={{ position: 'relative', padding: '12px 16px 0' }}>
      {open && <Questions big={big} small={small} onAsk={on.ask} />}
      {looking ? <Looking {...looking} coach={coach} calm={calm} /> : (
        <>
          {say && <div style={{ margin: '12px 4px 0', ...type(14.5, 19, 600) }}>{say}</div>}
          <AnswerCard boxRef={card} model={model} coach={coach} direction={facts.loadout.direction} on={on} />
          {ours.length > 0 && <div style={{ marginTop: 18 }}><h2 style={{ ...H2, margin: '0 4px' }}>{oursTitle}</h2>{ours.map((play) => <OurPlay key={play.symbol} play={play} coach={coach} onSee={() => on.see(play.symbol)} onPlay={() => on.play(play.symbol, play.to)} />)}</div>}
          <div style={{ display: 'flex', alignItems: 'center', height: 40, marginTop: 10, padding: '0 4px' }}>
            <h2 style={H2}>{title}</h2>
            <span style={{ marginLeft: 'auto', width: 28, display: 'flex', justifyContent: 'center' }}><Figure size={34} label="Shadow" /></span><span style={{ width: 28, display: 'flex', justifyContent: 'center' }}><Figure coach={coach} size={30} label="Your coach" /></span>
          </div>
          {rows.map((row) => (
            <React.Fragment key={row.symbol}>
              {row.first && <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '20px 4px 4px' }}><h2 style={H2}>No plan yet</h2><span style={{ ...type(13, 17), color: C.ink2 }}>Tap one to ask for it</span></div>}
              <Row row={row} onPress={() => (row.ours ? on.see(row.symbol) : lookUp(row.symbol))} />
            </React.Fragment>
          ))}
        </>
      )}
    </div>
  );
}
