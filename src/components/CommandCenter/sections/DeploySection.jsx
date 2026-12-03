// src/components/CommandCenter/sections/DeploySection.jsx
//
// Command Center hub — the Deploy card on the desktop, tablet and stacked
// compositions (the design's DeploySection, ff-side.jsx; spec V1.2 §3.1,
// §5.5). Slice S1 laid it down: "Send Shadow into a game", the shipped hold
// control disabled with no onComplete, and the spec's pointer and keyboard
// helper lines. Slice S2a renders every display state of hub/deployDisplay.js:
// the state's line with its one action, and the freshness note under it. In
// production the selector reads S2a's unresolved inputs as "Checking
// eligibility…"; S3 and S2b supply real ones.
//
// Every action goes through `onAction(kind)`; with no handler (S2a wires none)
// each renders disabled. A read's Retry and an attempt's Retry are different
// kinds, so wiring one can never start the other.
//
// Slice S3 (founder ruling R-S3-1): the phone's strip clamps its lines, so the
// same line and note render on the phone's Loadout tab too (PhoneDeployCard),
// without a hold — the strip keeps the phone's one hold.
//
// The state line is not a second live region: the stage's status line is the
// hub's one (spec §10).

import React, { use } from 'react';
import { deployDisplay } from '../hub/deployDisplay';
import { HUB_COPY as COPY, PORTFOLIO_HUB_COPY as BOOK } from '../hub/hubCopy';
import { C, tint } from '../hub/hubStyle';
import { Card, HubLink, Icon, Section } from '../HubParts';
import HubHold from './HubHold';
// Build A2 (board 2): with per-game loadouts and the armory on, the Deploy card's line is what the next BaggerBomb
// deploy carries — the set's still, its book and the count — with its door to the BaggerBomb card. Literal ternaries at
// today's elements, so flag-off folds to them.
import { AGENT_FORM_ARMORY_ENABLED } from '../../../config/agentFormFlags';
import { PER_GAME_LOADOUT_ENABLED } from '../../../config/perGameLoadoutFlags';
import { DeployLoadoutLine } from '../LoadoutCards';
// The portfolio hub's slice 4 (Amendment D PH-50): in the book layout the card's title names the agent, by the band's rule, from the hub's
// own agent read as the loadout scope holds it (the same read the band's name is from). A literal ternary on the switch at the title, so
// with it off the title is today's. (Not HubAgentForm.jsx's context: importing that module here would move it in the hub chunk.) The loadout
// scope is read only while per-game loadouts are on, as Armory.jsx reads it, so their kill switch (build A2) ships nothing of it here; with
// them off the hub's own name is not read. Since Amendment J PH-107 the view's agent.name comes first (the book read's own view), then
// the hub's own agent read, then "your agent".
import { COMMAND_CENTER_PORTFOLIO_HUB_ENABLED } from '../../../config/commandCenterPortfolioFlags';
import { HubBookReadContext } from '../hub/hubBookRead';
import { HUB_LAYOUTS } from '../hub/hubLayout';
import { bandAgentNameFor } from '../hub/bandModel';
import { PerGameLoadoutContext } from '../hub/perGameLoadoutContext';

const LINE_ICON_COLOR = { lock: C.ink3, info: C.copper, check: C.pos };

function ActionLink({ action, onAction }) {
  if (!action) return null;
  return (
    <>
      <span>{COPY.sep}</span>
      <HubLink onPress={onAction ? () => onAction(action.kind) : undefined}>{action.label}</HubLink>
    </>
  );
}

/** The state's line with its one action, and the freshness note under it: the card's full words. */
function DeployLines({ display, onAction }) {
  const line = display.cardLine;
  const note = display.cardNote;
  return (
    <>
      {line && (
        <div data-hub-deploy-line="" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginTop: 10, fontSize: 12.5, color: C.ink2, lineHeight: 1.45 }}>
          {line.icon ? (
            <span style={{ color: LINE_ICON_COLOR[line.icon], display: 'flex', marginTop: 2 }}><Icon name={line.icon} size={14} /></span>
          ) : (
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: display.dot === 'blue-action' ? C.blue : C.ink2, marginTop: 5, flexShrink: 0 }} />
          )}
          <span>
            {line.text}
            <ActionLink action={line.action} onAction={onAction} />
            {/* Founder ruling Q-S2b-4: a refusal no ceremony shows is acknowledged here, beside its own action. */}
            <ActionLink action={line.dismiss ?? null} onAction={onAction} />
          </span>
        </div>
      )}
      {note && (
        <div data-hub-deploy-note="" style={{ marginTop: 6, paddingLeft: 22, fontSize: 12.5, color: C.ink2, lineHeight: 1.45 }}>
          {note.text}
          <ActionLink action={note.action} onAction={onAction} />
        </div>
      )}
    </>
  );
}

/**
 * Slice S6 (ruling R-S6-5; design note point 3): `idea` is the section hub/researchView.js deployingWithOf builds — the newest
 * version's recorded statement and the Loadout card's own name count — or null, and then no line is drawn. The server decides
 * what a battle carries; this line is shown only for the carriage rule's common case. A long statement wraps and is clamped to
 * three lines for the card's sake; the whole text is in the DOM and in the line's title.
 */
function DeployingWith({ idea, displayState }) {
  // The line names what the NEXT deploy carries, so it is drawn where a deploy can be started — not beside a running, refused,
  // blocked or still-checking state, where it would name a version the battle in hand never froze (review H-5).
  if (!idea || (displayState !== 'ready' && displayState !== 'ready_stale')) return null;
  const text = COPY.deploy.deployingWith(idea.statement, COPY.loadout.names(idea.count));
  return (
    <div
      data-hub-deploying-with=""
      title={text}
      style={{ fontSize: 12.5, color: C.ink2, marginTop: 6, lineHeight: 1.5, overflowWrap: 'anywhere', display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 3, overflow: 'hidden' }}
    >
      {text}
    </div>
  );
}

