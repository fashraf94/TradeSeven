// src/components/CommandCenter/sections/ConnectionsBox.jsx
//
// Connections — THE BOX: what there is to say about the place in the middle, or about the stop that is open, and what can be done with it.
//   - A STOP says how it is tied to the place, in one sentence, and where that comes from: the source's fact, its name as a link, and the page's day,
//     which stands behind the name because it is the page's and not the fact's.
//   - THE COMPANIES, the smaller ones first. Only those can be pressed: their ticker goes in the box on Plans. The big names are text.
//   - "See the 6 things around it" stands where there are two or more. "Make it my direction" always does.
//   - IT IS READ ALOUD when a stop is opened or closed, and the focus stays where it was. After a step the focus is on its heading, so the words that
//     came with the step are not said twice: what is read aloud is the place's own, and a new one with the next place.
//   - BESIDE THE MAP IT HOLDS ITS ROOM: what it can say about this place and about each of its stops lies under it, unseen, so the map and the box keep
//     the height of the longest whichever is open.
// No effect, timer, listener or observer.

import React from 'react';
import { motion } from 'framer-motion';
import { motionToken } from '../../../theme/motion';
import { CONNECTIONS_COPY as COPY } from '../hub/connectionsCopy';
import { pageDayOf, placeOf, rowsOf, THINGS_TO_WALK } from '../hub/connectionsModel';
import { C, HAIR, HAIR_2, PHONE_TARGET } from '../hub/hubStyle';
import { Label } from '../HubParts';
import { Mark } from './MonitorParts';

const small = () => ({ margin: 0, fontSize: 13, fontWeight: 600, lineHeight: 1.4, color: C.ink3 });
const plain = () => ({ margin: 0, color: C.ink2, fontSize: 13, overflowWrap: 'anywhere' });

/** Something to press. Where the box only holds its room it is the same thing, and nothing to press. */
function Press({ isHeld, onPress, style, children, ...rest }) {
  const look = { appearance: 'none', font: 'inherit', border: 'none', background: 'transparent', color: C.ink, cursor: 'pointer', minHeight: PHONE_TARGET, ...style };
  return isHeld ? <span style={look}>{children}</span> : <button type="button" onClick={onPress} {...rest} style={look}>{children}</button>;
}

/** The sign of a step: a way from one place to the next. */
const WalkSign = () => (
  <svg width={17} height={17} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block', flex: 'none' }}>
    <path d="M2.4 18a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M16.4 6a2.6 2.6 0 1 0 5.2 0a2.6 2.6 0 1 0-5.2 0M7.6 17.4C14 16.5 9 8 16.4 6.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** The heading, the sentence and its source. */
function Words({ place, row, count, isPhone, isHeld }) {
  const Title = isHeld ? 'span' : 'h2';
  const own = isHeld ? null : { tabIndex: -1, 'data-hub-connections-heading': '' };
  const source = row && !isHeld ? { href: row.url, target: '_blank', rel: 'noopener noreferrer' } : null;
  const Name = isHeld ? 'span' : 'a';
  return (
    <>
      {row ? <p style={{ ...small(), lineHeight: 1.5 }}>{COPY.groups[row.group]}</p> : null}
      <Title {...own} style={{ display: 'block', margin: 0, fontSize: isPhone ? 19 : 20, fontWeight: 700, lineHeight: 1.25, letterSpacing: '-0.01em', color: C.ink, overflowWrap: 'anywhere', outline: 'none' }}>{place.name}</Title>
      <p style={{ margin: '7px 0 0', fontSize: 16, lineHeight: 1.42, color: C.ink, textWrap: 'pretty', overflowWrap: 'anywhere' }}>{row ? row.say : COPY.tied(count, place.name)}</p>
      {row ? (
        <p style={{ ...plain(), display: 'grid', gridTemplateColumns: '18px minmax(0, 1fr)', gap: 8, marginTop: 10, lineHeight: 1.4 }}>
          <Mark name="check" size={18} weight={2.2} style={{ marginTop: 1, color: C.teal }} />
          <span>{row.fact} <Name {...source} style={{ color: C.teal, textDecoration: 'underline', textUnderlineOffset: 2 }}>{row.source}</Name>, {pageDayOf(row.day)}</span>
        </p>
      ) : null}
    </>
  );
}

/** A company's name, with its ticker where that is not its name. */
const Called = ({ name, symbol }) => (
  <span style={{ display: 'block', fontSize: 14, fontWeight: 600, lineHeight: 1.3 }}>
    {name}{name === symbol ? null : <span style={{ marginLeft: 6, fontSize: 12, fontWeight: 500, color: C.ink3 }}>{symbol}</span>}
  </span>
);

/** As many beside each other as there is room for, when the box stands under the map; one under another otherwise. */
const besideEachOther = ({ isBeside, isPhone }) => (isBeside || isPhone ? 'minmax(0, 1fr)' : 'repeat(auto-fit, minmax(200px, 1fr))');

function Companies({ place: { smaller, big }, form, onCompany, isHeld }) {
  if (smaller.length === 0 && big.length === 0) return null;
  const names = big.map(({ name }) => name);
  const words = COPY.companies;
  return (
    <div style={{ marginTop: 12, paddingTop: 9, borderTop: `1px solid ${HAIR}` }}>
      <p role={isHeld ? undefined : 'heading'} aria-level={isHeld ? undefined : 3} style={{ ...small(), marginBottom: 2 }}>{smaller.length > 0 ? words.smaller : words.onlyBig}</p>
      {smaller.length > 0 ? (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: besideEachOther(form), gap: '0 18px' }}>
          {smaller.map((company) => (
            <li key={company.symbol} style={{ minWidth: 0 }}>
              <Press
                isHeld={isHeld} onPress={() => onCompany(company)} data-hub-connections-company={company.symbol}
                style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 16px', alignItems: 'center', width: 'calc(100% + 16px)', margin: '0 -8px', padding: '5px 8px', borderRadius: 9, textAlign: 'left', overflowWrap: 'anywhere' }}
              >
                <span style={{ display: 'block', minWidth: 0 }}>
                  <Called {...company} />
                  <span style={{ display: 'block', fontSize: 13, lineHeight: 1.3, color: C.ink2 }}>{company.does}</span>
                </span>
                <Mark name="on" size={16} weight={2.2} style={{ color: C.ink3 }} />
              </Press>
            </li>
          ))}
        </ul>
      ) : null}
      {names.length > 0 ? <p style={{ ...plain(), marginTop: 5, lineHeight: 1.45 }}>{smaller.length > 0 ? words.bigNames(names) : names.join(', ')}</p> : null}
    </div>
  );
}

