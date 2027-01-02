// src/components/Flagship/LoadoutPage.jsx
//
// BEFORE THE DRAFT: who meets whom this week, and what the player brings to
// it. Shadow always comes along; the coach and the direction are the player's
// to change.

import React from 'react';
import { C, WAITS, digits, tint, type, wash } from './gameStyle';
import { Button, Choices } from './parts/Buttons';
import { DirectionMark, Tile } from './parts/Direction';
import { Figure } from './parts/Figure';
import { useLowScreen } from './parts/useMedia';
import { firstPage } from './model/loadoutModel';

/** Everything that has a size: on a tall screen, on one that also offers a choice of weeks, and on a low one. */
const TALL = { poster: 300, name: [34, 36], mine: [244, -44, 44], theirs: [198, -18, 60], gap: 20, card: 194, art: 92, shadow: 138, coach: 108, tile: 62 };
const TALL_WITH_WEEKS = { ...TALL, poster: 246, mine: [204, -36, 38], theirs: [168, -14, 50] };
const LOW = { poster: 222, name: [27, 29], mine: [166, -24, 32], theirs: [138, -8, 44], gap: 12, card: 162, art: 62, shadow: 104, coach: 80, tile: 46 };

/** The match of the week: the player's side on top, the rival's below, and the seam between them. */
function Poster({ facts, page, at, calm }) {
  const { me, rival } = page, title = type(...at.name, 800, -0.035), under = { marginTop: 3, ...type(13.5, 18) };
  const agent = ([size, x, y], edge, from) => ({ size, style: { position: 'absolute', [edge]: x, [from]: y } });
  return (
    <section aria-label={`${me.name} against ${rival.name}`} style={{ position: 'relative', flex: `1 0 ${at.poster}px`, marginTop: 12, borderRadius: 28, overflow: 'hidden', background: `linear-gradient(156deg, ${C.mine} 0%, ${C.mineMid} 30%, ${C.mineDeep} 49.6%, ${C.seamTop} 49.8%, ${C.seamEnd} 50.2%, ${C.theirsDeep} 50.4%, ${C.theirsMid} 74%, ${C.theirs} 100%)` }}>
      <Figure coach={facts.rival.coach} owner="rival" alive calm={calm} {...agent(at.theirs, 'right', 'bottom')} />
      <Figure coach={facts.coach.id} alive calm={calm} {...agent(at.mine, 'left', 'top')} />
      <div style={{ position: 'absolute', inset: '18px 20px auto', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
        <div><h1 style={{ margin: 0, ...title }}>{me.name}</h1><div style={{ ...under, color: C.mineInk }}>{me.who}</div></div>
        <span style={{ ...digits(15, 30), color: C.teal }}>{me.record}</span>
      </div>
      <div style={{ position: 'absolute', inset: 'auto 20px 16px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
        <span style={{ ...digits(15, 24), color: C.theirsInk }}>{rival.record}</span>
        <div style={{ textAlign: 'right' }}><div style={title}>{rival.name}</div><div style={{ ...under, color: C.theirsInk }}>{rival.who}</div></div>
      </div>
    </section>
  );
}

const TONES = { shadow: { name: 'teal', ink: C.shadow }, coach: { name: 'gold', ink: C.coach }, direction: { name: 'purple', ink: C.you } };

/** One of the three things the player brings. The two that can change are buttons. */
function Part({ tone, kind, title, art, foot, at, onPress }) {
  const { name, ink } = TONES[tone], Box = onPress ? 'button' : 'div', press = onPress ? { type: 'button', onClick: onPress, 'aria-label': `${kind}: ${title}. Change it` } : null;
  return (
    <Box {...press} style={{ minWidth: 0, height: at.card, padding: '0 6px 10px', borderRadius: 20, border: `1.5px solid ${onPress ? tint(name, 42) : tint('white', 9)}`, background: `linear-gradient(180deg, ${wash(name, 15)} 0%, ${C.card} 62%)`, color: C.ink, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', cursor: onPress ? 'pointer' : undefined, overflow: 'hidden' }}>
      <span style={{ flex: 'none', height: at.art, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{art}</span>
      <span style={{ ...type(12, 15, 600), color: ink }}>{kind}</span>
      <span style={{ marginTop: 2, ...type(14, 17, 700) }}>{title}</span>
      {onPress ? <span style={{ marginTop: 'auto', height: 30, padding: '0 14px', borderRadius: 15, background: tint(name, 20), color: ink, ...type(13, 30, 700) }}>Change</span> : <span style={{ marginTop: 'auto', ...type(12.5, 30), color: C.ink2 }}>{foot}</span>}
    </Box>
  );
}

/**
 * @param {Object|null} [o.weeks] the choice of weeks, when there is one (./FlagshipGame.jsx)
 * @param {{ edit: Function, enter: Function }} o.on
 */
export default function LoadoutPage({ facts, weeks = null, calm = false, on }) {
  const page = firstPage(facts), at = useLowScreen() ? LOW : weeks ? TALL_WITH_WEEKS : TALL, small = { ...type(12.5, 16), color: C.ink2 };
  return (
    <>
      <div data-scroll style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '10px 16px 0' }}>
        <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column' }}>
          {weeks && <Choices label="Which week" {...weeks} height={44} style={{ flex: 'none', marginBottom: 10 }} />}
          <div style={{ flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 40, padding: '0 4px' }}>
            <div><div style={type(17, 21, 700)}>{page.week}</div><div style={small}>{page.group}</div></div>
            <div style={{ textAlign: 'right' }}><div style={digits(15, 21)}>{page.time}</div><div style={small}>{page.when}</div></div>
          </div>
          <Poster facts={facts} page={page} at={at} calm={calm} />
          <div style={{ flex: 'none', marginTop: at.gap, padding: '0 4px' }}><h2 style={{ margin: 0, ...type(19, 24, 700, -0.02) }}>Your loadout</h2><div style={{ marginTop: 1, ...type(13.5, 18), color: C.ink2 }}>{page.opens}</div></div>
          <div style={{ flex: 'none', display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, marginTop: 12 }}>
            <Part tone="shadow" kind="Scout" title="Shadow" foot={page.studied} at={at} art={<Figure size={at.shadow} alive calm={calm} />} />
            <Part tone="coach" kind="Coach" title={page.coach} at={at} onPress={() => on.edit('coach')} art={<Figure coach={facts.coach.id} size={at.coach} alive calm={calm} />} />
            <Part tone="direction" kind="Direction" title={page.direction} at={at} onPress={() => on.edit('direction')} art={<Tile size={at.tile} glow><DirectionMark id={facts.loadout.direction} size={at.tile * 0.54} style={{ color: C.ink }} /></Tile>} />
          </div>
        </div>
      </div>
      <div style={{ flex: 'none', padding: `${at.gap - 4}px 16px 16px` }}><Button onPress={on.enter} disabled={page.enter.off} style={page.enter.off ? WAITS : undefined}>{page.enter.text}</Button></div>
    </>
  );
}
