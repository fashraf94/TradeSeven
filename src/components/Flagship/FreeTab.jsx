// src/components/Flagship/FreeTab.jsx
//
// FREE AGENTS. It starts with a question, the one the score asks for first.
// Each agent brings back one stock, its plan stands open on the card with who
// makes room for it, and the rest of the market follows as a list. On a wide
// screen the list stands beside the card, and what both agents say about the
// stock on it stands in the Huddle.

import React, { useRef } from 'react';
import { Shield, TrendingUp } from 'lucide-react';
import { BOTH, C, HIDDEN, ONE_LINE, WAY, fits, glide, inkOf, soft, tint, type, wash } from './gameStyle';
import { AtComma, Button } from './parts/Buttons';
import { DirectionMark } from './parts/Direction';
import { BothSay, Figure } from './parts/Figure';
import { Likes, LikesHead, PlanEnds } from './parts/ListParts';
import OurPlay from './parts/OurPlay';
import { Boldness, EmptyPlan, PlanCard } from './parts/PlanParts';
import { useLowWindow, useNarrowScreen } from './parts/useMedia';
import { freeModel } from './model/freeModel';
import { likedText } from './words';

/** How everything is set on a phone, and where there is more room. Text is size and line; the rest is px. */
const SIZE = {
  phone: {
    ask: { height: 68, gap: 8, text: [fits(17, 360), 20], small: { height: 38, text: [fits(12.5, 360), 16] } }, say: [14.5, 19], h2: [16.5, 21],
    card: { radius: 22, pad: '12px 14px 14px', head: [12.5, 16], symbol: [31, 34], mark: 19, name: [13, 17], plan: [15, 20], bars: 13, ends: { size: 23, height: 10, bomb: 15 }, none: [14, 19], under: 13 },
    picks: { height: 44, radius: 15, out: 4, name: [13, 17], symbol: [16.5, 20], both: [14.5, 20], shadow: 40, coach: 35, below: 12, tight: { name: [12, 16], symbol: [15, 19], shadow: 27, coach: 24 } },
    room: { label: [12.5, 16], height: 46, radius: 14, gap: 6, symbol: [15, 18], by: [fits(11.5), 14] },
    act: { height: 48, see: 'clamp(112px, 31vw, 124px)', text: fits(15), line: [14, 19], small: [13, 18] },
    row: { height: 46, name: 54, symbol: [16, 21], read: [13, 16] },
    looking: { height: 330, figure: 136, line: 10, title: [18, 23], text: [14, 19] },
  },
  wide: {
    ask: { height: 82, gap: 12, text: [28, 33], small: { height: 42, text: [14, 18] } }, say: [16, 21], h2: [18, 23],
    card: { radius: 26, pad: '13px 20px 18px', head: [14.5, 19], symbol: [44, 47], mark: 25, name: [14.5, 19], plan: [19, 25], bars: 16, ends: { size: 30, height: 13, bomb: 19 }, none: [16, 21], under: 14 },
    picks: { height: 50, radius: 17, out: 7, name: [14.5, 19], symbol: [19, 23], both: [16, 20], shadow: 48, coach: 43, below: 13 },
    room: { label: [14, 18], height: 54, radius: 16, gap: 8, symbol: [17, 21], by: [12, 16] },
    act: { height: 52, see: '140px', text: 16, line: [16, 21], small: [14.5, 20] },
    row: { height: 50, name: 74, symbol: [18, 23], read: [14.5, 19] },
    looking: { height: 420, figure: 190, line: 12, title: [26, 32], text: [16, 22] },
  },
};
/** In a low window the two big questions give their room to the card. */
const LOW_ASK = { height: 66, text: [22, 26] };

const ICONS = { up: TrendingUp, safe: Shield };
const asked = (on) => ({ border: `1.5px solid ${on ? C.you : tint('white', 14)}`, background: on ? soft(C.you, 17) : 'transparent', color: on ? C.ink : C.ink2, transition: glide('border-color, background', 0.2), cursor: 'pointer' });
const H2 = ({ size, children, style }) => <h2 style={{ margin: 0, ...type(...size, 700, -0.01), ...style }}>{children}</h2>;