function Acts({ around, form, onWalk, onDirection, isHeld }) {
  const look = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', padding: '9px 16px', borderRadius: 11, border: `1px solid ${HAIR_2}`, textAlign: 'center' };
  return (
    <div style={{ display: 'grid', gridTemplateColumns: besideEachOther(form), gap: 8, marginTop: 'auto', paddingTop: 12 }}>
      {around >= THINGS_TO_WALK ? (
        <Press isHeld={isHeld} onPress={onWalk} data-hub-connections-walk="" style={{ ...look, background: C.teal, borderColor: C.teal, color: C.bg }}>
          <WalkSign /><Label size={14} weight={600} style={{ lineHeight: 1.25 }}>{COPY.around(around)}</Label>
        </Press>
      ) : null}
      <Press isHeld={isHeld} onPress={onDirection} data-hub-connections-direction="" style={look}><Label size={14} weight={600} style={{ lineHeight: 1.25 }}>{COPY.direction}</Label></Press>
    </div>
  );
}

const rise = (reducedMotion) => ({ initial: reducedMotion ? false : { opacity: 0, y: 7 }, animate: { opacity: 1, y: 0 } });
const column = { display: 'flex', flexDirection: 'column', minWidth: 0 };

/**
 * @param {object[]} p.places   the data's places
 * @param {object} p.place      the one in the middle, and `rows` its rows
 * @param {object|null} p.row   the stop that is open, as its row
 * @param {object} p.form       connectionsSlots.js formOf
 * @param {function} p.onBack   close the stop, on a phone
 * @param {function} p.onWalk   on to the open stop
 * @param {function} p.onDirection  a place taken as the player's direction
 * @param {function} p.onCompany    a smaller company taken
 */
export default function ConnectionsBox({ places, place, rows, row, form, onBack, onWalk, onDirection, onCompany, reducedMotion }) {
  const { isBeside, isPhone } = form;
  const edge = `1px solid ${HAIR_2}`;
  const inside = { ...column, gridArea: '1 / 1', padding: isPhone ? '13px 16px 16px' : isBeside ? 16 : '16px 18px 18px', ...(isBeside ? { paddingInline: 18 } : null) };
  /** What the box says with this stop open, or with none: as it stands there, or only to hold its room. */
  const partsOf = (one, isHeld) => {
    const about = one ? placeOf(places, one.to) : place;
    return {
      words: <Words place={about} row={one} count={rows.length} isPhone={isPhone} isHeld={isHeld} />,
      rest: (
        <>
          <Companies place={about} form={form} onCompany={onCompany} isHeld={isHeld} />
          <Acts around={one ? rowsOf(places, one.to).length : 0} form={form} onWalk={onWalk} onDirection={() => onDirection(about)} isHeld={isHeld} />
        </>
      ),
    };
  };
  const now = partsOf(row, false);
  const said = row?.to ?? '';
  const comes = motionToken('smooth', { reducedMotion });
  return (
    <div data-hub-connections-box={said || place.id} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', minWidth: 0, background: C.raised, ...(isBeside ? { borderLeft: edge } : { borderTop: edge }) }}>
      <div style={inside}>
        {isPhone && row ? (
          <Press onPress={onBack} data-hub-connections-back="" style={{ display: 'inline-flex', alignItems: 'center', alignSelf: 'flex-start', gap: 4, margin: '-8px 0 0 -4px', padding: '0 6px 0 0', color: C.teal }}>
            <Mark name="back" size={16} weight={2.2} /><Label size={14} weight={600}>{COPY.back(place.name)}</Label>
          </Press>
        ) : null}
        <div key={place.id} aria-live="polite" aria-atomic="true" data-hub-connections-said=""><motion.div key={said} {...rise(reducedMotion)} transition={comes}>{now.words}</motion.div></div>
        <motion.div key={`${place.id} ${said}`} {...rise(reducedMotion)} transition={comes} style={{ ...column, flex: '1 0 auto' }}>{now.rest}</motion.div>
      </div>
      {isBeside ? [null, ...rows].map((one) => {
        const held = partsOf(one, true);
        return <div key={one?.to ?? ''} aria-hidden="true" data-hub-connections-holds="" style={{ ...inside, visibility: 'hidden', pointerEvents: 'none' }}><div>{held.words}</div><div style={{ ...column, flex: '1 0 auto' }}>{held.rest}</div></div>;
      }) : null}
    </div>
  );
}
