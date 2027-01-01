// src/components/CommandCenter/hub/hubCopy.js
//
// Command Center hub — every user-visible string the hub renders (spec V1.2
// §2: "copy in hub/hubCopy.js"; §11.3: all strings centralized). It travels in
// the lazy hub chunk, never the main one. The gate's few strings stay in
// ../hubGateCopy.js, which ships in the main chunk; together the two tables
// hold every string of the hub, and hubCopy.guard.test.js checks both.
//
// Slice S1 (the approved shell). The words follow the design of record
// (docs/design/20261012_COMMAND_CENTER_FLOWING_FILAMENT_MOCKUP.html) except
// where the spec replaces them, and every replacement is the spec's own text:
//   - Partnership's reserved line (§8.3), exactly;
//   - the hold helper lines (§5.5), exactly — the shipped hold is 1,300 ms;
//   - Games' and the strip's initial lines (§3): "Checking your games",
//     "Checking eligibility…";
//   - the activity heading (§8.2), exactly;
//   - the career caption (§7), exactly.
// One replacement is the build's, not the spec's: the confirmed Deploy line
// says the game appears "in Games", not the design's "above", because the
// tablet and stacked compositions put Deploy above Games (S1 review L1-6).
//
// Slice S2a (the deploy vocabulary, spec §3, §3.1, §5.2) adds the words of
// every eligibility and attempt display state. The spec's own: "Switching
// account…", "Create your agent first", "Eligibility unavailable" + Retry,
// "Ready to deploy · as of {time}", "Finishing deployment", "Deployed",
// "Battle confirmed", "Already running" + Open game, "Couldn't confirm the
// deploy", "Sign in required". Two are the shipped ceremony's
// (CeremonyError.jsx), so the hub and the overlay say the same thing: the
// refusal's eyebrow (since S2b "Deployment refused", below) and "Couldn't
// confirm the deploy". The build's own,
// where the spec names a state but no words: the agent's loading state says
// "Checking eligibility…" like the poll's (eligibility cannot be known
// before the agent, and one line avoids a flicker of two), its error "Agent
// unavailable" + Retry, a block with no reason (concurrency off, whose
// helper gives none) "Unavailable", the cooldown "Next deploy at {time}",
// the in-flight control labels, "Verifying deployment…", "Check
// deployment", "Enter battle", and the as-of and refresh notes.
// Slice S3 (the readers) adds the founder's strip words for the review-due
// refusal, "Deployment refused" (ruling R-S3-1). Slice S2b (founder ruling
// Q-S2b-2) makes it every definitive refusal's word, here and in the
// ceremony's eyebrow (CeremonyError.jsx), and adds the closed ceremony's
// "Dismiss" (Q-S2b-4).
//
// Slice S5 (the owner's loadout and the retained entry points, rulings
// R-S5-1 … R-S5-7) adds the Loadout panel's states and labels, the shipped
// watchlist sheet's words (the shells' own, EquipStation.jsx), the Forge doors'
// names and "Report a bug". Two labels are the idea-first design note's
// (docs/design/20261016_DESIGN_NOTE_IDEA_FIRST_FORGE.md): "Universe · N names"
// and "Plain watchlist · no idea yet" — shown only to a player known to be
// admitted to idea records (founder ruling Q-S5-4a; S5 passes "unknown", so
// today everyone reads the neutral "N names"). The spec's "Create your agent first"
// (§3) is reused for resolved absence of the agent. The panel never states an
// idea's wording or status (that needs the gated idea reader, slice S6) and
// says nothing about what the agent does with ideas.
// No string claims learning, improvement, intelligence or an earned tier,
// counts anything the hub does not hold, or says "since your last visit"
// (§8.2, §11.3) — the copy guard pins that.

