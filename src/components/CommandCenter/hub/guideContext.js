// src/components/CommandCenter/hub/guideContext.js
//
// The onboarding guide's scope: what this visit knows of it, and its two marks. Provided by GuideScope.jsx, which stays as long as the hub
// does, so another of the hub's tabs loses nothing of it; null where the guide is not. `useGuide` puts beside it what every part of the
// guide says: what the research agent is called, and the archetype the player has. Both come from the hub's own reads.

import { createContext, use } from 'react';
import { HubAgentFormContext } from '../HubAgentForm';
import { archetypeNowOf } from './guideModel';
import { agentCalled } from './guideCopy';
import { bandAgentNameOf } from './bandModel';
import { PerGameLoadoutContext } from './perGameLoadoutContext';

export const GuideContext = /* @__PURE__ */ createContext(null);

/**
 * @returns {null|{ marks: object, mark: Function, visit: object, change: Function,
 *                  named: string|null, agent: { first: string, inside: string }, archetype: { codeId: string, name: string }|null }}
 */
export function useGuide() {
  const guide = use(GuideContext);
  const named = bandAgentNameOf(use(HubAgentFormContext));
  const record = use(PerGameLoadoutContext)?.agent ?? null;
  if (guide === null) return null;
  return { ...guide, named, agent: agentCalled(named), archetype: archetypeNowOf(record, guide.visit.saved) };
}
