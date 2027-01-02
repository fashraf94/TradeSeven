// src/components/Flagship/wide/Draft.jsx
//
// THE DRAFT ON A WIDE SCREEN: on top whose turn it is and the seven places
// filling up, under it the board, and the Huddle beside both. There the clock
// runs, the two agents say what they want, and a stock the player clicks is
// talked about before it is drafted. Its page opens in the place of the board.

import React, { useEffect, useRef } from 'react';
import { AWAY, C, HIDDEN, ONE_LINE, PAGE, digits, glide, inkOf, soft, tint, type } from '../gameStyle';
import { Ground } from '../Stage';
import Wants from '../draft/Wants';
import Scene from '../huddle/Scene';
import { AboutActions, Bubbles, Headline, NoteRow } from '../huddle/Talk';
import { draftModel } from '../model/draftModel';
import { draftTalk } from '../model/draftTalkModel';
import { splitAt } from '../model/stageModel';
import { commas } from '../words';
import { Button, CloseButton } from '../parts/Buttons';
import { DirectionMark } from '../parts/Direction';
import { Figure } from '../parts/Figure';
import { Likes, LikesHead, PlanEnds } from '../parts/ListParts';
import PickClock from '../parts/PickClock';
import { PlanLine } from '../parts/PlanParts';
import { useRoom } from '../parts/useMedia';
import Dock from './Dock';
import Page from './Page';

/** How many stocks the board shows here. */
const BOARD = 18;
const SIDE = 28;
/** Everything on the left stands on one middle line, and no wider than the pages of the week. */
const COLUMN = { width: '100%', maxWidth: PAGE, margin: '0 auto', padding: `0 ${SIDE}px` };

/** The draft's name and its round, with the round's four picks beside it. */
const Head = ({ title, count, round }) => (
  <div style={{ flex: 'none', ...COLUMN, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, height: 84 }}>
    <div style={{ flex: 'none', whiteSpace: 'nowrap' }}><h1 style={{ margin: 0, ...type(27, 32, 800, -0.03) }}>{title}</h1><div style={{ ...type(15, 20), color: C.ink2 }}>{count}</div></div>
    {round && (
      <ol aria-label="This round" style={{ flex: 1, minWidth: 0, display: 'grid', gridTemplateColumns: `repeat(${round.length}, minmax(0, 112px))`, justifyContent: 'end', gap: 6, margin: 0, padding: 0, listStyle: 'none' }}>
        {round.map(({ pick, who, ink, symbol, now }) => (
          <li key={pick} style={{ minWidth: 0, height: 50, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 15, border: `1.5px solid ${now ? inkOf(ink) : tint('white', 9)}`, background: now ? tint('white', 7) : 'transparent', transition: glide('border-color', 0.25) }}>
            <span style={{ maxWidth: '100%', ...type(13, 17, 600), color: inkOf(ink), ...ONE_LINE }}>{who}</span><span style={{ height: 16, ...digits(13, 16) }}>{symbol}</span>
          </li>
        ))}
      </ol>
    )}
  </div>
);

