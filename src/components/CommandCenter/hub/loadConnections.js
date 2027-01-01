// src/components/CommandCenter/hub/loadConnections.js
//
// Connections — the one import() of the tab's screens, with their words and their data: the hub graph's THIRD load-time edge (the plan thread's page
// of Dec 30, 2026, section 5), beside the agent form's engine and the Shared Research sheet's body (hub/loadSharedResearch.js, whose pattern this is).
// They stay out of the hub's own part and are asked for when a player first opens the tab. The promise is kept, so they are asked for once; it is let
// go of on a failure, so Try again asks afresh.

let pending = null;

export function loadConnections() {
  if (!pending) pending = import('../sections/Connections.jsx').catch((error) => { pending = null; throw error; });
  return pending;
}
