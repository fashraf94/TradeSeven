// src/components/Flagship/page/AnalysisView.jsx
//
// A STOCK'S PAGE, ANALYSIS: the plan is the page. Its prices and points stand
// first, then how bold the player wants it, then the pattern it rests on with a
// reason for each price, the two agents who wrote it, the player's own words,
// and the proof to open when they want to know more.

import React from 'react';
import { Check, ChevronRight, Lightbulb, Plus, X } from 'lucide-react';
import { C, DIGITS_TIGHT, EYEBROW, FONT, META, WAY, digits, fits, glide, inkOf, soft, tint, type } from '../gameStyle';
import { Link } from '../parts/Buttons';
import { Tile } from '../parts/Direction';
import { Figure } from '../parts/Figure';
import { Boldness, EmptyPlan, PlanBar } from '../parts/PlanParts';
import Voice, { Heading } from '../parts/Voice';
import { analysisModel } from '../model/analysisModel';
import WhyPart from './WhyPart';

const INKS = { up: C.up, down: C.down, ink: C.ink, teal: C.teal, gold: C.gold, rival: C.rival, you: C.you, quiet: C.ink2 };

/** What is going on with this stock right now. */
function Status({ status: { text, ink, facts } }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span aria-hidden="true" style={{ flex: 'none', width: 9, height: 9, borderRadius: '50%', background: INKS[ink] || C.ink2 }} /><h2 style={{ margin: 0, ...type(16.5, 21, 700, -0.01), color: ink === 'gold' ? C.gold : C.ink }}>{text}</h2></div>
      <div style={{ margin: '3px 0 0 19px', ...digits(11.5, 16, 500), color: C.ink2 }}>{facts.map((f, n) => <React.Fragment key={f.text}>{n > 0 && <span style={{ color: C.ink3 }}> {'\u00b7'} </span>}<span style={{ color: INKS[f.ink] }}>{f.text}</span></React.Fragment>)}</div>
    </div>
  );
}

const Price = ({ at, side = 'left', name, ink, children }) => (
  <div style={{ position: 'absolute', top: 0, whiteSpace: 'nowrap', textAlign: at === undefined ? side : 'center', ...(at === undefined ? { [side]: 0 } : { left: `${at}%`, transform: 'translateX(-50%)' }) }}>
    <div style={{ ...EYEBROW, letterSpacing: '0.08em', color: ink }}>{name}</div>
    <div style={{ marginTop: 2, ...digits(14, 18, 700, -0.02) }}>{children}</div>
  </div>
);
const End = ({ end, side, ink }) => (
  <div style={{ textAlign: side }}><div style={{ ...DIGITS_TIGHT, ...type(29, 32, 800, -0.035), color: end.off ? C.ink3 : ink }}>{end.points}</div><div style={{ ...type(12.5, 16), color: C.ink2 }}>{end.line}</div></div>
);

/** The plan: three prices over the way between them, and the points at both ends. */
function Plan({ plan }) {
  const { title, meta, startWord, startAt, waits, now, ends, bankShown } = plan;
  return (
    <section aria-label={title} style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '2px 8px' }}>
        <span style={{ ...EYEBROW, color: C.teal }}>{title}</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, ...type(13, 16, 700) }}><Boldness level={plan.bold} />{plan.label}</span>
        <span style={{ ...META, marginLeft: 'auto', color: INKS[meta.ink] || C.ink3 }}>{meta.text}</span>
      </div>
      <div style={{ position: 'relative', height: 34, marginTop: 14 }}>
        <Price name="Get out" ink={C.out}>{plan.out}</Price><Price at={startAt} name={startWord} ink={waits ? C.gold : C.ink2}>{plan.start}</Price><Price side="right" name="Bank" ink={C.bank}>{bankShown}</Price>
      </div>
      <div style={{ marginTop: 12 }}><PlanBar plan={plan} /></div>
      {now && <div style={{ position: 'relative', height: 18, margin: '7px 0 -4px' }}><div style={{ position: 'absolute', left: `${now.at}%`, transform: 'translateX(-50%)', ...digits(13, 18), whiteSpace: 'nowrap', transition: glide('left') }}>{now.text}</div></div>}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: 8 }}><End end={ends.lose} side="left" ink={C.out} /><End end={ends.win} side="right" ink={C.bank} /></div>
    </section>
  );
}