export const HUB_COPY = Object.freeze({
  /** The hub region's accessible name. */
  regionLabel: 'Command Center',

  /** The separator between two parts of one line. */
  sep: ' · ',

  header: Object.freeze({
    title: 'Command Center',
    /** The eyebrow: today's date in ET, then the player's name when there is one. */
    eyebrow: (dateText, name) => (name ? `${dateText} · ${name}` : dateText),
    /** The phone's account circle. S5 wires it to the profile; in S1 it is disabled. */
    profile: 'Your profile',
    /** S5 (ruling R-S5-7): the bug report opens from here, since the floating button is withheld over the hub. */
    reportBug: 'Report a bug',
    /** S5 (founder ruling Q-S5-1): the phone's menu button, where today's phone shell has its hamburger; it opens App's drawer. */
    menu: 'Open menu',
    /** The same button's label while notifications are unread (the badge is for the eye; this is for the ear). It takes the badge's own text, so the visible "9+" is part of the name (WCAG 2.5.3, Label in Name). */
    menuUnread: (shown) => `Open menu, ${shown} unread notification${Number(shown) === 1 ? '' : 's'}`,
    /** The badge on it: the number, or "<cap>+" above the cap (the shell's own rule; the cap is the header's, not copy). */
    unreadBadge: (n, cap) => (n > cap ? `${cap}+` : String(n)),
  }),

  shadow: Object.freeze({
    name: 'Shadow',
    role: 'your research partner',
    stageLabel: 'Shadow',
    /** The status line's idle words (the design's idle vocabulary). */
    statusIdle: 'Idle · nothing running',
    /** The status line while a hub-started deployment is submitting. */
    statusSubmitting: 'Submitting your deployment',
    /** Slice S2b: a hub hold's own phases on the status line (spec §5.5, phases only; the build's words). */
    statusHolding: 'Holding to deploy',
    /** The shipped control's own word for a committed hold (HoldToDeployButton.jsx). */
    statusLocked: 'Locked in',
    /** The charge beside the line, aria-hidden (spec §5.5: "percentage is visible and aria-hidden"). */
    holdPercent: (n) => `${n}%`,
    /**
     * Slice S7 (ruling R-S7-7; hub/shadowStatus.js): the line's two live-game phrases, for an owned live game with no
     * attempt shown, and the line while the owned live read is not known — it claims nothing then, not even "nothing
     * running". An attempt's own words (verifying, deployed, already running, refused, unconfirmed) are the Deploy
     * card's, COPY.deploy.states, never repeated here.
     */
    statusLiveOne: 'Live game in progress',
    statusLiveMany: (n) => `${n} live games in progress`,
    statusIdleUnknown: 'Idle',
    /** Shadow's image label: what it shows, and the selected area. */
    imageLabel: (state, areaName) => `Shadow — ${state}${areaName ? `; ${areaName} selected` : ''}`,
    states: Object.freeze({ ambient: 'ambient', still: 'still', processing: 'processing' }),
  }),

  areas: Object.freeze({
    tablistLabel: 'Relationship areas',
    /** In the design's order: Partnership · Shared Research · Equipped Archetype. */
    names: Object.freeze(['Partnership', 'Shared Research', 'Equipped Archetype']),
    /** The phone stage's summary-line names. */
    shortNames: Object.freeze(['Partnership', 'Research', 'Loadout']),
    /** A phone summary line's tail, after the bold area name. */
    summaryTail: (status) => ` · ${status}`,
  }),

  phoneTabs: Object.freeze({
    listLabel: 'Command Center sections',
    overview: 'Overview',
    research: 'Research',
    partnership: 'Partnership',
    loadout: 'Loadout',
  }),

  partnership: Object.freeze({
    /** The area control's and the phone stage's summary. */
    summary: 'Not in this release',
    /** The reserved panel, exactly (spec §8.3). */
    reserved: "Partnership isn't part of this release. A preference will only ever stand once you confirm it.",
  }),

  /**
   * Huddle S1 (Huddle spec Amendment C V1.2 §C4, §C8, §C14, §C15; Command Center spec V1.2 Amendment D). Shown only while
   * DRB_HUDDLE_ENABLED is on. Plan status words come from receipts only; durations, clock times and levels render from data
   * (the numeral rule); the plan is never paired with an idea (the pairing fence); no learning claim.
   */
  huddle: Object.freeze({
    /** The chip under Shadow: a state label and a door (C4). */
    chip: (duration) => (duration ? `Huddle · ${duration}` : 'Huddle'),
    chipPreparing: 'Huddle · preparing',
    chipUnavailable: 'Huddle unavailable',
    /** The chip once the plan is answered or expired: its status, never "heard" (review L3-7; C3 keeps "read" for the agent). */
    chipPlan: Object.freeze({ confirmed: 'Huddle · plan confirmed', skipped: 'Huddle · plan skipped', expired: 'Huddle · plan expired' }),
    chipLabel: (state) => `Open your huddle · ${state}`,
    sheetTitle: 'Huddle',
    sheetEyebrow: 'Huddle with Shadow',
    sheetLabel: 'Your morning huddle',
    loading: 'Checking your huddle',
    none: 'No huddle yet today',
    loadError: "Couldn't load your huddle",
    /** A record that is not ready yet, or could not be made (the chip opens the sheet for both: C4, C8). */
    preparing: 'Your huddle is still being prepared.',
    unavailable: "This morning's huddle couldn't be prepared. There is no game plan to confirm.",
    listenLabel: 'Listen',
    play: 'Play',
    pause: 'Pause',
    audioUnavailable: 'Audio is not available for this huddle · the transcript is below',
    transcript: 'Transcript',
    beats: Object.freeze({ yesterday: "Yesterday's plan", tape: 'The tape', names: 'Your names', armor: "The armor's take", plan: 'The game plan' }),
    sourcesOf: (labels) => {
      const list = [...new Set((Array.isArray(labels) ? labels : [labels]).filter((l) => typeof l === 'string' && l))];
      return list.length ? `Source: ${list.join('; ')}` : '';
    },
    planTitle: 'The game plan',
    nothingToConfirm: 'Nothing to confirm today: stand pat.',
    instructionNote: 'Lines are instructions your agent reads at its next check. They do not bind what it trades.',
    remove: 'Remove',
    keep: 'Keep',
    levelLabel: (ticker) => `Level for ${ticker}`,
    confirm: 'Confirm',
    skip: 'Skip',
    reconfirm: 'Reconfirm',
    working: 'Working…',
    /** Amendment E §E1: the door shows only when an approach in play has no confirmation — pressing it files one. */
    reconfirmLine: "One of your approaches isn't covered by this plan yet. Reconfirm to file it there too.",
    /** E1's preview, one line per changed item: "For your Diversifier game: Chase CCI above 90.00 becomes Watch CCI". */
    previewLine: (name, games, fromText, toText) => {
      const who = typeof name !== 'string' || !name ? 'For another approach'
        : games > 1 ? `For your ${name} games` : games === 1 ? `For your ${name} game` : `For your ${name}`;
      return `${who}: ${fromText} becomes ${toText}`;
    },
    itemText: (item, labels) => {
      const at = (v) => (typeof v === 'number' ? v.toFixed(2) : '');
      switch (item?.kind) {
        case 'HOLD': return `Hold ${item.ticker}`;
        case 'TRIM': return `Trim ${item.ticker}`;
        case 'WATCH': return `Watch ${item.ticker}`;
        case 'CHASE': return typeof item.level === 'number' ? `Chase ${item.ticker} above ${at(item.level)}` : `Chase ${item.ticker}`;
        case 'FADE': return typeof item.level === 'number' ? `Fade ${item.ticker} above ${at(item.level)}` : `Fade ${item.ticker}`;
        case 'NO_ADDS_BEFORE': return `No adds before ${labels?.[item.eventId] ?? 'the scheduled event'}`;
        case 'NO_SWAPS_TODAY': return 'No swaps today';
        case 'CUT_IF_BELOW': return `Cut ${item.ticker} if it trades below ${at(item.level)}`;
        case 'NO_CHASE_ABOVE': return `Don't chase ${item.ticker} above ${at(item.level)}`;
        case 'NO_ADDS_TO_BEFORE_REPORT': return `No adds to ${item.ticker} before its report`;
        default: return '';
      }
    },
    notices: Object.freeze({
      conflict: 'This plan changed since you opened it. Here is the current version: check it and confirm again.',
      previewed: 'Some items changed to fit the plan rules. This is exactly what would be filed: check it and confirm again.',
      /** E1: only an approach's own rule changed items — nothing of the player's plan was dropped. */
      previewedApproaches: 'Some items change to fit an approach your games run. This is exactly what each will get: check it and confirm again.',
      closed: 'The session has closed: this plan has expired.',
      failed: "Couldn't confirm the plan. Please try again.",
      archetype_unsupported: "This plan can't be filed for your archetype.",
      empty_plan: 'Nothing to confirm today.',
      rendered_too_long: 'This plan is too long to file. Remove a line and confirm again.',
    }),
    /** The plan's own state line (receipts and plan status only). */
    planState: Object.freeze({
      proposed: 'Proposed · not confirmed yet',
      confirmed: (time) => (time ? `Confirmed at ${time}` : 'Confirmed'),
      skipped: 'Skipped for today',
      expired: 'Expired at the close',
      waitingForGame: 'Confirmed · waiting for a game',
    }),
    games: Object.freeze({ ranked: 'Ranked game', casual: 'BaggerBomb game', training: 'Training game', other: 'Game' }),
    /** One game's status, from its receipt (Huddle spec §6.4, A §A4, C §C3, §C7, §C15). */
    battle: Object.freeze({
      filed: "Filed · waiting for your agent's next read",
      firstRead: "Waiting for your agent's first read",
      heard: (time) => `Read by your agent at ${time}`,
      noLongerCurrent: 'No longer current',
      noLongerCurrentSince: (time) => `No longer current since ${time}`,
      retired: 'Retired at the close',
      liveCall: 'Waiting on your cockpit call',
      inactive: 'Waiting for the game to be live',
      retry: 'Waiting to file',
      /** Without its door; " · Reconfirm" is added only while a reconfirm would file (E1: no door that does nothing). */
      staleApproach: 'Confirmed under a different approach',
      otherSession: "Not this session's game",
      newerInstruction: 'Your newer instruction stands',
      unsupported: "Not filed for this game's archetype",
      expired: 'Expired at the close',
    }),
    /** The next action (C6). */
    readyTitle: 'Huddle ready',
    readyWhy: 'Your morning huddle is ready to hear, with a game plan to confirm.',
    open: 'Open huddle',
    /** The Partnership panel (C8; Amendment D §D5): a trading control for one session, never a preference. */
    partnershipHeading: 'Game plan',
    partnershipNote: 'A game plan is a trading instruction for one session. It never stands as a preference.',
    partnershipLoading: 'Checking your game plan',
    partnershipNone: 'No game plan today',
    partnershipError: "Couldn't load your game plans",
    partnershipRetry: 'Retry',
    partnershipAsOf: (time) => `As of ${time} · couldn’t refresh`,
    recentPlans: 'Recent plans',
    historyRow: (day, state) => `${day} · ${state}`,
    historyState: Object.freeze({ confirmed: 'Confirmed', skipped: 'Skipped', expired: 'Expired', proposed: 'Not confirmed', none: 'No plan' }),
    openToday: 'Open today’s huddle',
    /** The Deploy card's line (C15): never blocks or delays a deploy. */
    deployReconfirm: 'Your game plan was confirmed under a different approach.',
    deployReconfirmDoor: 'Reconfirm',
  }),

  research: Object.freeze({
    summaryLoading: 'Checking your research',
    loading: 'Checking your research',
    /** The Forge action: the Forge's Lists area, where the idea is kept (slice S6; the hub writes nothing). */
    openForge: 'Open in the Forge',
    /** The panel's eyebrow, over its content (the design's header row). */
    ideas: 'Ideas',

    // ── Slice S6 (spec §8.1's table, word for word where it quotes) ──────────
    gateOff: "Research records aren't part of this release",
    disabled: "Research records aren't available on this account",
    noList: 'Equip a watchlist in the Forge to see its idea here',
    noIdea: (list) => `No idea yet on ${list}`,
    /** A positive pointer with no matching version: nothing else is picked in its place. */
    pointerUnavailable: (list) => `The saved idea for ${list} isn't available`,
    /** "Couldn't load your idea · Retry": the line, then the Retry link beside it. */
    error: "Couldn't load your idea",
    retry: 'Retry',
    /** After a Retry pressed inside the 30 s wait: when it opens (spec §8.1; no timer, said at the press). */
    retryAt: (time) => `You can try again at ${time}`,
    /** Data kept through a failed refresh, said with its age (same owner and list only). */
    asOf: (time) => `As of ${time} · couldn’t refresh`,
    /** The list's name when none is known yet. */
    thisList: 'your equipped list',
    oneIdea: (list) => `1 idea on ${list}`,
    version: (n) => `Version ${n}`,
    savedOn: (date) => `Saved ${date}`,
    statusSince: (date) => `Status since ${date}`,
    /** The review-due idea's destination (the Forge's Lists area, where its review card lives). */
    reviewInForge: 'Review in the Forge',
    /** The stage's one-line area summary, for the states that have no status word of their own. */
    summary: Object.freeze({
      gateOff: 'Not in this release',
      disabled: 'Not on this account',
      noList: 'No list equipped',
      noIdea: 'No idea yet',
      pointerUnavailable: 'Unavailable',
      error: 'Couldn’t load',
    }),
    /**
     * Design note point 5, the honest line — the founder's four wordings (S6 rulings R-S6-6 and Q-S6-1), chosen per list by what
     * the code shows reaches the agent (hub/researchView.js honestLineKindOf). Exactly these four strings may pair the agent
     * with an idea (hubCopy.guard.test.js).
     */
    honest: Object.freeze({
      thesisIsIdea: "Your agent gives this list's names priority and reads the idea as the list's thesis. It doesn't learn from your ideas or their reviews yet.",
      thesisSaved: "Your agent gives this list's names priority and reads the thesis the list was saved with, not later versions of your idea. It doesn't learn from your ideas or their reviews yet.",
      // Q-S6-1: the list's thesis is longer than the part of it the prompt carries (the first 200 characters).
      thesisCut: "Your agent gives this list's names priority and reads only the start of the thesis the list was saved with, not later versions of your idea. It doesn't learn from your ideas or their reviews yet.",
      noThesis: "Your agent gives this list's names priority. It doesn't read or learn from your ideas yet.",
    }),

    // ── Amendment E V1.1 §5, Part 2: the research door and the Shared Research sheet (the hub's three sheet strings) ──
    workTitle: 'Work an idea',
    workEyebrow: 'Shared Research',
    workLabel: 'Shared Research · work an idea',
    door: Object.freeze({
      work: 'Work an idea',
      /** The open investigation, read once per load and never announced; "finding" for one, as the sheet's own line says it. */
      inProgress: (time, n) => `Research in progress · last update ${time} · ${n} ${n === 1 ? 'finding' : 'findings'}`,
      /** Opened, not yet stepped: no `telemetry.lastTurnAt`. */
      inProgressCount: (n) => `Research in progress · ${n} ${n === 1 ? 'finding' : 'findings'}`,
      continue: 'Continue',
      /** The research read failed: this line and the Retry beside it; the door stays. */
      error: "Couldn't check your research",
      /** The sheet's body failed to load: this line and Try again, which starts a fresh import. */
      loadFailed: "Couldn't open Shared Research",
      tryAgain: 'Try again',
    }),
  }),

  loadout: Object.freeze({
    summaryLoading: 'Checking your loadout',
    loading: 'Checking your loadout',
    archetype: 'Archetype',
    watchlist: 'Watchlist',
    equipped: 'Equipped',
    names: (n) => `${n} name${n === 1 ? '' : 's'}`,
    /** The pickers. S5 wires them; in S1 they are disabled. */
    changeArchetype: 'Change archetype',
    changeWatchlist: 'Change watchlist',
    nextDeploy: 'Changes apply to your next deploy.',
    /** The same line while the loadout is locked in a live game (the design's live variant). */
    nextDeployLocked: 'Locked in battle · changes apply to your next deploy.',
    changeInForge: 'Change in the Forge',
    /** After the Forge link: a game keeps the loadout it was deployed with (spec §2: battle-frozen). */
    neverRewrites: ' — never rewrites a game in progress.',
    /** The strip's and the Deploy card's loadout line while the loadout loads. */
    lineLoading: 'Checking your loadout',
    line: (archetype, watchlist) => `${archetype} · ${watchlist}`,

    // ── S5 (rulings R-S5-1 … R-S5-4): the owner's desired loadout ──────────
    /** Spec §3: resolved absence of the ranked agent. */
    noAgent: 'Create your agent first',
    /** The S3 merge (S5 report N-S5-6): the agent's read failed — not absence; its Retry is COPY.loadout.retry. The deploy read's own words. */
    agentUnavailable: 'Agent unavailable',
    /** The identity row: the agent's stored name, and the shipped record sheet it opens. */
    agentFallback: 'Your agent',
    openRecord: 'Agent record',
    recordLabel: (name) => `Open the agent record for ${name}`,
    /** The watchlist card's states. */
    noWatchlist: 'No watchlist equipped',
    noWatchlistSub: 'Your agent ranges the full board.',
    watchlistFallback: 'Watchlist',
    unavailable: (name) => `${name} (unavailable)`,
    /** What is known and nothing more: the agent document names this list, and the lookup among the committed lists did not find it. */
    unavailableNote: 'Your agent has this list equipped, but we couldn’t find it among your committed lists.',
    listsError: 'Couldn’t load your lists',
    retry: 'Retry',
    more: (n) => `+${n} more`,
    /** The strip's and the Deploy card's line when no list is equipped. */
    lineNoWatchlist: (archetype) => `${archetype} · No watchlist`,
    /** R-S5-2, the idea-first labels (design note appendix A): a list is an idea's universe, or plainly a list. */
    universe: (n) => `Universe · ${n} name${n === 1 ? '' : 's'}`,
    plainList: 'Plain watchlist · no idea yet',
    /** The adjustments card, where the shells' traits slot exists. */
    adjustments: 'Adjustments',
    changeAdjustments: 'Change adjustments',
    /** The Forge doors: each names the Forge area it opens (ForgeWorkshop navItems: `watchlists` is "Lists", `traits` is "Character" while its tab is on, else "Traits"). */
    forgeLists: 'Forge Lists',
    forgeCharacter: 'Forge Character',
    forgeTraits: 'Forge Traits',
  }),

  /** The shipped watchlist sheet's words, the shells' own (EquipStation.jsx), handed to it as props. */
  watchlistSheet: Object.freeze({
    title: 'Equip watchlist',
    subtitle: 'Point your agent at a committed watchlist, or let it range the full board.',
    empty: 'No committed watchlists yet. Create one in Forge to focus your agent.',
    none: 'No watchlist',
    noneSub: 'Let the agent range the full board',
    untitled: 'Untitled watchlist',
    tickers: (n) => `${n} ticker${n === 1 ? '' : 's'}`,
    createInForge: 'Create a watchlist in Forge',
  }),

  /**
   * Slice S4 (spec §8.2): the next action's words. The design's (ff-fixtures.jsx), filled from the record: a live game,
   * a game deployed and waiting for the open, a ready review, the first deployment.
   */
  nextAction: Object.freeze({
    label: 'Next action',
    later: 'Later',
    liveTitle: 'Open your live game',
    /** Spec §8.2: a pre-open game says it is deployed and waiting for the open. */
    preOpenTitle: 'Your game is deployed',
    /** The game, then its clock (`ends` text or "waiting for the open"). */
    liveWhy: (mode, opponent, clock) => [`${mode} vs ${opponent}`, clock].filter(Boolean).join(' · '),
    openGame: 'Open game',
    reviewTitle: (day) => (day ? `Review your ${day} game in the Film Room` : 'Review your game in the Film Room'),
    reviewWhy: (opponent, outcome) => [`vs ${opponent}`, outcome, 'review available'].filter(Boolean).join(' · '),
    openReview: 'Open Film Room',
    firstTitle: 'Play your first BaggerBomb game against a CPU',
    firstWhy: 'Shadow deploys with your equipped loadout.',
  }),

  games: Object.freeze({
    label: 'Games',
    /** Spec §3: the initial state, before any result has resolved. */
    loading: 'Checking your games',
    empty: 'No games yet',
    emptySub: 'Your first BaggerBomb game against a CPU starts from Deploy.',
    /** The phone Overview's empty note: Deploy is the strip below. */
    emptySubPhone: 'Your first BaggerBomb game against a CPU starts from Deploy, below.',
    liveCount: (n) => `${n} live`,
    completedCount: (n) => `${n} completed`,
    history: 'History',
    vs: (mode) => `${mode} vs`,
    reviewTag: 'Review',
    reviewsAvailable: 'Reviews available',
    /** A game row's name: what it opens, the game, its outcome, a ready review and its detail line. */
    rowLabel: (live, mode, opponent, outcome, review, detail) => [`${live ? 'Open live game' : 'Open game record'}: ${mode} vs ${opponent}`, outcome, review ? 'review available' : '', detail].filter(Boolean).join(', '),

    // ── Slice S3: the rows' own words (spec §3, §6, §7) ──────────────────
    /** The opponent line: a BaggerBomb game is against a CPU; a ranked day is scored in its league group. */
    opponentCpu: 'CPU',
    opponentGroup: 'League group',
    /** A live game that has not opened yet: deployed, waiting for the open. */
    waitingForOpen: 'waiting for the open',
    /** C5: a game before its first trading day (deployed late, plays the next session): when it starts, e.g. "Tue 9:30 AM ET". */
    startsAt: (when) => `Starts ${when}`,
    timeLeft: (hours, minutes) => (hours > 0 ? `${hours}h ${minutes}m left` : `${minutes}m left`),
    ending: 'ending',
    /** A live row's line: its score as recorded, its trades, when it ends. */
    liveDetail: (score, trades, ends) => [`Score ${score}`, `${trades} trade${trades === 1 ? '' : 's'}`, ends ? `ends ${ends}` : ''].filter(Boolean).join(' · '),
    /** A score a reader may not show (v2 Ruling 16): a dash, never 0. */
    scoreUnavailable: '—',
    /** Spec §7's outcome words; each number is the row's own stored score. */
    outcomeWon: (score) => `Won ${score}`,
    outcomeLost: (score) => `Lost ${score}`,
    outcomeDraw: (score) => `Draw ${score}`,
    outcomeBanked: 'Day banked · no W/L',
    outcomeNoResult: 'No result',
    outcomeEnded: 'Ended',
    noScoreRecorded: 'no score was recorded',
    endedDetail: (mine, theirs) => `no final result recorded · last recorded ${mine} vs ${theirs}`,
    scorePair: (mine, theirs) => `${mine} vs ${theirs}`,
    /** A detail line from its parts. */
    detail: (...parts) => parts.filter(Boolean).join(' · '),
    /** Spec §3: a failed read is never an empty history. */
    loadFailed: 'Couldn’t load your games',
    staleAsOf: (time) => (time ? `As of ${time} · couldn’t refresh` : 'Couldn’t refresh'),
    /** A retained window being read again after a failed read (spec §6): the deploy note's words (review T3-3). */
    refreshingAsOf: (time) => (time ? `Refreshing · as of ${time}` : 'Refreshing'),
    /** Spec §6 as amended (Q-S3-2, A+): a window kept from an earlier visit, not yet read again. */
    carriedAsOf: (time) => (time ? `As of ${time}` : 'As of your last visit'),
    nextAttempt: (time) => `next attempt at ${time}`,
    retry: 'Retry',
    /** Spec §6's review states, exactly where the spec gives the words. */
    review: Object.freeze({
      openTape: 'Open battle tape',
      pending: 'Review pending',
      unavailable: 'Review unavailable',
      checking: 'Checking the review',
      queued: (time) => (time ? `Review check queued · next attempt at ${time}` : 'Review check queued'),
      timedOut: (time) => (time ? `Review refresh timed out · Retry queued · next attempt at ${time}` : 'Review refresh timed out · Retry queued'),
      /** A tape link's name: what it opens, and for which game. */
      openTapeLabel: (mode, opponent, day) => [`Open battle tape: ${mode} vs ${opponent}`, day].filter(Boolean).join(', '),
    }),
  }),

  history: Object.freeze({
    label: 'Game history',
    title: 'Completed games',
    eyebrow: (n) => `Game history · ${n} completed`,
    rowTitle: 'Game history',
    rowSub: (n) => `${n} completed · results and reviews`,
    rowLabel: (n) => `Game history, ${n} completed games`,
    /** Spec §7, exactly. */
    careerCaption: 'career · BaggerBomb vs CPU · as recorded',
    /** Spec §7: absent or malformed wins and losses read unavailable; totals are never synthesized. */
    careerUnavailable: 'Career record unavailable',
    /** Slice S4 (founder ruling Q-S3-6): History's Refresh shares the rolling budget; a read that cannot run now says when it may. */
    refresh: 'Refresh',
    refreshing: 'Refreshing…',
    nextRefresh: (time) => `Next refresh at ${time}`,
  }),

  deploy: Object.freeze({
    label: 'Deploy',
    title: 'Send Shadow into a game',
    loadoutLink: 'Loadout',
    hold: 'Hold to deploy',
    holdShort: 'Deploy',
    holdSubmitting: 'Submitting…',
    holdDeployed: 'Deployed',
    /** Slice S2b (review W3-3): a committed hold's own word, the shipped control's (HoldToDeployButton.jsx). */
    holdLocked: 'Locked in',
    holdLabel: 'Hold to deploy. Press and hold, or press Enter or Space to deploy now.',
    /** Spec §5.5, exactly. The shipped hold is 1,300 ms (useHoldToDeploy.js HOLD_MS). */
    pointerHelp: 'Hold for 1.3 s. Release before the hold completes to cancel.',
    keyboardHelp: 'Or press Enter or Space to deploy now.',
    holdVerifying: 'Verifying…',
    holdFinishing: 'Finishing…',
    retry: 'Retry',
    openGame: 'Open game',
    /** The strip's Open game beside the hold (a live game with deploy still ready), so both fit one 63–69 px row. */
    openGameShort: 'Open',
    /** An attempt's actions (spec §5.2, §5.4). S2b wires them; until then each is disabled. */
    enterBattle: 'Enter battle',
    checkDeployment: 'Check deployment',
    openForge: 'Open in the Forge',
    /** Founder ruling Q-S2b-4: a refusal shown with the ceremony closed is acknowledged here, its cooldown kept (spec §5.4). */
    dismiss: 'Dismiss',
    /** Slice S2b (ruling R-S2b-7): the Scouting Board's entry, the shells' own words (CommandDashboard.jsx). */
    scoutingBoard: 'See what it’s eyeing',
    /**
     * Slice S6 (ruling R-S6-5; design note point 3): the Deploy card's idea line. `names` is the Loadout card's own count
     * in its own words (loadout.names), so the two cards cannot disagree.
     */
    deployingWith: (statement, names) => `Deploying with: ${statement} · ${names}`,
    /**
     * Slice S2b (ruling R-S2b-5; R1 Fable FR-2): the existing battle's owned read, on the card — reading it, and a read
     * that failed, with the time its Retry opens (a 30 s per-attempt wait). CeremonyExisting.jsx's own words for a
     * failed open.
     */
    existingReading: 'Opening the running game…',
    existingUnavailable: 'Couldn’t open the running game',
    existingRetryAt: (time) => (time ? `Couldn’t open the running game · Retry at ${time}` : 'Couldn’t open the running game'),
    /**
     * The Deploy card's and the strip's words for each display state, in the
     * spec §3.1 / §5.2 vocabulary (C1, C3): the eligibility states, then the
     * attempt's display words. Every key is a DISPLAY state; none is a stored
     * provider phase but `existing` and `uncertain`, which §5.2 uses as both.
     */
    states: Object.freeze({
      signed_out: 'Sign in required',
      account_transition: 'Switching account…',
      cooldown: (time) => `Next deploy at ${time}`,
      loading_agent: 'Checking eligibility…',
      agent_error: 'Agent unavailable',
      no_agent: 'Create your agent first',
      blocked: (reason) => (reason ? `Unavailable · ${reason}` : 'Unavailable'),
      eligibility_error: 'Eligibility unavailable',
      checking: 'Checking eligibility…',
      ready_stale: (time) => (time ? `Ready to deploy · as of ${time}` : 'Ready to deploy'),
      ready: 'Ready to deploy',
      submitting: 'Submitting deployment…',
      verifying: 'Verifying deployment…',
      finishing: 'Finishing deployment',
      confirmed: 'Deployed',
      existing: 'Already running',
      // Every definitive refusal, the review-due one included (founder ruling Q-S2b-2): the ceremony's eyebrow too.
      failed: 'Deployment refused',
      uncertain: 'Couldn’t confirm the deploy',
    }),
    /** A recovered confirmation: the battle is owned and admitted, but nothing proves this request created it (spec §5.2). */
    confirmedRecovered: 'Battle confirmed',
    /** The strip's words for the review-due refusal (slice S3, founder ruling R-S3-1); the server's line stays on the card. */
    reviewDueStrip: 'Deployment refused',
    /** The Deploy card's longer line for the in-flight states. */
    cardSubmitting: 'Submitting once · waiting for the game to be created',
    cardConfirmed: 'Deployed · the game appears in Games once its record arrives',
    /** The strip's second line while a live game holds the first. */
    blockedBehindGame: (reason) => (reason ? `Deploy unavailable · ${reason}` : 'Deploy unavailable'),
    /** The same line when the block is the last successful check's (spec §3.1 row 6: as-of if stale). */
    blockedStaleBehindGame: (time) => (time ? `Deploy unavailable · as of ${time}` : 'Deploy unavailable'),
    /** The freshness notes (spec §3.1): a refresh in flight, and a refresh that failed. */
    refreshing: (time) => (time ? `Refreshing · as of ${time}` : 'Refreshing'),
    refreshFailed: 'Couldn’t refresh',
    staleAsOf: (time) => (time ? `As of ${time} · couldn’t refresh` : 'Couldn’t refresh'),
  }),

  /** A clock time in ET, the market's clock (hub/hubDate.js formatHubTime). */
  time: Object.freeze({
    et: (clock) => `${clock} ET`,
  }),

  strip: Object.freeze({
    regionLabel: 'Game actions',
    /** The strip's status button names both lines, then where it goes. */
    openLoadoutLabel: (line1, line2) => `${line1.replace(/[.…]+$/, '')}. ${line2.replace(/[.…]+$/, '')}. Open loadout`,
    live: (clock) => `Live · ${clock}`,
    deployed: (clock) => `Deployed · ${clock}`,
  }),

  activity: Object.freeze({
    /** Spec §8.2, exactly. */
    label: 'Recent activity · your last 10 games and current loadout',
    loading: 'Checking your activity',
    empty: 'Nothing recorded yet.',
    /** The window failed and nothing is retained: the list needs it for its cutoff, and Games carries the Retry. */
    unavailable: 'Couldn’t load your activity',
    /** The list stands on a window kept from an earlier visit, or one whose refresh failed: its age, as Games says it. */
    asOf: (time) => (time ? `As of ${time}` : 'As of your last visit'),
    staleAsOf: (time) => (time ? `As of ${time} · couldn’t refresh` : 'Couldn’t refresh'),
    /** The phone Overview's and the side column's link to the whole list (the design's; the sheet is S4's). */
    all: (n) => `All activity · ${n}`,
    /** Huddle S1 (Huddle C §C8; Command Center Amendment D §D7): the plan's two rows, from the plan history. */
    planConfirmed: 'Plan confirmed',
    planSkipped: 'Plan skipped',
    planSub: (day) => `Game plan for ${day}`,
    /** An activity row's name: what happened, its line, and when (the visible time; S1 review L3-8). */
    rowLabel: (text, sub, at) => `${text}${sub ? `: ${sub}` : ''}${at ? `, ${at}` : ''}`,

    // ── Slice S4 (spec §8.2): the kinds' own words ───────────────────────
    completed: 'Game completed',
    deployed: 'Deployed',
    completedSub: (opponent, outcome) => [`vs ${opponent}`, outcome].filter(Boolean).join(' · '),
    deployedSub: (mode, opponent) => `${mode} vs ${opponent}`,
    watchlistEquipped: (date) => `Watchlist equipped · since ${date}`,
    adjustmentEquipped: (date) => `Adjustment equipped · since ${date}`,
    /** Slice S6 (spec §8.2): the current idea's two events; a revision is never a new idea. */
    ideaSaved: 'Idea saved',
    ideaState: (label) => `Idea · ${label}`,
    /** Amendment E V1.1 §3.3: the research rows, from the research reader's records only; each opens that investigation. */
    researchOpened: 'Research opened',
    researchConcluded: 'Research concluded',
    ideaFromResearch: 'Idea saved from research',
    /** The activity sheet: the same list in full. */
    sheetLabel: 'Recent activity',
    sheetTitle: 'Recent activity',
    sheetEyebrow: (n) => `Activity · ${n}`,
  }),

  /**
   * Slice S4 (spec §3, §8.3). The spec's own: "No brief available", "Couldn't load the brief · Retry", "Brief for {date}",
   * "Generated {time ET}", "Last session's brief · for {date}". The fetch time is never a publication time, and there is
   * no sources count (§8.3). DRB stale fix (founder ruling Oct 29 2026): the caption tells the brief's true age in sessions —
   * "Last session's brief" only at exactly one, "Brief for {date} · {n} sessions old" from two to five — and "Generated"
   * carries its day ("Generated Fri 8:30 AM ET").
   */
  brief: Object.freeze({
    label: 'Daily Regime Brief',
    loading: 'Checking the brief',
    more: 'More',
    less: 'Less',
    missing: 'No brief available',
    failed: "Couldn't load the brief",
    retry: 'Retry',
    forDate: (date) => `Brief for ${date}`,
    generated: (time) => `Generated ${time}`,
    stale: (date) => `Last session's brief · for ${date}`,
    aged: (date, sessions) => `Brief for ${date} · ${sessions} sessions old`,
  }),

  sheet: Object.freeze({
    close: 'Close',
  }),
});