/**
 * The phone's Deploy card, on the Loadout tab (slice S3, founder ruling
 * R-S3-1): the strip clamps its two lines, so the full words live here — the
 * state's words, or its line when it has one, and the freshness note, each with
 * its one action. The hold stays on the strip; this card has none. The strip's
 * status button opens this tab.
 */
/**
 * Huddle S1 (Huddle spec Amendment C V1.2 §C15; Command Center spec V1.2 Amendment D §D8): the one reconfirm line and its
 * door, only while an archetype in play has no confirmation (Amendment E §E1: the status answer's plan.reconfirm, the server's
 * own acceptance predicate). A pure derivation (hub/huddleView.js needsReconfirmOf) from the reader the hub already has: the
 * card makes no call, and the line never blocks or delays a deploy.
 */
function ReconfirmLine({ reconfirm }) {
  if (!reconfirm) return null;
  return (
    <div data-hub-huddle-reconfirm="" style={{ marginTop: 10, fontSize: 12.5, color: C.ink2, lineHeight: 1.45 }}>
      <span>{COPY.huddle.deployReconfirm}</span>
      <span>{COPY.sep}</span>
      <HubLink onPress={reconfirm.onReconfirm}>{COPY.huddle.deployReconfirmDoor}</HubLink>
    </div>
  );
}

export function PhoneDeployCard({ deploy, onAction, onOpenBoard, idea = null, reconfirm = null }) {
  const display = deployDisplay(deploy);
  return (
    <Section label={COPY.deploy.label} data-hub-section="deploy">
      <Card data-hub-deploy={display.displayState} data-hub-deploy-card="phone" style={{ background: C.surface, paddingTop: 6 }}>
        {PER_GAME_LOADOUT_ENABLED && AGENT_FORM_ARMORY_ENABLED ? (
          <>
            <DeployLoadoutLine />
            <DeployingWith idea={idea} displayState={display.displayState} />
          </>
        ) : <DeployingWith idea={idea} displayState={display.displayState} />}
        <DeployLines
          display={display.cardLine ? display : { ...display, cardLine: { icon: null, text: display.status, action: null } }}
          onAction={onAction}
        />
        <ReconfirmLine reconfirm={reconfirm} />
        {onOpenBoard && (
          <div data-hub-scouting-entry="" style={{ marginTop: 10, fontSize: 12.5, lineHeight: 1.45 }}>
            <HubLink onPress={onOpenBoard}>{COPY.deploy.scoutingBoard}</HubLink>
          </div>
        )}
      </Card>
    </Section>
  );
}

/**
 * Slice S2b: `holdWiring` / `holding` are the deploy provider's wiring for the card's control (hub/useHubDeploy.js);
 * `onOpenBoard` opens the Scouting Board, "See what it's eyeing" (ruling R-S2b-7), when the board is on.
 */
export default function DeploySection({ deploy, loadoutLine, onDeploy, onOpenLoadout, onAction, holdWiring = null, holding = null, onOpenBoard, idea = null, reconfirm = null }) {
  const display = deployDisplay(deploy);
  const tinted = display.displayState === 'ready' || display.displayState === 'ready_stale';
  return (
    <Section label={COPY.deploy.label} data-hub-section="deploy">
      <Card
        accent={tinted ? 'blue-action' : null}
        data-hub-deploy={display.displayState}
        style={{ background: tinted ? `linear-gradient(135deg, ${tint('blue-action', 0.1)}, ${C.surface} 70%)` : C.surface }}
      >
        <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{COMMAND_CENTER_PORTFOLIO_HUB_ENABLED && use(HubBookReadContext)?.layout === HUB_LAYOUTS.BOOK ? BOOK.named.deployTitle(bandAgentNameFor(use(HubBookReadContext)?.read?.book, PER_GAME_LOADOUT_ENABLED ? use(PerGameLoadoutContext)?.agent?.name : null) ?? BOOK.named.agentFallback) : COPY.deploy.title}</div>
        {PER_GAME_LOADOUT_ENABLED && AGENT_FORM_ARMORY_ENABLED ? <DeployLoadoutLine onOpen={onOpenLoadout} /> : (
        <div style={{ fontSize: 12.5, color: C.ink2, marginTop: 4, lineHeight: 1.5 }}>
          <span>{loadoutLine}</span>
          <span>{COPY.sep}</span>
          <HubLink onPress={onOpenLoadout}>{COPY.deploy.loadoutLink}</HubLink>
        </div>
        )}
        <DeployingWith idea={idea} displayState={display.displayState} />
        <div style={{ marginTop: 14 }}>
          <HubHold full canStart={display.canStart} label={display.cardHoldLabel} onDeploy={onDeploy} wiring={holdWiring} holding={holding} />
        </div>
        <DeployLines display={display} onAction={onAction} />
        <ReconfirmLine reconfirm={reconfirm} />
        {onOpenBoard && (
          <div data-hub-scouting-entry="" style={{ marginTop: 10, fontSize: 12.5, lineHeight: 1.45 }}>
            <HubLink onPress={onOpenBoard}>{COPY.deploy.scoutingBoard}</HubLink>
          </div>
        )}
        <div data-hub-hold-help="" style={{ marginTop: 10, fontSize: 12.5, color: tinted ? C.ink2 : C.ink3, lineHeight: 1.45 }}>
          <div>{COPY.deploy.pointerHelp}</div>
          <div>{COPY.deploy.keyboardHelp}</div>
        </div>
      </Card>
    </Section>
  );
}