/** The player's seven places: who fills each one, and with what. The company's name stands there only where it fits. */
const Slots = ({ slots, roomy }) => (
  <ol aria-label="Your seven" style={{ flex: 'none', ...COLUMN, display: 'grid', gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))`, gap: roomy ? 8 : 6, listStyle: 'none' }}>
    {slots.map(({ round, symbol, name, now, ink, who }) => {
      const color = inkOf(ink);
      return (
        <li key={round} style={{ minWidth: 0, height: 96, padding: roomy ? '10px 12px' : '10px 6px', borderRadius: 20, border: `2px solid ${now ? color : symbol ? soft(color, 55) : tint('white', 12)}`, background: symbol ? soft(color, 15) : tint('white', 2.5), boxShadow: now ? `0 0 18px ${soft(color, 45)}` : 'none', transition: glide('background, border-color', 0.3) }}>
          <span style={{ display: 'block', ...type(13, 16, 700), color }}>{who}</span>
          <span style={{ display: 'block', marginTop: 7, ...type(roomy ? 23 : 19, 27, 800, -0.02), color: symbol ? C.ink : now ? color : C.ink3 }}>{symbol || round}</span>
          <span style={{ display: 'block', height: 16, ...type(roomy ? 12.5 : 11, 16), color: C.ink3, ...ONE_LINE }}>{(roomy || now) && name}</span>
        </li>
      );
    })}
  </ol>
);

const COLUMNS = { roomy: '80px minmax(0, 1fr) 160px 90px 34px 118px 42px 42px', docked: '80px minmax(0, 1fr) 34px 118px 42px 42px' };
const line = (roomy) => ({ display: 'grid', gridTemplateColumns: COLUMNS[roomy ? 'roomy' : 'docked'], alignItems: 'center', padding: '0 12px' });
const RIGHT = { textAlign: 'right', paddingRight: 10 };

/** Everything still on the board, best first. A click brings a stock into the Huddle. */
function Board({ rows, coach, direction, roomy, onOpen }) {
  const head = { ...type(13, 17, 600), color: C.ink3 };
  return (
    <>
      <div style={{ flex: 'none', ...line(roomy), height: 46, marginTop: 10 }}>
        <h2 style={{ gridColumn: 'span 2', margin: 0, ...type(16.5, 21, 700, -0.01) }}>The board</h2>
        {roomy && <><span style={head}>Lately</span><span style={{ ...head, ...RIGHT }}>Normal day</span></>}
        <span /><span style={{ ...head, ...RIGHT, whiteSpace: 'nowrap' }}>Plan as a Star</span><LikesHead coach={coach} large />
      </div>
      <ul tabIndex={-1} data-scroll="bar" style={{ flex: 1, minHeight: 0, margin: 0, padding: '0 0 18px', overflowY: 'auto', overflowX: 'hidden', listStyle: 'none' }}>
        {rows.map(({ symbol, name, label, read, usual, inDirection, plan, likes, open }) => (
          <li key={symbol}>
            <button type="button" onClick={() => onOpen(symbol)} aria-pressed={open} aria-label={roomy ? commas(label, read, usual && `${usual} on a normal day`) : label} style={{ ...line(roomy), width: '100%', minHeight: 46, border: 0, borderTop: `1px solid ${tint('white', 7)}`, background: open ? soft(C.you, 16) : 'transparent', textAlign: 'left', cursor: 'pointer' }}>
              <span style={type(18, 23, 700)}>{symbol}</span><span style={{ minWidth: 0, ...type(14.5, 19), color: C.ink2, ...ONE_LINE }}>{name}</span>
              {roomy && <><span style={{ ...type(14.5, 19), color: C.ink2, whiteSpace: 'nowrap' }}>{read}</span><span style={{ ...digits(14, 19, 500), ...RIGHT, color: C.ink2 }}>{usual}</span></>}
              <span style={{ display: 'flex', justifyContent: 'center' }}>{inDirection && <DirectionMark id={direction} size={18} />}</span>
              <span style={{ display: 'flex', justifyContent: 'flex-end', paddingRight: RIGHT.paddingRight }}><PlanEnds plan={plan} large /></span><Likes {...likes} large />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const SPLIT = splitAt(50, 8, 0.14);
/** How large the player's coach stands between the two teams; the rival's is a little smaller. */
const figureFor = (width, height) => 20 * Math.round(Math.min(400, width * 0.4, height * 0.49) / 20);

/** One team's seven, from the first pick to the last. */
const Seven = ({ name, side, children }) => (
  <div style={{ position: 'absolute', [side]: 30, top: 26, bottom: 22, width: '40%', display: 'flex', flexDirection: 'column', textAlign: side }}>
    <h2 style={{ margin: 0, ...type(38, 43, 800, -0.03) }}>{name}</h2>
    <ol style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', margin: '8px 0 0', padding: 0, listStyle: 'none' }}>{children}</ol>
  </div>
);
const ON_STAGE = { ...type(25, 31, 800, -0.03), textShadow: `0 2px 14px ${C.shade}` };

/** The draft is done: the two teams that meet this week, and who picked each of the player's. */
function BothTeams({ facts, team, calm }) {
  const box = useRef(null), size = useRoom(box, figureFor), { me, rival, coach, seats } = facts, figure = { alive: true, calm };
  return (
    <div ref={box} style={{ position: 'relative', flex: 1, minHeight: 0, overflow: 'hidden' }}>
      <Ground {...SPLIT} />
      {size && <><Figure {...figure} coach={coach.id} size={size} mood="celebrating" style={{ position: 'absolute', left: '15%', top: '17%' }} /><Figure {...figure} coach={rival.coach} owner="rival" size={Math.round(size * 0.86)} style={{ position: 'absolute', right: '13%', top: '27%' }} /></>}
      <Seven name={me.name} side="left">
        {team.map(({ symbol, who, byYou }) => <li key={symbol} style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ flex: 'none', width: 88, ...ON_STAGE }}>{symbol}</span><span style={{ flex: 'none', height: 24, padding: '0 10px', borderRadius: 12, background: tint('bg-dashboard', 76), color: byYou ? C.you : C.teal, ...type(12.5, 24, 700), whiteSpace: 'nowrap' }}>{who}</span></li>)}
      </Seven>
      <Seven name={rival.name} side="right">{facts.drafted(seats.rival).map((symbol) => <li key={symbol} style={ON_STAGE}>{symbol}</li>)}</Seven>
    </div>
  );
}

/**
 * @param {Object} on what the player can do here: draft, open, see, write, finish, done, and back to what the team wants
 * @param {Object} onPage what can be done on a stock's page (../FlagshipGame.jsx)
 */
export default function Draft({ facts, ui, calm, roomy, on, onPage, more }) {
  const { full, mine, seconds, head, count, slots, round, wants, rows, team, finish } = draftModel(facts, ui, BOARD), talk = draftTalk(facts, ui), { about, title, line: words, ink, scene, moods, symbol } = talk;
  const coach = facts.coach.id, { page } = ui, looks = about === 'stock', board = useRef(null), turn = mine && facts.state.picks.length, seen = useRef(turn);
  // when the turn changes the best of what is left stands on top again
  useEffect(() => { if (seen.current !== turn) { seen.current = turn; board.current?.querySelector('[data-scroll]')?.scrollTo?.({ top: 0, behavior: calm ? 'auto' : 'smooth' }); } }, [turn, calm]);

  const foot = full ? <Button onPress={on.done}>Go to your match</Button> : <Button kind="plain" onPress={on.finish} disabled={finish.off}>{finish.text}</Button>;
  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape' && looks && !page) on.back(); }} style={{ flex: 1, minHeight: 0, display: 'flex' }}>
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <Head title={`${facts.group.name} draft`} count={count} round={full ? null : round} />
        {full ? <BothTeams facts={facts} team={team} calm={calm} /> : (
          <>
            <Slots slots={slots} roomy={roomy} />
            <div ref={board} style={{ position: 'relative', flex: 1, minHeight: 0 }}>
              <div style={{ ...COLUMN, height: '100%', display: 'flex', flexDirection: 'column', ...(page && AWAY) }}><Board rows={rows} coach={coach} direction={facts.loadout.direction} roomy={roomy} onOpen={on.open} /></div>
              {page && <Page facts={facts} ui={ui} on={onPage} roomy={roomy} calm={calm} more={more} />}
            </div>
          </>
        )}
      </main>
      <Dock topic={`${about}:${symbol ?? ''}`} side={mine && looks && <PickClock seconds={seconds} size={44} />} foot={foot}>
        {/* whose turn it is, and the stock the player looks at: each is said when it is another one, whatever the other says */}
        <span role="status" style={HIDDEN}>{mine || full ? `${head.title}. ${head.line}` : ''}</span>
        <span role="status" style={HIDDEN}>{looks ? (facts.state.writing[symbol] ? 'They are writing a plan.' : title) : ''}</span>
        <Scene scene={scene} coach={coach} moods={moods} calm={calm} docked onSee={talk.see ? () => on.see(symbol) : null} />
        {looks && <CloseButton onPress={on.back} label="Back to what they want" style={{ position: 'absolute', right: 4, top: 2 }} />}
        <Headline title={title} line={words} ink={inkOf(ink)} />
        {about === 'wants' ? <Wants wants={wants} coach={coach} calm={calm} docked on={on} style={{ marginTop: 18 }} /> : <Bubbles shadow={talk.shadow} coach={talk.coach} />}
        {looks && (
          <>
            {talk.plan && <div style={{ margin: '13px 4px 0' }}><PlanLine plan={talk.plan} size={15} height={7} gap={12} /></div>}
            {talk.note && <NoteRow note={talk.note} onSee={() => on.see(symbol)} />}
            <AboutActions about={talk} on={{ see: on.see, act: (id) => onPage.act(id, { symbol }) }} />
            {talk.after && <div style={{ marginTop: 10, ...type(13.5, 18), color: C.ink2, textAlign: 'center' }}>{talk.after}</div>}
          </>
        )}
      </Dock>
    </div>
  );
}