/** What a card costs or pays. Where that end can no longer come it says what happens instead, in smaller words. */
const Pays = ({ word, ink, children }) => <span style={word ? { ...type(10.5, 17, 600, -0.01), fontFamily: FONT, color: C.ink2, whiteSpace: 'nowrap' } : { color: ink }}>{children}</span>;

/** How bold: three cards with the pattern each would rest on, and what it pays and costs. An agent stands on the one it would play. */
function YourSay({ say, coach, onStyle }) {
  return (
    <section aria-label="Your say" style={{ marginTop: 16 }}>
      <Heading ink={C.you} side={say.hint}>Your say</Heading>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
        {say.cards.map(({ id, name, pattern, found, win, lose, atOnce, ends, on, shadow, coach: gold }) => (
          <button key={id} type="button" onClick={() => onStyle(id)} aria-pressed={on} aria-label={`${name}${pattern && `, ${pattern}`}: ${ends}${shadow && gold ? '. Both agents say this one' : shadow ? '. Shadow says this one' : gold ? '. Coach says this one' : ''}`}
            style={{ position: 'relative', minWidth: 0, height: pattern ? 88 : 64, padding: '0 10px', borderRadius: 12, border: `1.5px solid ${on ? C.you : tint('white', 12)}`, background: on ? soft(C.you, 13) : tint('white', 3), color: on ? C.ink : C.ink2, textAlign: 'left', cursor: 'pointer', transition: glide('border-color, background', 0.2) }}>
            <span style={{ display: 'flex', alignItems: 'center', height: 24 }}><span style={type(14, 18, 700, -0.01)}>{name}</span></span>
            {pattern && <span style={{ display: 'flex', alignItems: 'center', height: 27, ...type(fits(11.5), 13, 600, -0.01), color: found ? (on ? C.ink : C.ink2) : C.ink3 }}>{pattern}</span>}
            <span style={{ position: 'absolute', right: 1, top: -15, display: 'flex', alignItems: 'center' }}>{shadow && <Figure size={34} style={{ marginRight: gold ? -8 : 0 }} />}{gold && <Figure coach={coach} size={31} />}</span>
            <span style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3, ...digits(13, 17, 700, -0.03) }}><Pays word={atOnce === 'bank'} ink={C.out}>{lose}</Pays><Pays word={atOnce === 'out'} ink={C.bank}>{win}</Pays></span>
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 18, marginTop: 8, ...type(12.5, 17), color: C.ink2 }}><span>{say.line}</span>{say.undo && <Link size={12.5} onPress={() => onStyle(say.undo)} style={{ marginRight: -10 }}>Undo</Link>}</div>
    </section>
  );
}

/** No plan to show: nobody wrote one, or somebody is writing it right now. */
function NoPlan({ empty: { working, title, line } }) {
  return (
    <section aria-label="The plan" role={working ? 'status' : undefined} style={{ marginTop: 20 }}>
      <div style={{ ...EYEBROW, color: C.teal }}>The plan</div>
      <div style={{ marginTop: 18 }}><EmptyPlan working={working} /></div>
      <div style={{ marginTop: 14, ...type(16, 21, 700) }}>{title}</div><div style={{ marginTop: 3, ...type(14, 20), color: C.ink2 }}>{line}</div>
    </section>
  );
}

function TheirPlan({ theirs: { title, line, costs } }) {
  return (
    <section aria-label={title} style={{ marginTop: 20 }}>
      <div style={{ ...EYEBROW, color: C.rival }}>{title}</div>
      <div style={{ marginTop: 8, ...type(16, 21, 700) }}>{line}</div>
      {costs.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
          {costs.map(({ name, points }) => <div key={name} style={{ minWidth: 0, padding: '9px 9px 10px', borderRadius: 12, background: C.card }}><div style={{ ...type(fits(12.5), 16), color: C.ink2, whiteSpace: 'nowrap' }}>{name}</div><div style={{ marginTop: 2, ...DIGITS_TIGHT, ...type(21, 25, 800, -0.03), color: C.rival }}>{points}</div></div>)}
        </div>
      )}
    </section>
  );
}