/** The two questions the score asks. */
const Big = ({ big, size: { gap, height, text: words }, onAsk }) => (
  <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap }}>
    {big.map(({ id, lead, text, on }) => {
      const Icon = ICONS[id];
      return (
        <button key={id} type="button" onClick={() => onAsk(id)} aria-pressed={on} aria-label={`${lead} ${text}`} style={{ minWidth: 0, height, padding: '0 12px', borderRadius: 18, textAlign: 'left', ...asked(on) }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 20 }}><span style={type(13.5, 18)}>{lead}</span><Icon aria-hidden="true" size={22} strokeWidth={2.4} color="currentColor" style={{ flex: 'none', color: on ? C.you : C.ink3 }} /></span>
          <span style={{ display: 'block', marginTop: 1, ...type(...words, 800, -0.03), whiteSpace: 'nowrap' }}>{text}</span>
        </button>
      );
    })}
  </div>
);
/** The three that are always there. */
const Small = ({ small, size: { height, text: words }, wide, onAsk }) => (
  <div style={wide ? { flex: 'none', display: 'flex', gap: 8 } : { display: 'grid', gridTemplateColumns: `repeat(${small.length}, minmax(max-content, 1fr))`, gap: 6, marginTop: 8 }}>
    {small.map(({ id, text, on }) => (
      <button key={id} type="button" onClick={() => onAsk(id)} aria-pressed={on} style={{ minWidth: 0, height, padding: wide ? '0 16px' : '0 2px', borderRadius: height / 2, ...asked(on) }}><span style={{ ...type(...words, 600, -0.01), whiteSpace: 'nowrap' }}>{text}</span></button>
    ))}
  </div>
);

/** Both agents, looking through every free agent. */
function Looking({ title, line, coach, calm, size, style }) {
  const { height, figure, line: bar, title: big, text } = size;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height, padding: '0 26px 8px', borderRadius: 22, background: BOTH, textAlign: 'center', animation: 'fg-fade .2s ease-out both', ...style }}>
      <div style={{ display: 'flex', alignItems: 'center' }}><Figure size={figure} alive calm={calm} mood="researching" style={{ marginRight: -6 }} /><Figure coach={coach} size={figure} alive calm={calm} mood="researching" /></div>
      <div style={{ width: '100%', maxWidth: 380, marginTop: 18 }}><EmptyPlan height={bar} working /></div>
      <div style={{ marginTop: 16, ...type(...big, 800, -0.02) }}>{title}</div>
      <div style={{ marginTop: 2, ...type(...text), color: C.ink2 }}>{line}</div>
    </div>
  );
}

/** What each agent brought back: two halves to switch between, or one when they agree. On a phone a long symbol gets its room from the figures, and the narrowest have none for them. */
export function Picks({ picks, coach, size, onPick }) {
  const narrow = useNarrowScreen() && !!size.tight, tight = narrow || [picks.shadow, picks.coach].some((pick) => pick?.symbol?.length > 4);
  const { height, radius, out, name: words, symbol: large, shadow, coach: gold, below } = { ...size, ...(tight && size.tight) };
  if (picks.both) {
    const { symbol, on } = picks.both;
    return (
      <button type="button" onClick={() => onPick(symbol)} aria-pressed={on} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, width: `calc(100% + ${2 * out}px)`, height, margin: `-2px -${out}px ${below}px`, borderRadius: radius, border: `1.5px solid ${on ? C.ink : tint('white', 20)}`, background: `linear-gradient(100deg, ${tint('teal', 20)} 0%, ${tint('bg-card', 60)} 50%, ${tint('gold', 20)} 100%)`, cursor: 'pointer' }}>
        <Figure size={shadow} style={{ margin: '-4px 0' }} /><span style={type(...size.both, 700)}>Both say {symbol}</span><Figure coach={coach} size={gold} style={{ margin: '-2px 0' }} />
      </button>
    );
  }
  const half = (who, name, figure) => {
    const { symbol, on } = picks[who], ink = inkOf(who), box = { minWidth: 0, height, padding: narrow ? '0 10px' : '0 10px 0 4px', borderRadius: radius, border: `1.5px solid ${on ? ink : tint('white', 13)}`, background: on ? soft(ink, 15) : 'transparent', color: on ? C.ink : C.ink2, display: 'flex', alignItems: 'center', gap: tight ? 3 : 5, textAlign: 'left' };
    if (!symbol) return <div style={box}>{figure}<span style={{ ...type(...words, 600), color: C.ink2 }}><span style={HIDDEN}>{name}: </span>Still looking</span></div>; // it has no answer yet
    return (
      <button type="button" onClick={() => onPick(symbol)} aria-pressed={on} aria-label={`${name} says ${symbol}`} style={{ ...box, cursor: 'pointer' }}>
        {figure}<span style={{ ...type(...words, 600), color: ink }}>{name}</span><span style={{ marginLeft: 'auto', ...type(...large, 800, -0.02) }}>{symbol}</span>
      </button>
    );
  };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, margin: `-2px -${out}px ${below}px` }}>
      {half('shadow', 'Shadow', !narrow && <Figure size={shadow} style={{ margin: '-4px 0 -4px -2px' }} />)}{half('coach', 'Coach', !narrow && <Figure coach={coach} size={gold} style={{ margin: '-2px 1px -2px 0' }} />)}
    </div>
  );
}