/**
 * Agent form build S1 (ruling R10): the armored hero's accessible name, while AGENT_FORM_HUB_ENABLED is on
 * (HubAgentForm.jsx). "Shadow wearing <archetype>", the name from hub/archetypeLines.js only, then the state and
 * selected area every Shadow label carries (spec V1.2 §10: labels distinguish ambient, still and processing). Bare
 * Shadow keeps HUB_COPY.shadow.imageLabel. A table of its own rather than keys on HUB_COPY.shadow: an export
 * nothing reads folds away, so the flag-off hub chunk stays byte-identical to main's.
 */
export const AGENT_FORM_COPY = Object.freeze({
  wearing: (name) => `Shadow wearing ${name}`,
  imageLabel: (name, state, areaName) => `Shadow wearing ${name} — ${state}${areaName ? `; ${areaName} selected` : ''}`,
});

/**
 * Build A1 (the armory, board 6; Armory.jsx), while AGENT_FORM_ARMORY_ENABLED is on. A table of its own, as
 * AGENT_FORM_COPY is, so the flag-off hub chunk stays byte-identical. The set's name, one-liner and paragraph are not
 * here: they come from the identity tables through hub/archetypeLines.js (armoryLines). What the rulings shape:
 *   - FD-1: in A1 an equip is today's immediate change, so the board's "a change applies on your next deploy" goes, and
 *     the footnote says what Equip does, alone (ruling N2(b), Nov 4, 2026: board 6's "Partnership and shared research
 *     stay with Shadow." returns in A3, when each archetype keeps its own save). Ruling N3 (Nov 6, 2026) rewords FD-1's
 *     sentence: with N1 the hub's Shadow stays bare after an equip, so the line says the set is equipped now, not worn;
 *   - D4 and FD-6: no count, stage, level or growth anywhere; the status line is "Equipped" or "Previewing" only;
 *   - N2(a): a battle lock refuses the equip with the armory's own line, which says nothing changed.
 */
