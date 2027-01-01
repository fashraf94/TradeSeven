// src/components/Flagship/huddle/NowPart.jsx
//
// THE HUDDLE, NOW: the stock the team talks about, one headline, and what each
// agent says under its own figure. When they split, the two sayings are the two
// buttons of the tie. Below it, what the team has done so far. On a wide screen
// it can also be about the stock on the screen beside it (`about`).

import React from 'react';
import { C, HIDDEN, digits, fits, soft, tint, type } from '../gameStyle';
import { Button, CloseButton } from '../parts/Buttons';
import { Figure, YouMark } from '../parts/Figure';
import { PlanInPlay } from '../parts/PlanParts';
import { huddleModel } from '../model/huddleModel';
import Scene from './Scene';
import { AboutActions, Bubbles, Headline, NoteRow } from './Talk';

const COLUMN = { flex: 'none', width: 28, display: 'flex', justifyContent: 'center' };
const Did = ({ on, ink }) => <span style={COLUMN}><span style={{ width: 10, height: 10, borderRadius: '50%', background: on ? ink : tint('white', 13) }} /></span>;
/** The same in words, for somebody who cannot see the dots. Nothing when nobody had a hand in it. */
const didBy = ({ shadow, coach, you }) => { const who = [shadow && 'Shadow', coach && 'Coach', you && 'you'].filter(Boolean).join(', '); return who && ` (${who})`; };

/** What the team did, newest first, with a dot for everybody who had a hand in it. */
function Log({ log, coach }) {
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
            <span style={{ flex: 1, minWidth: 0, padding: '5px 6px 5px 0', ...type(13.5, 18) }}>{x.text}<span style={HIDDEN}>{didBy(x)}</span></span>
            <Did on={x.shadow} ink={C.shadow} /><Did on={x.coach} ink={C.coach} /><Did on={x.you} ink={C.you} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const Row = ({ columns, gap = 8, style, children }) => <div style={{ display: 'grid', gridTemplateColumns: columns, gap, ...style }}>{children}</div>;
const WORDS = { padding: '0 4px', height: 46 }, MARK = 'min(126px, 35vw)', SMALL = { fontSize: fits(14, 360) };
/** How the figures feel about it. */
const MOODS = { study: { shadow: 'researching' }, won: { shadow: 'celebrating', coach: 'celebrating' } };

/**
 * @param {Object} on side(who), see(symbol), ask(id), team(question), sign(symbol, drop), pass(), toFree(symbol), study(symbol), toRecord(); with `about` also play(symbol, style), act(id, symbol) and back()
 * @param {boolean} [docked] it stands beside the screen: the scene is larger and the log longer
 * @param {Object|null} [about] the stock on that screen (model/aboutModel.js); null = the week itself
 */
export default function NowPart({ facts, ui, calm, on, docked = false, about = null }) {
  const { moment, away, log, ...team } = huddleModel(facts, ui, docked ? 5 : undefined), { title, line, shadow, coach, scene, note, plan } = about || team, { sign, asks } = about ? {} : team, { symbol } = scene, tie = !about && moment === 'tie', see = () => on.see(symbol);
  const mark = <Button kind="see" onPress={see} label={`See the plan for ${symbol}`} text={{ fontSize: fits(14.5, 360) }}>See the plan</Button>, open = ui.page?.symbol === symbol;
  return (
    <>
      <Scene scene={scene} coach={facts.coach.id} moods={about ? undefined : moment === 'over' && facts.lead > 0 ? MOODS.won : MOODS[moment]} calm={calm} docked={docked} onSee={see} />
      {about?.canClose && <CloseButton onPress={on.back} label={`Stop looking at ${symbol}`} style={{ position: 'absolute', right: 4, top: 2 }} />}
      <Headline title={title} line={line} ink={tie ? C.gold : C.ink} />
      <Bubbles shadow={shadow} coach={coach} onSide={tie ? on.side : null} />
      {plan && <PlanInPlay plan={plan} size={15} gap={12} onStyle={(style) => on.play(symbol, style)} style={{ margin: '13px 4px 0' }} />}
      {note && <NoteRow note={note} onSee={() => on.see(note.symbol)} />}
      {about && <AboutActions about={about} on={on} />}
      {tie && <Row columns={open ? '1fr' : `${MARK} minmax(0, 1fr)`} style={{ marginTop: 10 }}>{!open && mark}<Button kind="plain" onPress={() => on.side('away')} style={WORDS} text={{ whiteSpace: 'normal', lineHeight: '18px' }}>{away}</Button></Row>}
      {sign && (
        <div style={{ marginTop: 12 }}>
          <Button onPress={() => (sign.symbol ? on.sign(sign.symbol, sign.drop) : sign.ask ? on.team(sign.ask) : on.toFree(symbol))}>{sign.text}</Button>
          <Row columns={`${MARK} repeat(2, minmax(max-content, 1fr))`} gap={4} style={{ marginTop: 8 }}>{mark}<Button kind="plain" onPress={() => on.toFree()} style={WORDS} text={SMALL}>Who else?</Button><Button kind="plain" onPress={on.pass} style={WORDS} text={SMALL}>Keep my seven</Button></Row>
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