const Small = ({ name, ink, children }) => <div style={{ marginTop: 5, ...type(13, 18), color: C.ink2 }}><span style={{ ...EYEBROW, fontSize: 9.5, marginRight: 9, color: ink }}>{name}</span>{children}</div>;

function Note({ note, onKeep }) {
  return (
    <Voice who="you" title={note.label} words={note.text} worth={note.worthText} worthInk={WAY[note.way]}>
      {note.ask && (
        <>
          <div style={{ marginTop: 7, ...type(14, 19, 700) }}>What do we do next time?</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 8 }}>
            {note.ask.map(({ button, note: words }) => <button key={button} type="button" onClick={() => onKeep(note.key, words)} style={{ minWidth: 0, height: 44, padding: '0 4px', borderRadius: 12, border: `1.5px solid ${soft(C.you, 55)}`, background: soft(C.you, 10), color: C.ink, cursor: 'pointer' }}><span style={type(13, 17, 700)}>{button}</span></button>)}
          </div>
        </>
      )}
    </Voice>
  );
}

/** What the coach looks at, each with a yes or a no. */
export function Checks({ checks, size = 13.5, gap = 7 }) {
  return (
    <ul style={{ display: 'flex', flexDirection: 'column', gap, margin: 0, padding: 0, listStyle: 'none' }}>
      {checks.map(({ text, ok }) => (
        <li key={text} style={{ display: 'flex', alignItems: 'center', gap: 9, ...type(size, 18, 600), color: ok ? C.ink : C.ink2 }}>
          <span role="img" aria-label={ok ? 'Yes:' : 'No:'} style={{ flex: 'none', width: 17, height: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', border: `1.5px solid ${ok ? C.up : C.out}`, background: ok ? C.up : 'transparent', color: ok ? C.onTeal : C.out }}>{ok ? <Check size={11} strokeWidth={4} /> : <X size={10} strokeWidth={3.4} />}</span>{text}
        </li>
      ))}
    </ul>
  );
}

function WeekSoFar({ week }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${week.length}, minmax(0, 1fr))`, gap: 4 }}>
      {week.map(({ name, today, text, how, way }) => (
        <div key={name} style={{ minWidth: 0, padding: '6px 0 7px', borderRadius: 10, background: today ? tint('white', 7) : 'transparent', textAlign: 'center' }}>
          <div style={{ ...type(12, 15, 600), color: C.ink3 }}>{name}</div><div style={{ ...digits(14, 19, 700, -0.03), color: INKS[way] || C.ink3, whiteSpace: 'nowrap' }}>{text}</div><div style={{ height: 14, ...type(11.5, 14), color: C.ink2, whiteSpace: 'nowrap' }}>{how}</div>
        </div>
      ))}
    </div>
  );
}

/** The questions behind a plan, each opening its answer in place. */
function Asks({ symbol, asks, opened, onOpen }) {
  return (
    <section aria-label={`Ask about ${symbol}`} style={{ marginTop: 24 }}>
      <Heading side="the proof behind it">Ask about {symbol}</Heading>
      {asks.map(({ id, question, side, answer, checks, week }) => {
        const open = opened === id;
        return (
          <div key={id} style={{ borderBottom: `1px solid ${C.line}` }}>
            <button type="button" onClick={() => onOpen(id)} aria-expanded={open} style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%', minHeight: 46, padding: 0, border: 0, background: 'transparent', color: C.ink, textAlign: 'left', cursor: 'pointer' }}>
              <span style={{ flex: 1, minWidth: 0, ...type(14.5, 19, 600) }}>{question}</span><span style={META}>{side}</span>
              <ChevronRight aria-hidden="true" size={15} strokeWidth={2.8} style={{ flex: 'none', color: C.teal, transform: open ? 'rotate(90deg)' : 'none', transition: glide('transform', 0.2) }} />
            </button>
            {open && <div style={{ paddingBottom: 13, animation: 'fg-fade .2s ease-out both' }}>{answer && <div style={{ ...type(14, 20), color: C.ink2 }}>{answer}</div>}{checks && <Checks checks={checks} />}{week && <WeekSoFar week={week} />}</div>}
          </div>
        );
      })}
    </section>
  );
}

/** The same plan on a longer clock: where it goes on in Ideas. Nothing to press when the player follows it there already. */
function IntoIdeas({ idea, onCarry }) {
  const Row = idea.linked ? 'div' : 'button', press = idea.linked ? null : { type: 'button', onClick: onCarry, 'aria-pressed': idea.on };
  return (
    <Row {...press} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 62, marginTop: 16, padding: '8px 14px 8px 12px', borderRadius: 14, border: `1.5px solid ${soft(C.you, 30)}`, background: `linear-gradient(120deg, ${soft(C.you, 14)} 0%, ${soft(C.you, 3)} 100%)`, color: C.ink, textAlign: 'left', cursor: press ? 'pointer' : 'default' }}>
      <Tile size={36}><Lightbulb size={20} strokeWidth={2} /></Tile>
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', ...type(14.5, 19, 700) }}>{idea.text}</span><span style={{ display: 'block', ...type(12.5, 16), color: C.ink2 }}>{idea.line}</span></span>
      {idea.on ? <span aria-hidden="true" style={{ flex: 'none', width: 20, height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', background: C.teal, color: C.onTeal }}><Check size={13} strokeWidth={3.6} /></span> : <Plus aria-hidden="true" size={20} strokeWidth={2.6} style={{ flex: 'none', color: C.you }} />}
    </Row>
  );
}

/** @param {Object} on what the player can do here: style, study, keepNote, carry, open, view */
export default function AnalysisView({ facts, page, opened, calm = false, on, more }) {
  const { symbol, status, name, planDay } = page, model = analysisModel(facts, page), { plan, why, replay, say, empty, theirs, shadow, coach, note, asks, idea } = model, archetype = facts.coach.id;
  return (
    <div style={{ padding: '15px 16px 26px' }}>
      <Status status={status} />
      {plan && <Plan plan={plan} />}
      {say && <YourSay say={say} coach={archetype} onStyle={(style) => on.style(symbol, style)} />}
      {why && <WhyPart why={why} replay={replay} bold={plan.bold} symbol={symbol} name={name} planDay={planDay} calm={calm} onAll={() => on.view('chart')} />}
      {empty && <NoPlan empty={empty} />}
      {theirs && <TheirPlan theirs={theirs} />}
      <Voice who="shadow" title={`Shadow \u00b7 why now`} side={shadow.from} verdict={shadow.verdict} words={shadow.words}>
        <Small name="Could break it" ink={C.out}>{shadow.risk}</Small>
        {shadow.watching && <Small name="Watching" ink={C.teal}>{shadow.watching}</Small>}
        {shadow.canStudy && <button type="button" onClick={() => on.study(symbol)} style={{ height: 44, marginTop: 9, padding: '0 14px', borderRadius: 12, border: `1.5px solid ${soft(inkOf('shadow'), 50)}`, background: 'transparent', color: C.teal, cursor: 'pointer' }}><span style={type(13.5, 18, 700)}>Dig deeper on {symbol}</span></button>}
      </Voice>
      <Voice who="coach" coach={archetype} title={`Coach \u00b7 the trade`} side={coach.from} verdict={coach.verdict} words={coach.words} />
      {note && <Note note={note} onKeep={on.keepNote} />}
      <Asks symbol={symbol} asks={asks} opened={opened} onOpen={on.open} />
      {idea && <IntoIdeas idea={idea} onCarry={() => on.carry(symbol)} />}
      {more && <div style={{ marginTop: 18, ...type(13, 18), color: C.ink3 }}>{more}</div>}
    </div>
  );
}