export const ARMORY_COPY = Object.freeze({
  title: 'Armory',
  intro: 'Choose the armor Shadow wears into battle. Select a set to see it fitted.',
  centre: 'Your Shadow · fitted preview',
  sets: 'Armor sets',
  previewing: 'Previewing',
  equipped: 'Equipped',
  previewingOver: (name) => `Previewing · Equipped set is ${name}`,
  equip: (name) => `Equip ${name}`,
  equipping: 'Equipping…',
  footnote: 'Equipped now · a game already running keeps the armor it deployed with.',
  /**
   * A refused equip while the ranked agent is in a battle (change-archetype.js 409 `battle_active`). The armory's own
   * (N2(a)): the hub's `nextDeployLocked` is the Loadout card's line, and its "changes apply to your next deploy" would
   * read as if this change will happen later; it will not.
   */
  locked: 'Locked while a game is running · nothing changed. Try again when it ends.',
  /** The picker's own words when a change fails for a reason the server does not name. */
  equipFailed: 'Could not change archetype. Please try again.',
  /** The picker's notice when the server resets an aggressive tempo dial (its mastery-dark wording). */
  dialReset: (name) => `Tempo dial reset to Standard — the Aggressive position isn't available for ${name} yet.`,
});

/**
 * The portfolio hub's slice 3 (spec docs/specs/20261126_COMMAND_CENTER_PORTFOLIO_HUB_BUILD_SPEC_V1.md §2, §5; Amendment A PH-26), drawn
 * only in the book layout (COMMAND_CENTER_PORTFOLIO_HUB_ENABLED on and a ready read with a book). A table of its own, as
 * AGENT_FORM_COPY is, so with the switch off nothing reads it and the hub chunk stays byte-identical to main's.
 *   - The four tabs, in the design's words (ccp6-screens.jsx): Overview · Ideas · Setups · Partnership. Loadout is no tab (PH-17).
 *     The tablist's name is the phone's today, the design's too.
 *   - "Needs you": the slim strip's group name, the design's (ccp4-table.jsx NeedStrip4). Its line is today's next action's own
 *     title, its action the candidate's own, and its "Later" today's (COPY.nextAction).
 *   - The loadout's sheet title: the word the strip's status button already ends on ("… Open loadout") and today's phone tab.
 * Everything about the book itself is the view's (the server's words) and the Idea book's own chrome (ideaBookCopy.js).
 */