/** Who leaves for the new one: three of ours, each with whose idea it is. */
function Room({ room, left, size, onDrop }) {
  return (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, ...type(...size.label, 600), color: C.ink3 }}><span id="fg-room">Who makes room?</span><span>{left}</span></div>
      <div role="group" aria-labelledby="fg-room" style={{ display: 'grid', gridTemplateColumns: `repeat(${room.choices.length}, minmax(0, 1fr))`, gap: size.gap, marginTop: 5 }}>
        {room.choices.map(({ symbol, on, by }) => (
          <button key={symbol} type="button" onClick={() => onDrop(symbol)} aria-pressed={on} style={{ minWidth: 0, height: size.height, padding: '0 2px', borderRadius: size.radius, border: `1.5px solid ${on ? C.you : tint('white', 14)}`, background: on ? soft(C.you, 16) : 'transparent', cursor: 'pointer' }}>
            <span style={{ display: 'block', ...type(...size.symbol, 700) }}>{symbol}</span><span style={{ display: 'block', ...type(...size.by), color: by.who ? inkOf(by.who) : C.ink3, whiteSpace: 'nowrap' }}>{by.text}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** What the player can do with the stock on the card. `left` says how many signings there are, unless the page says so already. */
function CardActions({ card, room, left, size: { act, room: roomSize }, on }) {
  const { symbol, can, sign, watching, joined } = card, { height } = act, see = (style) => <Button kind="see" onPress={() => on.see(symbol)} label={`See the plan for ${symbol}`} style={style}>See the plan</Button>;
  const two = (button) => <div style={{ display: 'grid', gridTemplateColumns: `${act.see} minmax(0, 1fr)`, gap: 8, marginTop: 9 }}>{see({ height, padding: 0 })}{button}</div>, words = type(act.text, 20, 700);
  const makesRoom = <Room room={room} left={left} size={roomSize} onDrop={on.drop} />; // the page offers to sign a stock that waits too, so who leaves for it is asked here as well
  if (can === 'write') return <Button onPress={() => on.write(symbol)} style={{ height, marginTop: 13, background: C.you, color: C.onYou }} text={words}>Make a plan</Button>;
  if (can === 'see') return see({ height, marginTop: 12 });
  if (can === 'sign') return <>{makesRoom}{two(<Button onPress={() => on.sign(symbol, room.drop)} style={{ height }} text={{ ...words, lineHeight: '18px', whiteSpace: 'normal' }}><AtComma>{sign}</AtComma></Button>)}</>;
  if (can === 'watch') return <>{makesRoom}{two(<Button onPress={() => on.watch(symbol)} pressed={watching} text={words} style={{ height, border: `1.5px solid ${watching ? tint('teal', 50) : 'transparent'}`, ...(watching ? { background: tint('teal', 14), color: C.teal } : null) }}>{watching ? 'Watching it' : 'Tell me when it starts'}</Button>)}</>;
  if (can !== 'signed') return null;
  return (
    <div style={{ marginTop: 12 }}>
      <div style={type(...act.line, 600)}>{joined.line}</div>
      {left && <div style={{ ...type(...act.small), color: C.ink2 }}>{left}.</div>}
      {joined.study && <Button onPress={() => on.study(symbol)} style={{ height, marginTop: 10 }} text={words}>Dig deeper on {symbol}</Button>}
      {joined.studied && <div style={{ ...type(...act.small), color: C.ink2 }}>{joined.studied}</div>}
      {see({ height, marginTop: 10 })}
    </div>
  );
}

function AnswerCard({ model, coach, direction, size, wide, on, boxRef }) {
  const { card, picks, room, left } = model, { symbol, name, inDirection, head, lately, tint: side, plan, rests, planTitle, planLine, waits, making, shadow, coach: gold } = card, ink = side === 'coach' ? 'gold' : 'teal', { card: set } = size;
  return (
    <section ref={boxRef} tabIndex={-1} aria-label={`${symbol}${name ? `, ${name}` : ''}`} style={{ position: 'relative', marginTop: 10, padding: set.pad, borderRadius: set.radius, border: `1.5px solid ${tint(ink, 42)}`, background: `linear-gradient(150deg, ${wash(ink, 17)} 0%, ${wash('white', 3)} 58%)`, overflow: 'hidden', outline: 'none' }}>
      {picks && <Picks picks={picks} coach={coach} size={size.picks} onPick={on.look} />}
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          {head && <div style={{ ...type(...set.head, 700), color: head.who ? inkOf(head.who) : C.ink2 }}>{head.text}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 7px', height: set.symbol[1], overflow: 'hidden' }}>
            <h2 style={{ flex: 'none', margin: 0, ...type(...set.symbol, 800, -0.03) }}>{symbol}</h2>
            {inDirection && <DirectionMark id={direction} size={set.mark} label="Fits your direction" />}
            <span style={{ flex: 'none', marginTop: wide ? 11 : 7, ...type(...set.name), color: C.ink2, whiteSpace: 'nowrap' }}>{name}</span>
          </div>
          <div style={{ ...type(...set.name), color: C.ink2, whiteSpace: 'nowrap' }}><span style={{ fontWeight: 700, color: WAY[lately.way] }}>{lately.text}</span> {lately.span}</div>
        </div>
        {plan && (
          <div style={{ flex: 'none', textAlign: 'right' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 7, ...type(...set.plan, 700) }}><Boldness level={plan.bold} height={set.bars} />{planTitle}</div>
            {rests && <div style={{ ...type(...set.name, 600), whiteSpace: 'nowrap' }}>{rests.name}</div>}
            <div style={{ ...type(...set.name), color: waits ? C.gold : C.ink2 }}>{planLine}</div>
          </div>
        )}
      </div>
      <div style={{ marginTop: set.under }}>
        {plan ? <PlanCard plan={plan} {...set.ends} /> : <div><EmptyPlan working={!!making} /><div style={{ marginTop: 10, ...type(...set.none, 600) }}>{making || `Nobody has written a plan for ${symbol} yet.`}</div></div>}
      </div>
      {wide && rests?.line && <div style={{ marginTop: set.under, ...type(...set.name), color: C.ink2 }}>{rests.line}</div>}
      {!wide && <BothSay coach={coach} shadow={shadow} coachSays={gold} size={13} line={17} style={{ marginTop: 13 }} />}
      <CardActions card={card} room={room} left={wide ? null : left} size={size} on={on} />
    </section>
  );
}

const READ = { up: C.up, down: C.down, wait: C.gold };

/** One stock of the list. The one of ours that would go is dashed, so what stands above it beats ours. */
function Row({ row, size, wide, onPress }) {
  const { symbol, ours, read, ink, has, win, lose, ends, likes } = row, liked = likes ? likedText(likes) : '', dashes = `1.5px dashed ${soft(C.you, 75)}`;
  return (
    <button type="button" onClick={onPress} aria-label={`${[symbol, read.replace(/\.$/, ''), ends || 'no plan yet'].filter(Boolean).join(', ')}${liked}`}
      style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: size.height, border: 0, textAlign: 'left', cursor: 'pointer', ...(ours
        ? { width: 'calc(100% + 16px)', margin: '-1px -8px 0', padding: '0 12px', borderTop: dashes, borderBottom: dashes, background: soft(C.you, 9) }
        : { width: '100%', margin: 0, padding: '0 4px', borderTop: 0, borderBottom: `1px solid ${tint('white', 7)}`, background: 'transparent' }) }}>
      <span style={{ flex: 'none', width: size.name, ...type(...size.symbol, 700) }}>{symbol}</span>
      <span style={{ flex: 1, minWidth: 0, ...type(...size.read, ours ? 600 : 500), color: ours ? C.ink : READ[ink] || C.ink2, ...(wide ? ONE_LINE : null) }}>{read}</span>
      <PlanEnds plan={has ? { win, lose } : null} large={wide} />
      {ours ? <span style={{ flex: 'none', width: wide ? 92 : 64 }} /> : <Likes {...likes} large={wide} />}
    </button>
  );
}

/**
 * @param {Object} on what the player can do here: ask, look, drop, see, write, sign, watch, study, play
 * @param {'phone'|'docked'|'roomy'} [screen] on a wide screen the Huddle beside it says what both think; a roomy one has two columns
 */
export default function FreeTab({ facts, ui, calm = false, screen = 'phone', on }) {
  const model = freeModel(facts, ui), { open, big, small, looking, say, left, ours, oursTitle, title, rows } = model, coach = facts.coach.id, card = useRef(null), low = useLowWindow();
  const wide = screen !== 'phone', roomy = screen === 'roomy', size = SIZE[wide ? 'wide' : 'phone'], ask = wide && low ? { ...size.ask, ...LOW_ASK } : size.ask;
  /** A stock from the list goes up to the card, and so does the player. */
  const lookUp = (symbol) => {
    on.look(symbol);
    const box = card.current?.closest('[data-scroll]');
    box?.scrollTo?.({ top: Math.max(0, card.current.offsetTop - 10), behavior: calm ? 'auto' : 'smooth' });
    card.current?.focus({ preventScroll: true });
  };
  // once the week's one signing is made the card keeps it, so a stock of the list opens its own page
  const press = (row) => () => (row.ours || facts.signed ? on.see(row.symbol) : lookUp(row.symbol));

  const answer = (
    <>
      {say && <div style={{ margin: wide ? '2px 2px 0' : '12px 4px 0', ...type(...size.say, 600) }}>{say}</div>}
      <AnswerCard boxRef={card} model={model} coach={coach} direction={facts.loadout.direction} size={size} wide={wide} on={on} />
      {ours.length > 0 && <div style={{ marginTop: 18 }}><H2 size={size.h2} style={{ margin: '0 4px' }}>{oursTitle}</H2>{ours.map((play) => <OurPlay key={play.symbol} play={play} coach={coach} onSee={() => on.see(play.symbol)} onPlay={() => on.play(play.symbol, play.to)} />)}</div>}
    </>
  );
  const head = <div style={{ flex: 'none', display: 'flex', alignItems: 'center', height: wide ? 44 : 40, marginTop: roomy ? 0 : 10, padding: '0 4px' }}><H2 size={size.h2}>{title}</H2><span style={{ flex: 1 }} /><LikesHead coach={coach} large={wide} /></div>;
  const list = rows.map((row) => (
    <React.Fragment key={row.symbol}>
      {row.first && <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '20px 4px 4px' }}><H2 size={size.h2}>No plan yet</H2><span style={{ ...type(...size.act.small), color: C.ink2 }}>{wide ? 'Click' : 'Tap'} one to ask for it</span></div>}
      <Row row={row} size={size.row} wide={wide} onPress={press(row)} />
    </React.Fragment>
  ));
  const wait = (style) => <Looking {...looking} coach={coach} calm={calm} size={size.looking} style={style} />;

  if (!wide) return <div style={{ position: 'relative', padding: '12px 16px 0' }}>{open && <><Big big={big} size={ask} onAsk={on.ask} /><Small small={small} size={ask.small} onAsk={on.ask} /></>}{looking ? wait({ marginTop: 10 }) : <>{answer}{head}{list}</>}</div>;
  const top = (
    <>
      <div style={{ flex: 'none', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '8px 20px', minHeight: 46 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, whiteSpace: 'nowrap' }}><h1 style={{ margin: 0, ...type(28, 33, 800, -0.03) }}>Free agents</h1><span style={{ ...type(15, 20), color: C.ink2 }}>{left}</span></div>
        {open && <Small small={small} size={ask.small} wide onAsk={on.ask} />}
      </div>
      {open && <div style={{ flex: 'none', marginTop: 10 }}><Big big={big} size={ask} onAsk={on.ask} /></div>}
    </>
  );
  if (!roomy) return <div style={{ position: 'relative', padding: '14px 28px 22px' }}>{top}{looking ? wait({ marginTop: 14 }) : <><div style={{ height: 14 }} />{answer}{head}{list}</>}</div>;
  const column = { position: 'relative', minWidth: 0, minHeight: 0, overflowY: 'auto', overflowX: 'hidden' };
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', padding: '14px 28px 0' }}>
      {top}
      {looking ? wait({ flex: 1, height: 'auto', minHeight: 0, margin: '14px 0 22px', borderRadius: 28 }) : (
        <div style={{ flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0, 48fr) minmax(0, 52fr)', gap: 20, marginTop: 14 }}>
          <div data-scroll="bar" style={{ ...column, paddingBottom: 22 }}>{answer}</div>
          <div style={{ minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column' }}>{head}<div data-scroll="bar" style={{ ...column, flex: 1, margin: '0 -8px', padding: '0 8px 20px' }}>{list}</div></div>
        </div>
      )}
    </div>
  );
}
