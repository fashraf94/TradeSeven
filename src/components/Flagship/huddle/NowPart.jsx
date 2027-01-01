// src/components/Flagship/huddle/NowPart.jsx
//
// THE HUDDLE, NOW: the stock the team talks about, one headline, and what each
// agent says under its own figure. When they split, the two sayings are the two
// buttons of the tie. Below it, what the team has done so far. On a wide screen
// it can also be about the stock on the screen beside it (`about`).

import React from 'react';
import { C, HIDDEN, digits, glide, soft, tint, type, wash } from '../gameStyle';
import ActionButton from '../parts/ActionButton';
import { Button, CloseButton } from '../parts/Buttons';
import { Figure, YouMark } from '../parts/Figure';
import { PlanInPlay } from '../parts/PlanParts';
import { huddleModel } from '../model/huddleModel';
import Scene from './Scene';

const VOICES = {
  shadow: { name: 'Shadow', ink: C.shadow, ground: wash('teal', 11), tip: { left: 58 } },
  coach: { name: 'Coach', ink: C.coach, ground: wash('gold', 12), tip: { right: 58 } },
};

/** What one agent says, as a speech bubble under its figure. While they are split it is the button that sides with it. */
export function Bubble({ who, says: { verdict, line, worth }, onSide }) {
  const { name, ink, ground, tip } = VOICES[who], edge = `1.5px solid ${soft(ink, onSide ? 60 : 30)}`;
  const box = { position: 'relative', minWidth: 0, minHeight: onSide ? 136 : 88, padding: '11px 12px 12px', borderRadius: 20, border: edge, background: ground, textAlign: 'left', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' };
  const words = (
    <>
      <span aria-hidden="true" style={{ position: 'absolute', ...tip, top: -8, width: 14, height: 14, borderLeft: edge, borderTop: edge, background: ground, transform: 'rotate(45deg)', borderRadius: '3px 0 0 0' }} />
      <span style={{ ...type(12.5, 16, 700), color: ink }}>{onSide && <span style={HIDDEN}>Side with </span>}{name}<span style={HIDDEN}>: </span></span>
      <span style={{ marginTop: 3, ...type(18, 23, 800, -0.02) }}>{verdict}<span style={HIDDEN}>. </span></span>
      {worth && <span style={{ marginTop: 2, ...digits(12.5, 16), color: ink }}>{worth}<span style={HIDDEN}>. </span></span>}
      <span style={{ marginTop: 4, ...type(13, 17), color: C.ink2 }}>{line}</span>
    </>
  );
  return onSide ? <button type="button" onClick={onSide} style={{ ...box, boxShadow: `0 0 26px ${soft(ink, 20)}`, cursor: 'pointer' }}>{words}</button> : <div style={box}>{words}</div>;
}

/** The player's own words about a stock, beside the two opinions. It opens everything on file about it. */
export function NoteRow({ note, onSee }) {
  return (
    <button type="button" onClick={onSee} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', minHeight: 50, marginTop: 8, padding: '6px 12px 6px 8px', borderRadius: 18, border: `1.5px solid ${soft(C.you, 42)}`, background: wash('purple', 19), textAlign: 'left', cursor: 'pointer' }}>
      <YouMark size={34} />
      <span style={{ flex: 1, minWidth: 0 }}><span style={{ display: 'block', ...type(12.5, 16, 700), color: C.you }}>{note.label}</span><span style={{ display: 'block', ...type(13.5, 17) }}>{note.text}</span></span>
      <span style={{ flex: 'none', ...type(17, 22, 800, -0.02), color: note.way < 0 ? C.down : C.up }}>{note.worthText}</span>
    </button>
  );
}

const COLUMN = { flex: 'none', width: 28, display: 'flex', justifyContent: 'center' };
const Did = ({ on, ink }) => <span style={COLUMN}><span style={{ width: 10, height: 10, borderRadius: '50%', background: on ? ink : tint('white', 13) }} /></span>;
const didBy = ({ shadow, coach, you }) => [shadow && 'Shadow', coach && 'Coach', you && 'you'].filter(Boolean).join(', ');

/** What the team did, newest first, with a dot for everybody who had a hand in it. */
export function Log({ log, coach }) {
  return (
    <section aria-label="What the team did">
      <div style={{ display: 'flex', alignItems: 'center', height: 38, marginTop: 10, padding: '0 2px' }}>
        <h2 style={{ margin: '0 auto 0 0', ...type(16, 21, 700, -0.01) }}>What the team did</h2>
        <span style={COLUMN}><Figure size={32} /></span><span style={COLUMN}><Figure coach={coach} size={28} /></span><span style={COLUMN}><YouMark size={24} style={{ fontSize: 8 }} /></span>
      </div>
      <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {log.map((x) => (
          <li key={x.key} style={{ display: 'flex', alignItems: 'center', minHeight: 38, padding: '0 2px', borderTop: `1px solid ${tint('white', 7)}` }}>
            <span style={{ flex: 'none', width: 78, ...digits(12, 16, 500), color: C.ink3 }}>{x.when}</span>
            <span style={{ flex: 1, minWidth: 0, padding: '5px 6px 5px 0', ...type(13.5, 18) }}>{x.text}<span style={HIDDEN}> ({didBy(x)})</span></span>
            <Did on={x.shadow} ink={C.shadow} /><Did on={x.coach} ink={C.coach} /><Did on={x.you} ink={C.you} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const Row = ({ columns, gap = 8, style, children }) => <div style={{ display: 'grid', gridTemplateColumns: columns, gap, ...style }}>{children}</div>;
const WORDS = { padding: '0 4px', height: 46 };
/** How the figures feel about it. */
const MOODS = { study: { shadow: 'researching' }, won: { shadow: 'celebrating', coach: 'celebrating' } };

/** What the player can do about the stock on the screen beside the Huddle. */
function AboutActions({ about: { symbol, see, actions, back }, on }) {
  const button = { marginTop: 12, height: 50, borderRadius: 16 };
  return (
    <>
      <div style={{ display: 'flex', flexWrap: 'wrap', columnGap: 8 }}>
        {see && <Button kind="see" onPress={() => on.see(symbol)} label={`${see}, ${symbol}`} style={{ ...button, width: 'auto', flex: '1 1 126px' }}>{see}</Button>}
        {actions.map((action) => <ActionButton key={action.id} action={action} onAct={(id) => on.act(id, symbol)} style={{ ...button, flex: '1.4 1 150px' }} />)}
      </div>
      {back && <Button onPress={on.back} style={{ marginTop: 12, background: C.gold, color: C.onGold }}>{back}</Button>}
    </>
  );
}

/**
 * @param {Object} on side(who), see(symbol), ask(id), team(question), sign(symbol, drop), pass(), toFree(symbol), study(symbol), toRecord(); with `about` also play(symbol, style), act(id, symbol) and back()
 * @param {boolean} [docked] it stands beside the screen: the scene is larger and the log longer
 * @param {Object|null} [about] the stock on that screen (model/aboutModel.js); null = the week itself
 */
export default function NowPart({ facts, ui, calm, on, docked = false, about = null }) {
  const { moment, away, log, ...team } = huddleModel(facts, ui, docked ? 5 : undefined), { title, line, shadow, coach, scene, note, plan } = about || team, { sign, asks } = about ? {} : team, { symbol } = scene, tie = !about && moment === 'tie', see = () => on.see(symbol);
  const mark = <Button kind="see" onPress={see} label={`See the plan for ${symbol}`}>See the plan</Button>, open = ui.page?.symbol === symbol;
  return (
    <>
      <Scene scene={scene} coach={facts.coach.id} moods={about ? undefined : moment === 'over' && facts.lead > 0 ? MOODS.won : MOODS[moment]} calm={calm} docked={docked} onSee={see} />
      {about?.canClose && <CloseButton onPress={on.back} label={`Stop looking at ${symbol}`} style={{ position: 'absolute', right: 4, top: 2 }} />}
      <div role="status" style={{ padding: '0 6px', textAlign: 'center' }}>
        <h2 style={{ margin: 0, ...type(24, 29, 800, -0.03), color: tie ? C.gold : C.ink, transition: glide('color', 0.3) }}>{title}</h2>
        <div style={{ marginTop: 3, ...type(14, 19), color: C.ink2 }}>{line}</div>
      </div>
      <Row columns="repeat(2, minmax(0, 1fr))" style={{ marginTop: 16 }}>
        <Bubble who="shadow" says={shadow} onSide={tie ? () => on.side('shadow') : null} /><Bubble who="coach" says={coach} onSide={tie ? () => on.side('coach') : null} />
      </Row>
      {plan && <PlanInPlay plan={plan} size={15} gap={12} onStyle={(style) => on.play(symbol, style)} style={{ margin: '13px 4px 0' }} />}
      {note && <NoteRow note={note} onSee={() => on.see(note.symbol)} />}
      {about && <AboutActions about={about} on={on} />}
      {tie && <Row columns={open ? '1fr' : '126px minmax(0, 1fr)'} style={{ marginTop: 10 }}>{!open && mark}<Button kind="plain" onPress={() => on.side('away')} style={WORDS} text={{ whiteSpace: 'normal', lineHeight: '18px' }}>{away}</Button></Row>}
      {sign && (
        <div style={{ marginTop: 12 }}>
          <Button onPress={() => (sign.symbol ? on.sign(sign.symbol, sign.drop) : sign.ask ? on.team(sign.ask) : on.toFree(symbol))}>{sign.text}</Button>
          <Row columns="126px repeat(2, minmax(0, 1fr))" gap={4} style={{ marginTop: 8 }}>{mark}<Button kind="plain" onPress={() => on.toFree()} style={WORDS}>Who else?</Button><Button kind="plain" onPress={on.pass} style={WORDS}>Keep my seven</Button></Row>
        </div>
      )}
      {!about && moment === 'study' && <Button onPress={() => on.study(symbol)} style={{ marginTop: 12 }}>Dig deeper on {symbol}</Button>}
      {!about && moment === 'over' && <Button onPress={on.toRecord} style={{ marginTop: 12 }}>See what each of you added</Button>}
      {asks && (
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 7, marginTop: 12 }}>
          {asks.map((x) => (
            <button key={x.id} type="button" onClick={() => (x.gap ? on.team(x.id) : on.ask(x.id))} aria-pressed={x.gap ? undefined : x.on}
              style={{ height: 44, padding: '0 12px', borderRadius: 22, border: `1.5px solid ${x.on ? C.you : x.gap ? soft(C.you, 70) : tint('white', 16)}`, background: x.on ? soft(C.you, 16) : x.gap ? soft(C.you, 13) : 'transparent', cursor: 'pointer' }}><span style={type(13, 18, 600)}>{x.text}</span></button>
          ))}
        </div>
      )}
      <Log log={log} coach={facts.coach.id} />
    </>
  );
}