export const PORTFOLIO_HUB_COPY = Object.freeze({
  tabs: Object.freeze({
    listLabel: 'Command Center sections',
    overview: 'Overview',
    ideas: 'Ideas',
    setups: 'Setups',
    partnership: 'Partnership',
  }),
  needsYou: 'Needs you',
  loadoutSheet: 'Loadout',
  /** A desk row's screen-reader name in the hub: the row's own words, then the tab it opens (the screen's says "Open Desks"). */
  deskRowLabel: (deskName, text, tabName) => `${deskName} · ${text}. Open ${tabName}`,
  /**
   * Slice 2 (spec §5; Amendment C PH-37 to PH-41): the two-agent band, the design's Band6 (ccp6-parts.jsx). The names are the view's
   * `agent.name`, else the hub's agent's (Amendment J PH-107), and the view's `archetype.name` (PH-38), else these fallbacks; each status
   * line is that desk's own strip text, the server's. The split bar's names, figures and use lines are the view's `split` text (PH-39;
   * each use line its `use.text` as given since Amendment J PH-106: the hub's own "in use" is gone). Each figure's accessible name says
   * what it shows and whether it moves (spec V1.2 §10's states), with no "Shadow" (PH-29).
   */
  band: Object.freeze({
    label: (agentName, archetypeName) => `${agentName} and ${archetypeName}`,
    agentFallback: 'Your agent',
    archetypeFallback: 'Your archetype',
    /** The archetype's fallback inside a sentence (the region's name), lower-cased as the server's desk names are (B5 R-7). */
    archetypeFallbackMid: 'your archetype',
    agentRole: 'your research partner',
    archetypeRole: 'runs your short-term slot',
    agentFigure: (name, state) => `${name} — ${state}`,
    archetypeFigure: (name, state) => `${name} in its armor — ${state}`,
    /**
     * Slice 4 (spec §4 slice 4; the design's Band6): each half is one button, named as the design names it — the name, the role unless
     * a two-word name takes both lines, the desk's own status when it has one — and ending "Open". The split bar stays plain (PH-39).
     */
    openHalf: (name, role, status) => `${name}${role ? `, ${role}` : ''}.${status ? ` ${status}.` : ''} Open`,
  }),
  /**
   * Slice 4 (spec §2, §4 slice 4; Amendment D PH-50 to PH-52): the Ideas tab's sections and doors (the design's ResearchArea and
   * Lane, ccp-areas.jsx). "Work an idea" is today's research door's own word (HUB_COPY.research.door.work); "Explore" is the Search
   * page's own tab word. Every word about an idea is the view's; these are the section names around it. No count (PH-41).
   */
  ideas: Object.freeze({
    explore: 'Explore',
    beingWorked: 'Being worked',
    inPortfolio: 'In the portfolio',
    /** Amendment G PH-79 (the fix round's Q-3): "In the portfolio" with nothing held or entering. */
    inPortfolioEmpty: 'Nothing held right now.',
    /** An idea's heading over its built detail, as the Idea book's own side panel names it: the slot, then its names. */
    ideaHeading: (slotName, namesText) => (namesText ? `${slotName} · ${namesText}` : slotName),
    finished: 'Finished',
    considered: 'What each desk considered',
  }),
  /** Slice 4 (PH-6): the Partnership tab's History, under the built panel. The record's counts wait for the view (slice 0b). */
  partnership: Object.freeze({
    history: 'History',
  }),
  /**
   * Slice 4: the finished idea's result, hosted in a hub sheet (Phase 0 §4 B4). The Idea book's own ResultSheet words, as its
   * dialog draws them: its name, its eyebrow, the ended line and "Not measurable" (IdeaBookScreen.jsx ResultSheet).
   */
  result: Object.freeze({
    label: 'Finished idea result',
    eyebrow: (slotLabel) => `Finished · ${slotLabel}`,
    ended: (ended, endedOn) => (endedOn ? `${ended} · ${endedOn}` : ended),
    notMeasurable: 'Not measurable',
  }),
  /**
   * Slice 4: the agent's sheet (the design's AgentSheet, ccp3-sheets.jsx), opened by the band's agent half. Its eyebrow is the band's
   * agent name; its title the agent's role, as the band draws it. Today's brief (today's BriefSection, under its own heading), worth
   * exploring (a research-admitted player only, PH-51), its desk in one line from the view's words, and a door to Ideas. The cleanup after
   * the flip (review CF-16): the sheet's old heading for the brief, drawn nowhere since the brief's own replaced it, is removed.
   */
  agentSheet: Object.freeze({
    title: 'Your research partner',
    worthExploring: 'Worth exploring',
    desk: 'Its desk',
    openIdeas: 'Open Ideas',
  }),
  /**
   * Slice 4: the archetype's sheet (the design's ArchSheet), opened by the band's archetype half: who runs the short-term slot, its desk in
   * one line from the view's words, and a door to Setups. Nothing else (no list of archetypes: PH-11).
   */
  archetypeSheet: Object.freeze({
    title: 'Who runs your short-term slot',
    desk: 'Its desk',
    openSetups: 'Open Setups',
  }),
  /**
   * Slice 4 (Amendment D PH-50; the founder's PH-5 in full): in the book layout no string in the hub says "Shadow". Today's three that a
   * book owner reaches — the Deploy card's title, the armory dialog's centre label and the Huddle sheet's eyebrow — name the agent by the
   * band's own rule (hub/bandModel.js bandAgentNameFor: the view's `agent.name`, then the hub's agent's, since Amendment J PH-107), or
   * "your agent" with no usable name. Today's words stay today's.
   */
  named: Object.freeze({
    agentFallback: 'your agent',
    deployTitle: (name) => `Send ${name} into a game`,
    armoryCentre: (name) => `${name} · fitted preview`,
    huddleEyebrow: (name) => `Huddle with ${name}`,
  }),
  /**
   * Slice 5 (spec §4 slice 5, §5; PH-7, PH-11; Amendment D PH-45): the Setups tab, the archetype desk's own panel. Its heading names the
   * desk by the band's rule (the view's `archetype.name`, else the band's fallback), which is the server's own desk name; "Runs your
   * short-term slot" (Amendment F PH-68) is the band's role at the head of a line. The call's caption is no longer here: the panel draws
   * the Idea book's own IDEA_BOOK_COPY.afterClose itself (the round before the flip; the integration report's Q-1).
   * Everything else the panel draws is the view's. No "Change", tests, "Up next", strategy cards or checks (PH-7, PH-11).
   */
  setups: Object.freeze({
    heading: (archetypeName) => `${archetypeName}’s desk: what it holds, what it wrote and what it considered.`,
    runsLabel: 'Runs your short-term slot',
    runsSep: ' · ',
  }),
  /**
   * Slice 5 (spec PH-16; Amendment D PH-49): in the book layout the header's second part is the market state, from the one the hub already
   * reads at render (hub/bookHeader.js bookMarketWordOf), in place of the account's name. Amendment F PH-65: "Market open" during the
   * session and "Market closed" at every other time; PH-49's third word is gone.
   */
  header: Object.freeze({
    marketOpen: 'Market open',
    marketClosed: 'Market closed',
  }),
});

/**
 * The Plans tab: the lines the founder has as drafts (the go of 22 Dec 2026, ruling 10: "Build with them. The founder has them and may
 * reword any; only the words change then"), those approved word for word on 23 Dec 2026 (session 2's go, section 3), those approved as
 * written the same day (session 2's acceptance: every line of the build record's section 6), and the two the empty tabs repeat. A table of its own, as the ones above are, so with the form switch off nothing reads it. Everything about a plan, the
 * notice's own words, every reason and every count are the server's.
 *   - `noFinishedIdeas` is the server's own line (api/_utils/practiceField/bookViewCopy.js NO_FINISHED_IDEAS), written here because a pilot
 *     player has no book to take it from. A test holds the two equal (hubCopy.guard.test.js).
 *   - `failed` is the screen's own, for an answer with no line of its own. "Try again" is the link beside it.
 */
export const PLANS_HUB_COPY = Object.freeze({
  tab: 'Plans',
  nothingBought: 'Nothing has been bought',
  noPlansYet: 'No plans yet. Give your agents a direction to start.',
  dropped: 'The connection dropped. This is the last update we have.',
  failed: 'Something went wrong with the research.',
  retry: 'Try again',
  loading: 'Loading your plans.',
  /** After the tab's word, for a screen reader: "Plans, 3 to choose from". */
  countSpoken: (n) => `, ${n} to choose from`,
  notice: Object.freeze({
    due: 'There is a short note to read before you give a direction.',
    read: 'Read the note',
    notReady: 'Plans are not open for you yet.',
    dropped: 'The connection dropped. Try again.',
  }),
  direction: Object.freeze({
    title: 'Give your agents a direction',
    example: 'For example: power for data centers',
    find: 'Find plans',
    used: (used, perDay) => `${used} of ${perDay} today`,
    offers: 'Or pick one',
    bothUsed: 'You used both directions today. You can give another tomorrow.',
  }),
  run: Object.freeze({
    label: 'Your agents at work',
    stages: Object.freeze({ reading: 'Reading your direction', finding: 'Looking for companies', filling: 'Building the plans' }),
    minutes: 'This can take a few minutes.',
    leave: 'You can leave. It will be here when you come back.',
    stay: 'Keep this page open while your agents work. If you leave, they pick up where they stopped when you come back.',
    parts: Object.freeze({
      question: 'The question',
      fact: 'A dated fact',
      wrongIf: 'What could go wrong',
      peers: 'Related companies',
      nextCheck: 'The next check',
    }),
    /** What a tick says to a screen reader. */
    marks: Object.freeze({ done: 'done', open: 'not yet', failed: 'not finished' }),
    notFinished: 'Not finished',
    ready: (n, direction) => `${n === 1 ? '1 plan is' : `${n} plans are`} ready from "${direction}".`,
    /** Over the companies a run found and made no plan for, while a direction can be given (the founder's words of 29 Dec 2026). The line above them is the server's. */
    pick: Object.freeze({ several: 'Pick one to make it your next direction.', one: 'You can make it your next direction.' }),
  }),
  board: Object.freeze({
    toChoose: (n) => (n === null ? 'To choose from' : `To choose from · ${n}`),
    arrange: 'Arrange by',
    sorts: Object.freeze({ confidence: 'Confidence', span: 'Time span', risk: 'Risk' }),
    confidence: 'Confidence is how much research is behind a plan. It is not the odds of a profit.',
    span: 'Time span is how long to follow a plan: until its test ends, or until the company\'s next report.',
    risk: 'Risk is how much the stock usually moves in a day, next to the rest of the list.',
    spans: Object.freeze({ short: 'Short', medium: 'Medium', longer: 'Longer', none: 'No end date yet' }),
    fromArchetype: 'Your archetype',
    notKnown: 'Not known yet',
    isNew: 'New',
    wrongIf: (line) => `Wrong if ${line}`,
    leaves: (date) => `Leaves this list ${date}`,
    foot: 'Plans you do not follow leave this list after seven days.',
    noneToChoose: 'No plans to choose from right now.',
  }),
  page: Object.freeze({
    back: 'Back to plans',
    /** The same button where it leads to Monitoring: on the page of a plan the player follows or has followed (approved by the founder, Dec 29, 2026). */
    backToMonitoring: 'Back to Monitoring',
    follow: 'Follow this plan',
    stop: 'Stop following',
    /** Before a stop: the question, and the way out of it (approved by the founder, Dec 23, 2026). `stop` is said again on the control that does it. */
    stopAsks: 'Stop following this plan? You cannot follow it again.',
    keep: 'Keep following',
    nothingIsBought: 'Nothing is bought.',
    loading: 'Loading this plan.',
    /** Its tabs and their own headings (approved by the founder, Dec 23, 2026). A part that had a name before keeps it. */
    tabs: Object.freeze({ why: 'Why', technical: 'Technical', risks: 'Risks', evidence: 'Evidence', dates: 'Dates' }),
    whatIsTrue: 'What has to be true',
    whatItSells: 'What it sells',
    sources: 'Sources',
    /** Where the plan's direction started, by the server's code for the place, then the player's own words as they wrote them (approved, Dec 24, 2026). */
    startedFrom: Object.freeze({
      x: (words) => `Started from X: ${words}`,
      news: (words) => `Started from the news: ${words}`,
      youtube: (words) => `Started from YouTube: ${words}`,
      reddit: (words) => `Started from Reddit: ${words}`,
      tiktok: (words) => `Started from TikTok: ${words}`,
      own_words: (words) => `Started with your own words: ${words}`,
    }),
  }),
  /**
   * The plan page's chart and "Play the pattern" (the go of 23 Dec 2026, answer 7: built with the drafts, each pinned). The steps' headings
   * and sentences, the line when nothing plays and the two labels are the server's, and are not here. A count is handed in, never written.
   */
  chart: Object.freeze({
    play: 'Play the pattern',
    playHint: 'Watch it step by step',
    soFar: 'Play the pattern so far',
    soFarHint: 'See how far it got',
    pause: 'Pause',
    pauseHint: 'Tap a step to jump to it',
    resume: 'Keep playing',
    again: 'Play it again',
    againHint: 'Or tap any step',
    close: 'Back to the plan',
    holds: 'Holds',
    doesNotHold: 'Does not hold',
    target: 'Target',
    stop: 'Stop',
    lastClose: 'Last close',
    average: (days) => `${days}-day average`,
    high: (sessions) => `${sessions}-session high`,
    low: (sessions) => `${sessions}-session low`,
    /** The Technical tab: the switches for groups of levels, and the list of them all. */
    stopAndTarget: 'Stop and target',
    averages: 'Averages',
    highAndLow: (sessions) => `${sessions}-session high and low`,
    keyLevels: 'Key levels',
    keyLevelsAre: 'The plan\'s and the pattern\'s own numbers.',
    from: (day) => `From the close on ${day}.`,
    below: 'Below here the idea is wrong',
    above: 'Above here the idea is wrong',
    restated: (day) => `Prices before ${day} are restated for a stock split.`,
    found: (day) => `Setup first found on ${day}.`,
    /** For a screen reader: the chart, and a step as it lights (its own sentence follows). */
    label: (name, days, day) => `Price chart of ${name}, ${days} market days to ${day}.`,
    step: (n, heading) => `Step ${n}. ${heading}.`,
    risk: 'What could go wrong',
    riskMeans: 'If that happens, the idea is wrong.',
    /** Plain plan ideas, Part B (the approved words of Dec 27, 2026, section 3): the small line under a plain sentence, with the exact test as stored. */
    watches: (agent, test) => `What ${agent} watches for: ${test}`,
    reports: (symbol, day) => `${symbol} reports next on ${day}.`,
    loading: 'Loading the chart.',
    failed: 'The chart could not be loaded.',
    /** Why there is no chart: by the picture's reason, then by the code of a read that was refused. One that is not here draws nothing ("off" is one). */
    none: Object.freeze({
      no_archetype: 'Your agent has no archetype yet, so there is no pattern to show.',
      archetype_has_no_family: 'Your agent\'s archetype has no pattern to show here yet.',
      too_little_history: 'This stock\'s price history is too short for the chart.',
      split_check_too_short: 'This stock\'s price history is too short for the chart.',
      missing_bar: 'Some of this stock\'s past prices are missing or cannot be trusted, so there is no chart.',
      price_unusable: 'Some of this stock\'s past prices are missing or cannot be trusted, so there is no chart.',
      not_trusted: 'Some of this stock\'s past prices are missing or cannot be trusted, so there is no chart.',
      split_no_exact_ratio: 'Some of this stock\'s past prices are missing or cannot be trusted, so there is no chart.',
      splits_unknown: 'Some of this stock\'s past prices are missing or cannot be trusted, so there is no chart.',
      no_bar_tonight: 'The chart could not be made from the latest prices.',
      two_nights: 'The chart could not be made from the latest prices.',
      split_check_not_held: 'The chart could not be made from the latest prices.',
      differs_from_the_row: 'The chart could not be made from the latest prices.',
      row_not_understood: 'The chart could not be made from the latest prices.',
      not_found: 'The chart could not be made from the latest prices.',
      plan_not_followed: 'The chart could not be made from the latest prices.',
      plan_unreadable: 'The chart could not be made from the latest prices.',
      form_not_finished: 'The chart could not be made from the latest prices.',
      form_unreadable: 'The chart could not be made from the latest prices.',
      form_already_followed: 'The chart could not be made from the latest prices.',
    }),
  }),
  pilot: Object.freeze({
    following: (n) => (n === 1 ? `Following ${n} plan` : `Following ${n} plans`),
    lead: 'Your agents research plans, and you choose which to follow.',
    noneFollowed: 'You are not following any plans yet.',
    openPlans: 'Open Plans',
    noFinishedIdeas: 'No finished ideas yet.',
    noSetups: 'No setups yet.',
  }),
  updates: Object.freeze({
    label: 'Updates',
    none: 'No updates yet.',
  }),
  /**
   * THE SENTENCE A PLAN OPENS WITH (approved by the founder on a card, Dec 27, 2026: "Yes, use them as written"). The company is said by its
   * short name (hub/planBoardModel.js stockOf). The sentence is put together on the screen as it is drawn (planBoardModel.js openingOf); it is
   * never stored, and no file under api/ reads these words (hub/planOpenings.test.js).
   *   - `offered`: one for each offered direction, under the catalogue's own id written in camel case (`ai-data-center-chips` is
   *     `aiDataCenterChips`). The test holds every id of the catalogue to a sentence here, word for word, and no sentence to another id.
   *   - `thought` and `area`: what the player typed. `said` takes their words as the sentence quotes them, with the mark that ends them (their
   *     own, a full stop, or the mark of a cut); `then` is the half from "If" on. Straight quotes, as every quoted line here has them.
   */
  opening: Object.freeze({
    offered: Object.freeze({
      aiDataCenterChips: (company) => `If companies keep spending on AI, they need more computer chips, and ${company} sells more.`,
      chipMakingEquipment: (company) => `If more chip factories get built, they need more machines, and ${company} sells more.`,
      businessSoftware: (company) => `If companies move more of their work onto software, ${company} sells more.`,
      cybersecuritySoftware: (company) => `If companies spend more to keep hackers out, ${company} sells more.`,
      surgeryDevices: (company) => `If more people have surgery, hospitals need more devices, and ${company} sells more.`,
      prescriptionMedicines: (company) => `If more people take prescription medicine, ${company} sells more.`,
      healthInsurance: (company) => `If more people sign up for health plans, ${company} does more business.`,
      bankingAndLending: (company) => `If people and businesses borrow more, ${company} does more business.`,
      cardPayments: (company) => `If people pay by card more often, ${company} does more business.`,
      exchangesAndBrokerages: (company) => `If people trade stocks more, ${company} does more business.`,
      oilAndGasProduction: (company) => `If the world uses more oil and gas, ${company} sells more.`,
      oilAndGasPipelines: (company) => `If more oil and gas needs moving, ${company} does more business.`,
      fuelRefining: (company) => `If people drive and fly more, they burn more fuel, and ${company} sells more.`,
      fastFoodAndCoffee: (company) => `If people grab food and coffee on the go more often, ${company} sells more.`,
      homeBuildingAndImprovement: (company) => `If more people build homes or fix up the ones they have, ${company} sells more.`,
      onlineShopping: (company) => `If people do more of their shopping online, ${company} sells more.`,
      carsAndElectricVehicles: (company) => `If more people get a new car, ${company} sells more.`,
      supermarketsAndDiscountStores: (company) => `If families eat at home more and look for lower prices, ${company} sells more.`,
      packagedFoodAndSnacks: (company) => `If people reach for snacks and easy meals more often, ${company} sells more.`,
      householdGoods: (company) => `If families go through more soap, toothpaste and cleaning supplies, ${company} sells more.`,
      defenseSystems: (company) => `If countries spend more on defense, ${company} sells more.`,
      railroadsAndDelivery: (company) => `If more goods and packages need moving, ${company} does more business.`,
      electricGridEquipment: (company) => `If more power lines get built and repaired, ${company} sells more.`,
      factoryAutomation: (company) => `If factories hand more of the work to machines, ${company} sells more.`,
      industrialGasesAndChemicals: (company) => `If factories make more goods, they use more gases and chemicals, and ${company} sells more.`,
      fertilizerAndCropChemicals: (company) => `If farmers plant more crops, they need more fertilizer, and ${company} sells more.`,
      copperGoldAndSteel: (company) => `If the world needs more metal, ${company} sells more.`,
      electricUtilities: (company) => `If homes and businesses use more electricity, ${company} sells more.`,
      dataCenterElectricity: (company) => `If AI data centers need more electricity, ${company} sells more.`,
      nuclearPower: (company) => `If more of our electricity comes from nuclear plants, ${company} sells more.`,
      dataCentersAndCellTowers: (company) => `If people use more data on their phones and computers, ${company} rents out more space.`,
      warehousesAndSelfStorage: (company) => `If people and stores need more room for their things, ${company} rents out more space.`,
      apartmentsAndSeniorHousing: (company) => `If more people rent apartments or move into senior homes, ${company} does more business.`,
      streamingVideo: (company) => `If people spend more on shows and movies, ${company} does more business.`,
      mobileAndHomeInternet: (company) => `If more people sign up for phone and internet plans, ${company} sells more.`,
      onlineAdsAndSocialMedia: (company) => `If people spend more time online, businesses run more ads there, and ${company} sells more.`,
    }),
    thought: Object.freeze({
      said: (words) => `You said "${words}"`,
      then: (company) => `If you are right, ${company} does more business.`,
    }),
    area: Object.freeze({
      said: (words) => `Your direction: "${words}"`,
      then: (company) => `If demand goes up, ${company} does more business.`,
    }),
  }),
});

/**
 * The Connections tab's own name, the first of its lines, approved as written on Dec 30, 2026. It stands here and not with the others
 * (hub/connectionsCopy.js): the row of sections is drawn before those load. With the tab's switch off nothing reads it, so the build does not hold it.
 */
export const CONNECTIONS_TAB_NAME = 'Connections';

/**
 * TWO SPARE OPENINGS, approved with the others (Dec 27, 2026) and kept ready in case an offered direction is swapped: soft drinks and video
 * games. Neither is in the catalogue today, so no plan can open with one. A list of its own: no screen file reads it, and the test holds that
 * (hub/planOpenings.test.js). The one that is needed moves into `opening.offered` above, under its direction's id, with that direction.
 */
export const SPARE_PLAN_OPENINGS = Object.freeze({
  softDrinks: (company) => `If people drink more soda, ${company} sells more.`,
  videoGames: (company) => `If people spend more on video games, ${company} sells more.`,
});
