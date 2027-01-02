// api/_utils/planChecks/sentenceClasses.js
//
// Beta task 3.2, the word round (29 Dec 2026) — WHAT THE CHECK'S ONE SENTENCE MAY NEVER SAY, BY CLASS.
// Pure: words in, a reason or null out. No clock, no store, no network, no model call.
//
// The form's shared rules catch some advice and some forecasts, not most. This file holds the check's own: ONE TABLE,
// SENTENCE_CLASSES, one entry a class, each with a reason of its own, so the counts say what was refused. paid.js asks it
// last, after every rule it had before, so this file can only refuse more. A new class is one new entry and its rows.
//
// THE RULE OF DOUBT. Code's own line stands in for every refused sentence, so a doubtful form is refused.
//   the future     every form of the future that the lists know (FUTURE, BESIDE) is refused, whatever it is said of, unless
//                  an excuse covers it (excusesOf). Four are the round's own: a company's own stated outlook, a company's
//                  own act, an official body's set act, and a company's own forecast that it moved or kept. Three more are
//                  set things that forecast no sales, orders or profit, and pass only when the item prints them: a change
//                  of people in a job, what is arranged ("will be based in Tulsa"), and the terms of a deal, a recall, a
//                  layoff or a grant (TERMS). Nothing excuses a word on where the stock goes: that class is asked first.
//                  Five plain ways to tell company news pass as whole sentences, when one whole sentence of the item tells the
//                  same (NEWS_AS_PRINTED). A sixth, what a deal is worth, stands with the words of value.
//   the present    what the stock, the company, the market or "this" IS, LOOKS or HAS today is refused unless it is one of
//                  the plain facts written here (`doubt`). What they did passes, and so does a comment on anything else.
// No list of words is whole. What is known to be shown, and which facts are known to be refused, stands in the tests
// under WRITTEN LIMITS.
//
// HOW A SENTENCE IS READ. The plan's company, however its name is written, becomes one fixed word (CO) first: a name with
// a full stop, a figure or a mark in it hides nothing, and a name that is itself a trouble word (Target, Best Buy) refuses
// nothing. What only looks like a refused form (`facts`) is then set aside. For the two classes of forecast the sentence is
// cut into its parts at the words that join them, so an excuse covers the part it stands in and no other.

/** The plan's company in a sentence and in an item, whatever its name holds. */
const CO = 'THECO';
/** What a set-aside fact becomes: a word no form holds. */
const ASIDE = ' setaside ';

const listOf = (...lists) => lists.join(', ').split(', ');
/** The first word of each entry, with nothing of what an entry asks for behind it. */
const wordsIn = (...lists) => listOf(...lists).map((entry) => entry.match(/^[a-z'-]+/i)?.[0].toLowerCase()).filter(Boolean);
const any = (...lists) => `(?:${listOf(...lists).sort((a, b) => b.length - a.length).join('|')})`;
/** The "-ing" of each verb of a list, as part of a form: "close" finds "closing", "cut" finds "cutting". */
const ingOf = (...lists) => `(?:${listOf(...lists).map((v) => v.replace(/^\w+/, (w) => { const s = w.replace(/e$/, ''); return `${s}${s.at(-1)}?ing`; })).join('|')})`;
/** Each verb of a list, and the same with an "s": "close" finds "closes", "lay off" finds "lays off". */
const sOf = (...lists) => `(?:${listOf(...lists).map((v) => v.replace(/^\w+/, (w) => (/(?:s|sh|ch|x)$/.test(w) ? `${w}(?:es)?` : `${w}s?`))).join('|')})`;
/**
 * An optional group, "(…)?", is made as "(…|)?". It finds the same: a turn that takes nothing is no turn. But V8 then keeps one copy
 * of what stands behind the group where it wrote up to ten, and the first sentence of a run costs half.
 */
const lean = (source) => source.replace(/(?<!\\)\)(?=\?|\{0,[123]\})/g, '|)');
/** A form, blind to capitals. Never put \p{Lu} in one: blind to capitals, it is any letter. */
const rx = (source) => new RegExp(lean(source), 'i');
/** The same, for every place it stands. */
const each = (source) => new RegExp(lean(source), 'gi');
/** A form where a capital letter counts. */
const cased = (source, flags = '') => new RegExp(lean(source), `u${flags}`);

// ------------------------------------------------------------------------------------------------- the lists of words

/** What a company can hurry: work, and no figure of the business. */
const AT_WORK = '(?:[\\w-]+ ){0,3}(?:work|production|output|construction|repairs|hiring|deliveries|shipments|testing|tests|drilling|building|rollout|launch|closures?|closing|service)\\b';
/** "Double" and "halve" are acts only of what a company sets the size of: its dividend, its staff, its output. */
const ofItsSize = (w) => `${w}(?= (?:(?:its|the) )?(?:[\\w-]+ ){0,2}(?:dividends?|payouts?|buybacks?|workforce|staff|headcount|fleet|capacity|production|output|spending|investment|stores?|size of|number of|stake|hiring|pay|wages)\\b)`;
export const WORDS = Object.freeze({
  // --- the future
  modal: 'will, won\'t, shall, shan\'t, would, wouldn\'t, should, shouldn\'t, could, couldn\'t, may, might, mightn\'t, ought, gonna',
  leaning: 'going, set, bound, likely, unlikely, poised, destined, certain, sure, due, about, ready, primed, expected, forecast, predicted, projected, seen, tipped, slated, scheduled, on track, on course, on pace, headed, heading, guaranteed, prone, liable, apt, doomed, fated, positioned, in line, looking, tend, tends, stand, stands',
  guess: 'likely, unlikely, probably, presumably, surely, undoubtedly, doubtless, inevitable, inevitably, unavoidable, possibly, perhaps, maybe, potentially, conceivably, probable, likelihood, prospects, no doubt',
  outlook: 'outlook, guidance, forecast, forecasts, projection, projections, expectation, expectations',
  // where a price goes, as a verb and as a thing
  move: 'rise, climb, rally, jump, surge, soar, advance, rebound, recover, bounce, pop, spike, double, triple, fall, drop, slide, sink, slip, tumble, plunge, crash, decline, dip, retreat, slump, tank, crater, collapse, drift, outperform, underperform, outrun, lag, bottom, bottom out, peak, break out, break down, run, go up, go down, go higher, go lower, go nowhere, move up, move down, move higher, move lower, head up, head down, head higher, head lower, trade higher, trade lower, trade sideways, open higher, open lower, close higher, close lower, end higher, end lower, bounce back, come back, catch up, come under pressure, sell off, roll over, turn around, level off, gain ground, lose ground, lose steam, hold up, take off',
  moveNoun: 'rise, climb, rally, jump, surge, advance, rebound, recovery, bounce, pop, spike, fall, drop, slide, slip, tumble, plunge, crash, decline, dip, retreat, slump, collapse, gain, gains, loss, losses, sell-off, selloff, selling, buying, correction, rout, run, run-up, pullback, comeback, turnaround, breakout, low, lows, high, highs, squeeze, downturn, upturn, move',
  // what happens to a business, never an act of its own
  result: 'miss, beat, lose, gain, face, see, post, grow, shrink, weaken, soften, slow, improve, suffer, struggle, recover, narrow, widen, ease, cool, worsen, hurt, hit, reach, need, get, feel, win, lag, stall, turn, become, be, have, come, go, do, benefit',
  period: 'week, weeks, month, months, quarter, quarters, year, years, season, spring, summer, autumn, fall, winter, decade, half, few, two, three, four, six, several, 12',
  // --- who speaks
  say: 'said, says, say, warned, warns',
  sayThat: 'told, announced, announces, confirmed, confirms, stated, states, noted, notes, added, adds, disclosed, reported, reports, reiterated, repeated, cautioned, signaled, signalled, indicated, indicates, explained, acknowledged, admitted, wrote, revealed, reaffirmed, pledged, promised, promises, vowed, vows, insisted, maintained',
  expect: 'expects, expect, expected, expecting, forecasts, forecast, forecasting, predicts, predict, predicted, projects, project, projected, anticipates, anticipate, anticipated, sees, see, foresees, foresee, estimates, estimate, estimated, reckons, reckon, plans, plan, planned, planning, aims, aim, aimed, intends, intend, intended, hopes, hope, hoped, targets, guides, guided, believes, believe, thinks, think, fears, fear, bets, bet, doubts, doubt',
  /** The same as something one is doing: "X is expecting" is X's word, "X is expected" is no one's. */
  expecting: 'expecting, forecasting, projecting, predicting, anticipating, estimating, targeting, guiding, planning, aiming, hoping, intending',
  /** The item itself, as the one that says: it only passes on what someone else says, so it is no speaker. */
  paper: 'item, article, story, report, piece, filing, release, statement, headline, notice, letter, document, post, news',
  /** Never a company speaking of itself, though a capital letter starts the sentence. */
  crowd: 'dealers, analysts, brokers, traders, investors, holders, shareholders, stockholders, builders, retailers, suppliers, customers, shoppers, consumers, economists, strategists, experts, critics, observers, executives, officials, workers, unions, banks, funds, bulls, bears, owners, buyers, sellers, sources, people, rivals, competitors, peers, farms, farmers, households, families, homeowners, insiders, everyone, everybody, anyone, someone, nobody, nothing, everything, wall street, some, many, most, others, one, management, he, she, this, that, these, those, both, all',
  /** A company by its trade ("the U.S. maker said it will buy"). */
  maker: 'maker, manufacturer, retailer, group, firm, carrier, airline, bank, lender, chain, producer, operator, automaker, carmaker, drugmaker, chipmaker, grocer, miner, insurer, developer, giant',
  /** A company's own acts, by kind: without "said", the item has to print an act of the same kind as one to come. An act and its opposite never share a kind. */
  acts: Object.freeze([
    'close, close down, shut, shut down, shutter, idle, mothball', 'launch, start, begin, introduce', 'install, add, put in, fit', 'open, reopen, start, begin, restart, resume, bring back, break ground(?= (?:on|in|at|near|for|next|this|later)\\b)', 'open, add', 'build, construct, expand, add, enlarge, extend, invest, spend',
    'buy, buy back, acquire, purchase, order, take over, take control of, place(?= an? (?:[\\w-]+ ){0,2}order\\b)', 'sell, sell off, divest, spin off, split off, carve out, hive off, offload, unload, auction, auction off, list, separate', 'lease, license, rent', 'delist',
    'cut, cut back, reduce, scale back, scale down, lay off, trim, eliminate, lower, slash, dismiss, drop, let go, furlough', 'hire, recruit, appoint, name, employ, train, add', 'launch, introduce, release, roll out, unveil, bring out, put out, offer, relaunch, put(?= [^,;]{1,50} on sale(?:[.,;!?]|$| (?:in|from|on|at|for|next|this|by|and|later|early)\\b))',
    'stop, end, halt, suspend, pause, idle, mothball, discontinue, drop, phase out, withdraw, cancel, call off, exit, leave, scrap, retire, remove, terminate, wind down, abandon, quit, cease, pull out of, pull(?= (?!(?:itself|through|ahead|away|back|even|level|the company|investors|buyers)\\b)(?:[\\w$.,\'-]+ ){1,6}?(?:out of (?!(?:trouble|debt|crisis|danger|a|its|the (?:red|hole|fire|mire|ditch))\\b)|off (?:the |its |all )?(?:shelf|shelves|market|roads?|air|menus?|line|sale|stores)\\b|from (?:(?:the|its|all|store|grocery|app|[\\w-]+\'s) ){0,2}(?:shelves|stores?|markets?|sale|service|menus?|roads?|schools?|sites?|catalog|lineup|lists?|kitchens?|hospitals?)\\b)), take(?= (?!(?:the|its) (?:stock|shares)\\b)(?:[\\w$.,\'-]+ ){1,6}?(?:out of (?:service|production|operation|use|circulation)|off (?:the |its |all )?(?:shelf|shelves|market|roads?|air|menus?|line|sale)|offline|down for (?:repairs|maintenance|work))\\b)', 'pay, repay, pay down, pay off, pay back, settle, refund, reimburse, compensate, credit(?= (?:[\\w-]+ )?(?:customers?|accounts?|users?|bills?|owners?|members?|subscribers?|drivers?)\\b), buy back, repurchase, return, redeem',
    'give, donate, contribute, award, grant, provide, set aside, hand out, pledge(?= (?:up to |about |another )?\\$?\\d)', 'recall, replace, repair, fix, update, upgrade, rebuild, convert, turn(?= [^,;]{1,40} into (?:an? |its )?(?:[\\w-]+ )?(?:homes?|apartments?|offices?|stores?|warehouses?|plants?|hotels?|parks?|schools?|museums?|labs?|studios?|housing)\\b), renovate, remodel, refurbish, redesign, modernize, overhaul, inspect, clean up, modify, retool, redevelop, refit, reconfigure, repurpose, retrofit',
    `raise, increase, lift, ramp up, step up, scale up, ${['boost', 'double', 'triple'].map(ofItsSize).join(', ')}`, `cut, reduce, lower, ${ofItsSize('halve')}`, 'swap, exchange', 'go ahead with, move ahead with, press ahead with, push ahead with, proceed with, go forward with, move forward with', 'change(?= (?:its|the) (?:[\\w-]+ ){0,2}(?:name|logo|rules?|recipe|formula|hours|schedule|labels?|packaging|terms|polic(?:y|ies)|address|menu|route|fees?|design)\\b)', 'move, shift, relocate, transfer, switch, consolidate', 'combine, merge, consolidate, integrate', 'split, split up, break up, separate', 'reorganize, restructure', 'rename, rebrand', 'report, publish, file, host, hold, present, disclose, announce, stage(?= (?:[\\w-]+ ){0,2}(?:shows?|events?|concerts?|races?|festivals?|plays?)\\b)', 'restate, revise, amend, correct',
    'appeal, fight, contest, challenge, oppose, go to court', 'sue, challenge, go to court', 'defend, fight, contest, respond(?= (?:to|in court|within|by|in writing|next|this|later)\\b)', 'make, produce, supply, manufacture, assemble, mine, drill, pump, harvest, refine, generate', 'supply, ship, deliver, export, distribute', 'import', 'test', 'develop, co-develop, design, engineer, create',
    'delay, postpone, put off, push back, hold off on, defer, slow(?= (?:[\\w-]+ ){0,3}(?:production|output|work|construction|hiring|spending|deliveries)\\b)', 'keep, retain, maintain, renew', 'review, study, examine, assess, evaluate, consider, explore, investigate, audit, check, monitor, oversee, supervise',
    'borrow, refinance, issue', 'sign, ratify, adopt, approve', 'join, partner with, team up with, work with, cooperate with', 'form, set up, establish, create', 'send, submit, provide, hand over, turn over, notify, contact, inform, mail', 'run, operate, manage, fly', 'use, deploy, install, adopt, fly',
    'seek, ask, apply, request, petition', 'pass on, pass along, charge, bill', 'show(?= (?:[\\w-]+ ){0,2}(?:ads?|commercials?|films?|movies?|games|matches|races|videos?)\\b), air(?= (?:[\\w-]+ ){0,2}(?:ads?|commercials?|shows?|movies?|films?|series|games|matches|races|episodes?)\\b), broadcast, stream', 'carry(?= (?:[\\w-]+ ){0,3}(?:passengers|freight|cargo|goods|gas|oil|crude|water|power|cars|containers|satellites?|astronauts)\\b), transport, haul', 'allow, permit, let', 'require', 'ban, bar', 'limit, cap, restrict, curb', 'receive, collect, accept, honor, take delivery of', 'finish, complete, wrap up', 'comply with', 'lend, finance, fund, guarantee', 'plead, testify',
    'demolish, tear down, raze, knock down', 'vacate, move out of', 'occupy, move into', 'reassign, redeploy, reallocate', 'rehire, call back', 'retrain', 'lock out', 'outsource, contract out', 'source', 'market, advertise', 'stockpile, store, restock', 'label, relabel, repackage', 'waive', 'withhold', 'hedge, insure', 'subsidize, sponsor',
    'streamline, simplify', `accelerate(?= ${AT_WORK}), speed up(?= ${AT_WORK})`, 'phase in', 'roll back', 'reroute, redirect, divert', 'schedule, reschedule', 'resubmit, refile', 'negotiate with, bargain with, meet with(?! (?:[\\w-]+ )?(?:success|failure|resistance|disaster|trouble|approval|skepticism|opposition|delays|losses)\\b), hold talks with', 'bid for, bid on', 'treat(?= (?:[\\w-]+ ){0,2}(?:patients|water|waste|sewage|animals|soil)\\b), enroll, vaccinate, screen', 'connect(?! with\\b), hook up', 'conduct, carry out, perform(?= (?:[\\w-]+ ){0,3}(?:tests?|checks?|repairs?|work|surger(?:y|ies)|inspections?|maintenance|audits?|reviews?|upgrades?)\\b)',
    'assign', 'arrange, line up(?! for\\b)', 'tighten(?= (?:[\\w-]+ ){0,2}(?:rules|limits|checks|standards|polic(?:y|ies)|controls|security|bolts)\\b)', 'loosen(?= (?:[\\w-]+ ){0,2}(?:rules|limits|standards|polic(?:y|ies)|controls|bolts)\\b)', 'park(?= (?:[\\w-]+ ){0,3}(?:jets?|planes?|aircraft|trucks?|ships?|cars|buses|trains)\\b), ground(?= (?:[\\w-]+ ){0,3}(?:jets?|planes?|aircraft|fleet)\\b)',
    'paint, repaint', 'bury(?= (?:[\\w-]+ ){0,3}(?:lines?|cables?|pipes?|pipelines?|wires?)\\b), lay(?= (?:[\\w-]+ ){0,4}(?:pipes?|pipelines?|cables?|tracks?(?! for\\b)|lines|fiber|bricks|asphalt)\\b), string(?= (?:[\\w-]+ ){0,3}(?:lines?|cables?|wires?)\\b)', 'plant(?= (?:[\\w-]+ ){0,3}(?:trees?|crops|corn|seeds?(?! of\\b)|acres|soybeans|wheat|cotton)\\b)', 'plug(?= (?:[\\w-]+ ){0,3}(?:wells?|leaks?|holes?(?! in (?:its|the) (?:[\\w-]+ )?(?:budget|balance|finances|books|accounts|business|results|plan|strategy)\\b))\\b)', 'recycle, reuse', 'house', 'attend, visit', 'skip', 'survey, poll', 'enforce',
    'fulfill, fill(?= (?:[\\w-]+ ){0,3}(?:orders|jobs|posts|seats|positions|openings|prescriptions)\\b)', 'enter(?= (?!(?:a|the) (?:bear|bull)\\b)(?:[\\w-]+ ){0,4}(?:markets?|business)\\b)', 'focus on, concentrate on', 'share(?= (?:[\\w-]+ ){0,2}(?:data|information|records|details|recordings|plans|designs)\\b)', 'dig(?= (?:an?|the|its|two|three|four|new|more|\\d+) (?!hole for )), dredge, widen(?= (?:[\\w-]+ ){0,2}(?:roads?|canals?|ports?|channels?|highways?|bridges?|harbors?|streets?|lanes?|tunnels?)\\b)', 'bake, brew, bottle, package',
    'write off, write down, take a charge, take a one-time charge, take a pretax charge, take a write-down, book a charge, book a one-time charge, book a pretax charge, record a charge, record a one-time charge, record a pretax charge, take the charge, book the charge, record the charge',
  ]),
  /** What a company does to its rivals only in a figure of speech, as an act, as an aim or as what comes of one. */
  triumph: 'crush, dominate, outdo, outmuscle, outsmart, trounce, conquer, vanquish, overpower, overwhelm, humble, humiliate, silence, dethrone, topple, overtake, outpace, outflank, leapfrog, dazzle, impress, clobber, smother, annihilate, cripple, corner(?= (?:the|its|a) )',
  /** What an act is done to only in a figure of speech: "close the gap", "raise the bar", "repair its image". */
  figures: 'streak, slump, skid, rout, pace, patience, eyebrows, mood, reputation, headlines, woes, troubles, advantage, footing, fortunes, fate, nerve, (?<!\\b(?:an?|the) (?:[\\w-]+ )?)trust, trust(?= of\\b), confidence, faith, hopes, odds, tide, storm, corner(?! (?:stores?|shops?|offices?|lots?|sites?)\\b), corners, ends meet, moat, decline, descent, obituary, grave, luck, (?<!\\b(?:renam(?:e|ing)|call(?:ing)?|insur(?:e|ing)|delist(?:ing)?|defend(?:ing)?) )(?:itself|themselves), momentum, pain, misery, gloom, low, lows, blow, its price, comeback, turnaround, recovery, rebound, rally, collapse, downfall, defeat, boost, jolt, welcome, shock, beating, promise, promises, moment, dream, dreams, mess, era, frontier, frontiers, horizon, horizons, new page, new heights, windfall',
  /** And plain things that make one only with these verbs: "raise the bar", never "open a bar"; "drag its feet", never "lay 900 feet of pipe". */
  figuresWith: Object.freeze({
    door: 'open, reopen, close, shut, slam, leave, keep, hold, show', bar: 'raise, lower, lift, set, move, clear', 'the stakes': 'raise, up, increase, lift, double', chapter: 'launch, add, finish, open, close, start, begin, turn, write, end, enter',
    lead: 'take, take over, hold, keep, maintain, extend, expand, enlarge, cede, surrender, restore, lose, widen, build, defend, retake, regain, increase, grow, narrow, cut, protect, lengthen, give up, stretch, establish, open up, blow, follow, grab, seize, claim, hand over, double, retain',
    image: 'polish, improve, update, refresh, overhaul, modernize, raise, create, burnish, repair, fix, clean up, rebuild, restore, change, hurt, boost, lift, tarnish, protect, defend, build', crown: 'take, take over, win, lose, keep, hold, claim, wear, retake, defend, retain, seek, chase',
    edge: 'create, provide, offer, restore, give up, hone, lose, gain, keep, hold, sharpen, dull, give, take, find, regain, maintain, retain, build, extend, get, have, blunt, seek', 'its feet': 'drag, find, keep, put, hold, shuffle', wheels: 'spin, start, keep, stop, grease, set, put, turn', heels: 'drag, dig in, dig, cool, click, kick up', tail: 'turn, chase, twist', figure: 'cut',
    balance: 'strike, tip, upset, find, lose, keep, restore, shift, hold, redress, disturb, seek', ground: 'take, retake, hold, gain, lose, break(?! ground (?:on|in|at|for|near)\\b), cover, make up, stand, give, give up, cede, win, recover, regain, find, prepare, lay, keep', needle: 'move, shift, thread, budge, turn', steam: 'lose, gain, pick up, gather, build, run, run out of, blow off, let off, get up',
    heat: 'turn up, turn down, keep, put, feel, take, beat, raise, add, bring, crank up, escape, dial up, lift, increase', 'head, heads': 'turn, keep, hold, lose, raise, lift, hide, bury, bang, scratch, shake, rear, duck', ball: 'drop, play, carry, keep, start, run, hit, move, put, pick up, get, set, take, fumble', roof: 'raise, lift, hit, shake, blow, bring down',
    top: 'reach, return, stay, hold, keep, come out, take, get, go over, end, finish', leader: 'stay, remain, become, beat, catch, follow, challenge, fight, chase, overtake, trail, unseat, join, topple', grip: 'tighten, loosen, keep, hold, lose, strengthen, extend, get, take, relax, maintain, retain, regain', damage: 'do, limit, undo, contain, control, cause, stop, reduce, cut, survey, heal', 'damage to (?:its|the) (?:[\\w-]+ )?(?:image|name|brand|reputation|standing)': 'repair, fix, undo, mend, heal',
    dust: 'bite, kick up, gather, shake off, settle, raise', act: 'clean up, get, put on, keep up, play', 'slide, slides': 'stop, end, halt, slow, extend, pause, cut, reverse, arrest, break, stem, continue, start, begin, resume, deepen, snap', gap: 'close, narrow, fill, bridge, widen, plug, leave, reduce, cut, trim, eliminate, extend, expand, open, create, increase, shrink, cover, exploit',
    problems: 'create, make, end, stop, leave, cut, reduce, add, eliminate, remove, put off, build, double, cause, solve, bring, have, face, ease, escape, hide, bury, pass on, inherit, compound', concerns: 'raise, ease, calm, allay, end, cut, reduce, lift, create, add, lower, double, leave, put off, stoke, fuel, soothe, quiet, spark, shrug off, dismiss, heighten', 'mistake, mistakes': 'make, repeat, avoid, regret, hide',
    way: 'make, cut, fight, find, pave, give, lose, lead, light, clear, work, feel, force, buy, claw, ease, open, win, elbow, muscle, know, bull', history: 'make, rewrite, repeat, escape, defy', waves: 'make, catch, ride, send', sense: 'make, show, see, talk', trouble: 'make, create, avoid, buy, borrow, invite, court, cause, brew, store up, end in, run into, spell, face, head for, get into, stay out of', future: 'build, secure, shape, reshape, create, fund, finance, buy, ensure, own, mortgage, start, begin, open, launch, make, safeguard, protect, design',
    winner: 'back, pick, launch, build, buy, make, create, produce, stay, keep, introduce, develop, have, find, release, roll out, offer, sell', 'top spot': 'occupy, take, hold, keep, claim, reach, win, lose, seek, grab, retain, retake, regain', 'bet, bets': 'hedge, place, make, double, spread, raise, cut, win, lose', beat: 'skip, miss', barriers: 'tear down, knock down, break down, lower', judgment: 'withhold, reserve, pass',
    appetite: 'whet, curb, lose, dull, sate, satisfy, feed, test, keep, cut', 'trick, tricks': 'reuse, use, try, play, pull', 'story, stories': 'repackage, change, tell, sell, rewrite', picture: 'paint, change, complete, cloud, darken, brighten', gains: 'roll back, erase, hold, keep, extend, give up, give back, cut, trim, lock in, make, book, take', attention: 'divert, draw, turn, pay, shift, focus, hold, grab, keep, get, attract, win, call', rescue: 'arrange, seek, need, await',
    goodwill: 'build, restore, keep, lose, win, earn, burn, spend, regain, rebuild, create, buy, use up',
  }),
  /** The job someone holds, and what people do in one. */
  job: 'chief, CEO, CFO, COO, president, chairman, chairwoman, chair, director, directors, treasurer, officer, executive, head, adviser, advisor, founder, successor, controller, counsel',
  jobChange: 'succeed, succeeds, succeeding, replace, replaces, replaced, replacing, take over, takes over, taking over, took over, become, becomes, becoming, join, joins, joined, joining, step down, steps down, stepping down, stepped down, step aside, retire, retires, retired, retiring, resign, resigns, resigned, leave, leaves, leaving, depart, departs, departing, stay on, stays on, staying on, serve, serves, serving, name, named, appoint, appointed, elect, elected, hire, hired, promote, promoted, picked, chose, chosen, tapped, successor, start, starts, starting, return, returns, returning',
  /** What is arranged to be done with a thing: "will be called", "will be based in". Never what befalls it: "will be hurt", "will be squeezed". */
  arranged: 'listed, delisted, cancelled, canceled, converted, exchanged, issued, split, called, named, renamed, known, based, headquartered, led, run, headed, overseen, managed, listed, owned, held, paid, made(?= (?:in|at|by|from|of|with|available|public)\\b), built, assembled, done, added, moved, sold, bought, acquired, taken over, taken private, offered, closed, shut, opened, reopened, merged, combined, replaced, succeeded, used, delivered, shipped, supplied, produced, installed, repaired, refunded, notified, phased out, retired, converted, transferred, financed, funded, heard, published, laid off, eliminated, suspended, removed, withdrawn, discontinued, demolished, released, recalled',
  body: 'court, judge, jury, agency, regulator, regulators, commission, commissioners, committee, board, panel, tribunal, council, ministry, minister, department, government, authority, watchdog, bureau, administration, senate, house, congress, parliament, lawmakers, senators, president, governor, central bank, federal reserve, fed',
  bodyAct: 'rule, decide, vote, hear, meet',
  bodyActNoun: 'ruling, decision, vote, hearing, meeting',
  // --- advice
  trade: 'buy, sell, hold, add, trim, avoid, wait, short, own, accumulate, dump, ditch, exit, unload, offload, liquidate, shed, shun, rebuy, resell, skip, keep, grab, chase, reduce, cover, invest',
  trading: 'buying, selling, holding, holding on, holding off, adding, trimming, avoiding, waiting, shorting, owning, accumulating, dumping, exiting, keeping, chasing, reducing, staying, staying put, investing, sitting tight, sitting out, sitting still, doing nothing, taking profits, getting out, getting in, getting rid, cutting back, scaling back, scaling in, lightening up, letting go, moving on',
  order: 'take profits, take profit, take some profits, take gains, take some gains, take money off, take some money off, take a position, take a stake, take a loss, take losses, take the loss, take cover, take advantage, take a look, take a pass, stay away, stay clear, stay out, stay put, stay on the sidelines, stay invested, stay long, stay short, stay patient, stay cautious, stay with, stay the course, steer clear, get out, get in, get rid, get long, get short, get back in, go long, go short, go easy, go slow, go slowly, go all in, go elsewhere, lighten up, load up, stock up on, scoop up, snap up, pick up shares, pick up some, double down, lock in, cash in, cash out, book profits, book gains, bail, pare, scale in, scale into, scale out, scale back, average down, average in, be patient, be careful, be cautious, be wary, be ready, be prepared, be quick, look elsewhere, look to buy, look to sell, look to add, think twice, consider, let this, let it, let go, let profits, let winners, leave it, move on, switch out, switch into, rotate, hedge, protect gains, protect profits, stick with, stick to, stand aside, stand pat, stand clear, sit tight, sit out, sit this, sit on, give it time, give it a, pass on, beware, forget it, use the, use this, use any, step aside, step away, step in, run from, walk away, start buying, start selling, start a position, stop buying, stop selling, stop owning, pile in, pile into, jump in, jump on, dive in, nibble, tread carefully, tread lightly, proceed with caution, cut losses, cut exposure, cut back on, cut your, act now, hang on, hold off, hold on, hold tight, watch from',
  /** A verb that opens an order when an object or a place follows it at once ("Look past the report", "Ride it out"). */
  opener: 'look, do, ride, pick up, sit, keep, get, give, go, take, watch, use, stay, lock, cut, leave, let, put, be, make, start, stop, think, treat, turn, walk, run, step, stand, steer, stick, swap, switch, raise, build, pass, play, protect, ignore, forget, remember, respect, consider, check, choose, book, count, enter, find, focus, follow, hedge, join, jump, nibble, place, prepare, rotate, stash, tread, trust, wait, bet, move on, ease, scale, average, load, pile, bail, resist, seize, act, brace, beware, dare, double, mind, note, own, set, try, view, weigh, bring, call, park, lean, shift, tuck, save, spread, limit, mark',
  holder: 'investors, investor, holders, holder, shareholders, shareholder, stockholders, traders, trader, owners, anyone, everyone, those, clients, funds, savers, bulls, bears, we, players, readers, buyers of the stock, buyers of the shares, new buyers, new money',
  rating: 'buy, sell, hold, neutral, outperform, underperform, overweight, underweight, equal weight, equal-weight, market perform, sector perform, accumulate, reduce, strong buy, strong sell',
  // --- value: a word that is one wherever it stands, and a judgment after "is" or "looks"
  value: 'overvalued, over-valued, undervalued, under-valued, overpriced, underpriced, mispriced, overbought, over-bought, oversold, over-sold, bullish, bullishly, bullishness, bearish, bearishly, bearishness, overdone, over-done, overblown, overhyped, overreacted, over-reacted, overreaction, overextended, priced for perfection, fairly valued, fairly priced, fully valued, fully priced, richly valued, richly priced, priced richly, cheaply valued, cheaply priced, priced cheaply, attractively valued, attractively priced, value trap, value play, value stock, deep value, dirt cheap, undervaluation, overvaluation, bulls, bears, dead money, falling knife, on the cheap, a bargain, a steal, fundamentals, core holding, price-to-earnings, price to earnings, price-to-sales, price-to-book, P/E, earnings multiple, crown jewel, crown jewels, cash cow, cash cows, white elephant, white elephants, house of cards, sinking ship, time bomb, money pit, basket case, sleeping giant, diamond in the rough, gold mine for',
  judgment: 'cheap, cheaper, cheapest, inexpensive, expensive, pricey, pricy, dear, costly, rich, attractive, unattractive, compelling, tempting, appealing, reasonable, fair, right, wrong, full, stretched, extended, frothy, overheated, toppy, bloated, lofty, underrated, overrated, underappreciated, overlooked, misunderstood, strong, stronger, weak, weaker, solid, sound, healthy, safe, safer, risky, riskier, vulnerable, fragile, shaky, robust, resilient, promising, impressive, excellent, great, good, bad, better, worse, best, worst, poor, terrible, awful, worrying, troubling, alarming, disappointing, encouraging, positive, negative, favorable, unfavorable, favourable, unfavourable, constructive, ominous, excessive, exaggerated, extreme, unwarranted, warranted, unjustified, justified, undeserved, unearned, deserved, irrational, premature, harsh, bargain, steal, gift, bubble, winner, loser, value, mess, mistake, broken, doomed, tired, battered, beaten-down, beaten down, washed out, loved, hated, unloved, worthless, in trouble, in the price, in the stock, in great shape, in good shape, in bad shape, on sale, a deal, a catch, a trap, a gem, built to last, built for, alive and well, out of favor, out of favour, in favor, in favour',
  forIt: 'good, bad, great, terrible, positive, negative, better, worse, welcome, unwelcome, helpful, harmful, damaging, painful, healthy, favorable, unfavorable, favourable, unfavourable, encouraging, discouraging, worrying, troubling, ominous, promising, big, major, bullish, bearish, tough, hard',
  /** What is said of something the company did: "a long overdue fix", "the cut is an admission of defeat". */
  ofAnAct: 'smart, wise, clever, foolish, dumb, rash, bold, sensible, shrewd, reckless, desperate, timely, costly, overdue, long overdue, long-overdue, belated, hasty, drastic, painful',
  anActAs: 'mistake, misstep, blunder, gamble, masterstroke, no-brainer, last resort, act of desperation, leap of faith, admission of defeat, admission of failure, admission of weakness, step back, step backward, step forward, step in the right direction, step in the wrong direction',
  blow: 'blow, setback, boost, plus, minus, negative, positive, mark, black mark, knock, vote of confidence, headwind, tailwind, catalyst, win, warning, concern, worry, problem, threat, risk, relief, lift, drag, test, sign, victory, defeat, black eye, shot in the arm, windfall, coup, godsend, lifeline, bonanza, triumph, disaster, nightmare, gift, reprieve, feather in its cap, non-event, nonevent, sideshow, game changer, game-changer, turning point, wake-up call, watershed, milestone, humiliation, embarrassment, vindication, gold mine, reality check',
  /** What a company plainly IS. Anything else after "the company is" is a judgment of it. */
  companyIs: 'based, under investigation, under review, under contract, under scrutiny, under a, under an, under the, under new, under orders, in talks, in court, in default, in dispute, in a dispute, in a lawsuit, in a legal, in a court, in compliance, in breach, in violation, in receivership, in bankruptcy, in negotiations, in discussions, in contact, in the process, in the middle of, in its, on track, on course, on schedule, on pace, on strike, on notice, on trial, on the list, at fault, at odds, at work, at issue, among, part of, due, set, about, able, unable, open, closed, owed, known, built, held, sold, bought, made, run, led, hit, cut, paid, shut, put, left, sued, short of, short on, behind the, behind on, ahead of, up, down, subject, responsible, party, eligible, bankrupt, insolvent, private, public, profitable, unprofitable, exempt, free of, free to, willing, ready, likely, unlikely, to, aware, certain, sure, absent, back in, back at, without, still in, home to, close to, near, one of, out of parts, out of stock, out of cash, out of money, out of time',
  aThing: 'maker, manufacturer, supplier, seller, retailer, producer, provider, owner, operator, customer, client, member, defendant, plaintiff, party, unit, subsidiary, sponsor, partner, distributor, bidder, buyer, holder, shareholder, employer, lender, parent, subject, target of',
  /** What a company plainly is doing, beside its acts: "is suing Haier", "is looking into the fires". */
  atWork: 'following (?=(?:a |its |two |three |several )?(?:rivals?|competitors?)\\b), being (?=(?:acquired|bought by(?! (?:[\\w-]+ ){0,3}(?:funds?|investors?|traders?|holders?|buyers?|hunters?|insiders?|shoppers)\\b)|taken (?:over|private)|sold to|sued|investigated|probed|audited|fined|split|merged|renamed|moved|delisted|liquidated|wound down)\\b), clearing (?!the (?:way|path|decks?|air|bar|hurdles?)), installing, modernizing, reorganizing, restructuring, consolidating, integrating, separating, relocating, winding down, scaling back, updating, revising, auditing, checking, inspecting, notifying, contacting, informing, warning, storing, stockpiling, importing, exporting, renting, financing, refinancing, funding, issuing, redeeming, distributing, promoting, interviewing, billing, crediting, cooperating, complying, denying, partnering, teaming up, marketing, advertising, sponsoring, disclosing, restricting, expecting, forecasting, projecting, predicting, anticipating, estimating, targeting, guiding, planning, aiming, hoping, intending, preparing, suing, seeing, investigating, probing, looking into, looking at, looking for, considering, weighing, exploring, studying, working on, working with, working to, talking, negotiating, seeking, asking, using, operating, training, spending, trying, developing, designing, helping, urging, telling, blaming, disputing, issuing, meeting, taking, putting, losing customers, losing sales, losing orders, losing money, losing workers, losing market share, facing',
  /** What a company does well or badly, after "is": "is struggling", "is losing ground". */
  doing: 'getting, doing, feeling, sinking, slipping, fading, falling, rising, climbing, recovering, rebounding, struggling, flying, soaring, improving, performing, shining, stumbling, floundering, thriving, booming, surging, crumbling, bleeding, drowning, treading, punching, firing on, cruising, coasting, crushing, lagging, trailing, outperforming, underperforming, turning around, turning the, turning it, showing signs, showing strength, showing weakness, showing cracks, running low, running hot, running on, losing ground, losing steam, losing its, losing the, losing a(?! (?:[\\w-]+ ){0,2}(?:contract|customer|client|supplier|license|lease|tenant|seat|permit|order|director)\\b), winning the, winning a, catching up, playing catch-up, playing catch up, fighting for, losing momentum, gaining ground, gaining momentum, gaining steam, paying off, sitting pretty, standing tall, hanging on, hanging in, holding up, holding its own, digging, trading below, trading above, trading for, trading like, riding a, riding the, riding high, cornering, cashing in, reaping, milking, coining',
  // --- the plan
  casework: 'thesis, theses, bull case, bear case, bullish case, bearish case, investment case, long case, short case, buy case, sell case, upside case, downside case, trade idea, investment idea, stock idea, growth story, turnaround story, recovery story, comeback story, equity story, investment story, bull story, bear story, bullish view, bearish view, bull view, bear view, investment view',
  bears: 'strains, supports, weakens, strengthens, undercuts, undermines, backs, confirms, challenges, tests, contradicts, fits, matches, breaks, hits, hurts, helps, dents, damages, shakes, questions, reinforces, bolsters, validates, invalidates, proves, disproves, changes, goes against, bears on, speaks to, rests on, cuts against, backs up, adds to, adds weight to, lends weight to, lends support to, pokes a hole in, pokes holes in, punches a hole in, punches holes in, puts a hole in, knocks a hole in, chips away at, takes away, removes, kills, ends, sinks, wrecks, ruins, upends, complicates, clouds, erodes, props up, shores up, is at odds with, is in line with, sits well with, squares with, agrees with, clashes with, runs against, runs counter to, works against, takes a leg from, bad for, good for, strain, support, weaken, strengthen, undercut, undermine, challenge, contradict, reinforce, bolster, go against',
  reasoned: 'reason, reasons, argument, view, premise, assumption, logic, theory, story, narrative, storyline, rationale, reasoning, bet, call, trade, position, conviction, idea, case',
  /** What only a judge of it says the company does, in the present: "stands out", "struggles". */
  shines: 'lost control of its, loses control of its, hit the jackpot, hits the jackpot, smells, bet the company, bet the farm, bet the house, bets the company, bets the farm, snatched, snatches, stole a march, steals a march, stole the show, steals the show, pulled off, pulls off, nailed, nails, rolls the dice, rolled the dice, doubles down, doubled down, went all in, goes all in, cashes in, cashed in, dropped the ball, drops the ball, missed the boat, misses the boat, turned the page, turns the page, overpaid, overpays, caved, caves, blinked, blew it, botched, bungled, fumbled, struck it rich, strikes it rich, struck gold, strikes gold, got the better of, gets the better of, came out ahead, comes out ahead, came out on top, comes out on top, won out, lost out, stands out, stand out, shines, struggles, suffers, thrives, stumbles, falters, flounders, excels, disappoints, impresses, languishes, lags, trails, lacks, outperforms, underperforms, outshines, leads the pack, leads the way, needs an?(?! (?:[\\w-]+ ){0,2}(?:license|licence|permit|waiver|approval|go-ahead|majority|quorum|visa)\\b), needs the(?! (?:[\\w-]+ ){0,3}(?:approval|consent|permission|backing|votes?|go-ahead)\\b), needs new, needs more, needs to, needs its, needs \\w+ to, finds itself, walks a, keeps disappointing, keeps struggling, keeps stumbling, keeps failing, keeps falling short, keeps slipping, keeps winning(?! \\w), keeps delivering(?! \\w), keeps impressing, keeps surprising, keeps getting, can\'t catch a break, cannot catch a break, can do no right, can do no wrong, sits on, sits in, sits at, holds its own, punches above, ticks all, checks all, stands on, stand on, skates on, skating on, teeters, teetering, totters, wobbles, treads on, limps, hobbles, sleepwalks, buckled, buckles, crumbled, crumbles, cracked under, rolled over for, rolls over for, outstayed its, overstayed its, overreached, overreaches, overplayed, overplays, overpromised, overpromises, underdelivered, miscalculated, misjudged, misread, misreads, backpedaled, flip-flopped, sold itself short, sells itself short, hit reverse, ran circles, runs circles, has only itself, has nobody, has no one but, chose well, chose badly, chose wisely, chose poorly, acted (?:well|badly|wisely|poorly|rashly|hastily|smartly), deserved',
  /** What comes of a thing, never a deed of the company's: behind an act it is the writer's forecast ("… and save millions", "…, freeing cash"). */
  comesOfIt: 'miss, beat, lose, grow, shrink, weaken, strengthen, soften, slow, improve, suffer, struggle, recover, narrow, widen, ease, cool, worsen, hurt, harm, dent, lag, stall, benefit, save, free, spare, pad, squeeze, pressure, strain, erode, drag, fuel, threaten, weigh, trigger, deepen, restore, revive, reward, punish, boost, help, prosper, thrive, survive, emerge, win, profit, signal, suggest, mean, prove, pave, burn, drain, preserve, conserve',

  /** Figures of speech, by where they come from. None of them reports a thing, though the item prints it: "took it on the chin", "is on thin ice". One an item may mean as it stands is no such one: it goes below. */
  everyday: Object.freeze({
    body: 'takes? it on the chin, took it on the chin, nose to the grindstone, neck and neck, (?:sticks|stuck) its neck out, skin of its teeth, skin in the game, armed to the teeth, long in the tooth, smells? blood, blood in the water, turn(?:s|ed|ing)? a blind eye, eye to eye, eye on the ball, splitting hairs, flex(?:es|ed|ing)? its muscles?, no stomach for, spineless, on its knees, knee-jerk, lick(?:s|ed|ing)? its wounds, salt in the wound, elbow room, fingers crossed, point(?:s|ed|ing)? (?:a|the) finger, through its fingers, under its thumb, slap on the wrist, on deaf ears, a deaf ear, up to its ears, (?:gets?|got|getting) cold feet, back on its feet, feet of clay, on the (?:wrong|back|front) foot, itself in the foot, (?:foot|toe) in the door, dead on its feet, dips? a toe, dipped a toe, on its toes, (?:digs|dug|digging) in its heels, down at heel, last legs, tail between (?:its|his|her|their) legs, a leg up, leg to stand on, lip service, underbelly, belly up, gut punch, gut-wrenching, breath of fresh air, finger on the pulse, red-handed, whip hand, upper hand, (?:folded|overplayed|tipped|showed|shows|plays|played|forced) (?:its|his|her|their) hand, in (?:steady|safe|good) hands, hands (?:are |is )?tied, hand over fist, (?:hat|cap) in hand, jaw-dropping, eye-popping, eye-watering, (?:falls?|fell|falling|flat) on its face, a (?:brave|straight) face, saves? face(?=[.,;!?]|$| (?:with|by|in|as|after)\\b), saved face(?=[.,;!?]|$| (?:with|by|in|as|after)\\b), (?:loses?|losing|lost) face(?=[.,;!?]|$| (?:with|by|in|as|after)\\b), face the music, faces the music, back (?:is )?(?:to|against) the wall, (?:turn(?:s|ed|ing)?) (?:its|their|his|her) back, behind (?:its|their|his|her) back, its stride, around its neck, nose to spite, first blood, new blood, to the bone(?=[.,;!?]|$), (?:holds?|holding|held) its (?:breath|nose), cut-?throat, thin-skinned, half-hearted, thick skin',
    beasts: 'paper tiger, tiger by the tail, wolf at the door, crying wolf, elephant in the room, lame duck, sitting duck, golden goose, wild goose chase, goose is cooked, (?:come|came|coming) home to roost, dark horse, dead horse, one-trick pony, high horse, cart before the horse, top dog, underdogs?, in the doghouse, dog-eat-dog, cat and mouse, herding cats, cat (?:is |was )?out of the bag, smells? a rat, rat race, rabbit hole, snake oil, can of worms, hornet\'s nest, head in the sand, monkey on (?:its|his|her|their) back, scapegoats?, canary in (?:a|the) (?:coal ?)?mine, bull in a china shop, bull by the horns, sacred cow, cash cow, black sheep, lambs? to the slaughter, swan song, snail\'s pace, eats? crow, (?:eat|eats|ate|eating|eaten) [\\w.\' -]{1,30} alive, ahead of the pack, lion\'s share, swimming with sharks',
    home: '(?:throws?|throwing|threw|thrown) in the towel, (?:sweeps?|swept|sweeping) [\\w.\' -]{1,30} under the rug, the rug out from, (?:is|are|be|spells?|means?) curtains for, final curtain, curtain (?:falls|fell|comes down|came down), smoke and mirrors, house in order, house of cards, genie (?:is |was )?out, gloves (?:are|were|came|come) off, hand in glove, kid gloves, out of (?:its|a|the) hat, hats off, shaking in its boots, its (?:own )?bootstraps, the other shoe, shoes to fill, (?:aces?|tricks?|something|anything|cards?) up its sleeves?, purse strings, cupboard is bare, (?:hangs?|hanging|hung) by a thread, needle in a haystack, moves? the needle, moved the needle, (?:leaves?|left|leaving) [\\w.\' -]{1,30} in the dust, bites? the dust, bit the dust, dust settle[sd]?, (?:g[ai]ve|gives|giving) away the store, mind(?:s|ed|ing)? the store, (?:is|are|was|were|be|remains?|such|of|inherits?|inherited|leaves?|left|made) a (?:[\\w-]+ )?mess, in a mess, last straw, the short straw, at straws, wet blanket, nail in (?:its|the|their|his) coffin, hits? the nail on, to the drawing board, burn(?:s|ed|ing|t)? the furniture, the family silver, the crown jewels?',
    table: '(?:is|was|be) a piece of cake, takes? the cake, icing on the cake, pie in the sky, slice of the pie, piece of the pie, humble pie, gravy train, saved? its bacon, eggs in one basket, egg on (?:its|his|her|their) face, (?:ate|eats?|eating|eaten) (?!(?:their|his|her|the|an?)\\b)[\\w.\' ]{1,25} lunch, on its plate, in a pickle(?=[.,;!?]|$| (?:over|after|with|as|because)\\b), bean counters?, hill of beans, spill(?:s|ed) the beans, cherry on (?:top|the cake), lemons into lemonade, bitter pill, sour grapes, low-hanging fruit, (?:taste|dose) of its own medicine, sweet spot, over a barrel, scrap(?:es|ed|ing) the barrel, bottom of the barrel, pays? the piper, paying the piper, feast or famine, more than it (?:could|can) chew, sugar-coat\\w*, half-baked, cookie-cutter, cherry-pick\\w*, small potatoes, hot potato, bread and butter',
    ground: 'roar(?:s|ed|ing)? back, mountain to climb, uphill (?:battle|struggle|fight|climb), slippery slope, rock bottom, turn(?:s|ed|ing)? (?:a|the) corner(?=[.,;!?]|$| (?:in|with|after|this|last|and)\\b), itself into a corner, pay dirt, out of the woods, forest for the trees, (?:is|are|was|were|stands?|stood|sits|finds? itself) at a crossroads(?=[.,;!?]|$), light at the end of, square one, burn(?:s|ed|ing|t)? (?:its|all its|their|his|her|all) bridges, bridge too far, (?:runs?|ran|running) circles around, (?:finds?|found|finding|regains?|regained|regaining|lost|loses?|losing|keeps?|kept) its footing, the (?:moral )?high ground, shaky ground, losing ground, lost ground(?=[.,;!?]|$| (?:to|in|on|as|after|against|this|since|again)\\b), no man\'s land, tip of the iceberg, kick(?:s|ed|ing)? the can, abyss, quicksand, at a crossroads, cut(?:s|ting)? corners',
    road: '(?:spins?|spinning|spun) its wheels, (?:takes?|took) a back seat, on fumes, full steam, out of steam, pedal to the metal, (?:runs?|ran|running) on empty, crash and burn(?=[.,;!?]|$), too close to the sun, against the clock, bandwagon, flying blind, on a wing and, clip(?:s|ped) its (?:own )?wings, spreads? its wings, road to nowhere, a (?:soft|rough|bad) patch, tailspin, joyride, wing and a prayer, down the drain',
    sea: 'rearrang(?:es|ed|ing) (?:the )?deck chairs, (?:that|the) ship has sailed(?=[.,;!?]|$), jump(?:s|ed|ing)? ship, walk(?:s|ed|ing)? the plank, rock(?:s|ed|ing)? the boat, in the same boat, (?:miss|missed|misses) the boat, drop in the (?:ocean|bucket), all hands on deck, (?:uncharted|troubled) waters?, tread(?:s|ing)? water, head above water, out of (?:its|his|her|their) depth, in over its head, off the deep end, sink or swim, against the tide, tide (?:is|has) turn\\w*, tide turned, (?:rides?|riding|rode) (?:a|the) wave, making waves, makes? waves, fishing expedition, takes? the bait, line and sinker, wind (?:in|out of|at) its (?:sails|back), smooth sailing, plain sailing, batten(?:s|ed|ing)? down, sinking ship, uncharted, (?:is|are|was|were|be|looks?) dead in the water',
    battle: 'bit(?:es|ten)? the bullet, biting the bullet, dodg(?:es|ed|ing) (?:a|the) bullet, silver bullet, magic bullet, circl(?:es|ed|ing) the wagons, knives are out, sword of damocles, (?:falls?|fell) on its sword, on the warpath, war of words, smoking gun, the big guns, sticks? to its guns, stuck to its guns, jump(?:s|ed|ing)? the gun, hired gun, baptism of fire, irons in the fire, insult to injury, hatchet (?:job|man), axe to grind, bur(?:y|ied) the hatchet, scorched earth, last stand, the spoils, bloodbath, bloodletting, own goal, to the wolves, for its life, across the bow, under siege, in the trenches, bloody nose, last-ditch, casualty of, collateral damage',
    game: '(?:rolls?|rolled|rolling) the dice, roll of the dice, loaded dice, poker face, missed a trick, hail mary, knockout (?:blow|punch), (?:takes?|took|taken|taking) a (?:beating|pounding|hammering|drubbing|thrashing), moved? the goalposts, trump card, talks? a good, talking a good, ahead of the game(?=[.,;!?]|$), behind the eight ball, drops? the ball, dropped the ball, ball is in (?:its|their|the|[\\w.]+\'s) court, whole new ball ?game, crapshoot, long shot, one-horse race, hot streak, second wind, (?:has|have|had|holds?|held|holding) all the cards, cards (?:are|is) stacked, close to its (?:chest|vest), (?:its|their|[\\w.]+\'s) bluff, comeuppance, fall guy, last laugh, laughing (?:all|stock), laughingstock, for broke, winner takes all, zero-sum, blame game, punch-drunk, sucker punch, below the belt, on the ropes, against the ropes, musical chairs, the hot seat, catch-22, all bets are off, slam dunk, curveball, bullseye, coin toss, tug of war, level playing field',
    weather: 'gathering storm, perfect storm, silver lining, rain(?:s|ed|ing)? on its parade, on thin ice, in (?:a )?free-? ?fall, powder keg, tinderbox, dark days, light of day, false dawn, into the sunset, out in the cold, lightning in a bottle, lightning strikes? twice, bolt from the blue, out of the blue, day in the sun, steal(?:s|ing)? its thunder, stole its thunder, winter is coming, under a cloud(?=[.,;!?]|$), whirlwind, short fuse',
    stage: 'cautionary tale, sad tale, sideshow, honeymoon is, shotgun wedding, a match made, always the bridesmaid, devil\'s (?:advocate|bargain), holy grail, (?:fall|falls|fell|fallen|falling) from grace, pulls? the strings, whistl(?:es|ed|ing) (?:past the|in the dark), glory days, best days (?:are|were|lie) (?:behind|ahead|over|gone|past|still), a shadow of (?:its|his|her|their|the|what), no happy ending, off its throne, (?:is|was|were|become|became|into) a (?:farce|fiasco|circus), a fiasco, fig leaf, messy divorce, brave face, a tragedy for',
    sickbed: 'bitter medicine, on its deathbed, growing pains, cold sweat, rude awakening, asleep at the switch, a nightmare, pipe dream, in rude health, picture of health, a basket case, dead man walking, last gasp, walking wounded, wake-up call, cure-all, panicked, panics, shot in the arm, clean bill of health, in a panic',
    signs: 'alarm bells, warning bells, writing (?:is )?on the wall, speaks? volumes, spoke volumes, read(?:s|ing)? (?:the )?tea leaves, an? (?:good |bad |ill )?omen, dead giveaway, sign of the times, a far cry, light years (?:ahead|behind|away|from), the least of (?:its|their|his|the company\'s) (?:worries|problems|troubles|concerns), bad to worse, fortunes, plight, woes, on borrowed time, (?:is|are|be|was|were|looks?|seems?) behind the times, second fiddle, all talk, too clever, reap(?:s|ed|ing)? what, one thing after another, a comedown, a sad end, (?:lost|loses?|losing) its (?:fizz|shine|luster|edge|way|touch|nerve|spark|mojo|cool|head(?! of)), crystal ball, no surprise, it sowed, what it sows',
  }),
  /** And those an item may mean as they stand: a hot water heater, a fifth wheel trailer, a rainy day fund. Refused unless the item holds them. */
  orMeant: Object.freeze([
    'swallow(?:s|ed|ing)? an? (?:bitter|big|huge|heavy|hard|painful|steep), sweat(?:s|ed|ing)? (?:it out|the|its|over), cr(?:y|ies|ied|ying) foul, heartburn, facelift, naked, hands full, heart of the, (?:cold|evil|keen|watchful) eye, bare bones, dinosaurs?, guinea pig, vultures, the beast, the fox, the canary, ostrich, white elephant, wolf in, duck out of, hat trick, back door, front door, kitchen sink, the kitchen, the rug from, red carpet, tightrope, high wire',
    'skeletons?, dirty laundry, house (?:is )?on fire, on fire, glass house, burning the candle, shoestring, deep pockets, its pockets?, hangs? by, new broom, keys to, squeaky wheel, hand in hand, free lunch, to lunch, peanuts, a lemon, crumbs, recipe, on the menu, hot water, boiling point, simmering, half full, half empty',
    'no appetite, taste for, secret sauce, special sauce, eggshells, nest egg, bad egg, in the frying pan, on the boil, full plate, off a cliff, over the edge, on the edge, on edge, a hole, holes in, in the hole, crossroads, dead end, in the swamp, bumpy, rocky, hard landing, crash landing, sinkhole, gold rush',
    '(?:a|its|own) gold ?mine, in(?:to)? a corner, hit(?:s|ting)? (?:a|the) (?:wall|ceiling|buffers|skids), wall(?=[.,;!?]|$), down the road, middle of the road, on the map, foothold, wheels (?:are |have |came |come )?(?:coming |falling |come )?off, driver\'s seat, back seat, on autopilot, full throttle, roller ?coaster, crash course',
    'pit stop, parking ticket, ripcord, on the tarmac, high gear, (?:up|down) a gear, out of gas, foot on, blind spot, rear-?view mirror, its (?:own )?wings, u-turn, nose-?dive\\w*, ship is (?:sinking|adrift), across (?:the|its) bows?, (?:deep|shallow|rough) waters?, a wave of, big fish, on the rocks, weather(?:s|ed|ing)? the storm',
    'calm before, eye of the storm, any port in, anchor around, off the hook, throw(?:s|n)? (?:it )?a (?:lifeline|line), swims? against, white flag, bombshell, dagger, a grenade, under fire, with fire, out of the fire, fire sale, gun to, under the gun, knife (?:in|to|at), double-edged, war chest, arms race, war footing, rearguard',
    'first casualty, ace in, aces, chess (?:move|game|match), checkmate, the jackpot, finish line, end ?game, wild card, the crown, playbook, on the mat, takes? a hit, outplayed, a hiding, avalanche of, tsunami of, flood of, tide of, in flames, up in smoke, from the ashes, (?:slow|the) fuse, black hole, meltdown, twilight, new dawn',
    'dawn of, hot air, big chill, the spotlight, the limelight, a circus, soap opera, the drama, fairy tale, old tale, tale of, a myth, ghosts? of, graveyard, coffin, (?:a|the|its) funeral, zombie, magic (?:touch|wand|trick), villains?, heroe?s?, encore, final act, last act, second act, honeymoon, marriage of, bridesmaid, the devil',
    'hell, heaven, saints?, saviou?rs?, gospel, sins of, its sins, a prayer, happy ending, curtain call, a tragedy, cliffhanger, plot twist, puppet, good show, new chapter, story (?:is|has) (?:over|no), crutch(?:es)?, band-aids?, strong medicine, a hangover, life support, in a coma, painful, painfully, sorely, sore spot, stench',
    'wobbl(?:es|ed|ing|y), sleepwalk\\w*, asleep at, dreams? of, toxic (?:brew|mix|culture|work), a contagion, quick fix, the lifeblood, on the mend, sticking plaster, red flags?, yellow flags?, acid test, litmus test, bellwether(?! (?:trials?|cases?)\\b), report card, tell-?tale, tip of the, at the seams, by surprise, new normal',
    'sour(?:s|ed|ing)? (?:on|for), overboard, underwater, to the bone, bad blood, (?:smells?|drew|draws|spilled) blood, a blind eye, lose heart, lost heart, took heart, the stomach for, backbone, self-inflicted, cold shoulder, deaf ears?, music to, cold feet, on the (?:wrong|right|back|front) foot, in the foot, dug in its heels',
    'digs in its heels, (?:its|his|her) last legs, between (?:its|his|her|their) legs, a (?:firm|steady|weak|free|sure) hand, (?:clean|steady|safe|good) hands, by the tail, (?:its|a brave|a straight) face, saves? face, saved face, loses? face, lost face, tiger by, workhorse, out of the bag, monkey on, albatross, canary in, henhouse',
    'for the birds, under the rug, the rug out, in the bucket, clean(?:s|ed|ing)? house, genie, gloves (?:are |came )?off, out of (?:a|the|its) hat, bootstraps, big shoes, in its shoes, up its sleeves?, by a thread, needle in a, in the dust, a mess, messy, short straw, hits? the nail, drawing board, the furniture to, piece of cake',
    'icing on, (?:its|all its) eggs in, (?:ate|eat|eats|eating|eaten) (?:its|their|[\\w.]+\'s) lunch, in a pickle, into lemonade, bears? fruit, bore fruit, taste of its own, small beer, cliff edge, turn(?:s|ed|ing)? (?:a|the) corner, brick wall, crossfire, light at the end, minefield, bump in the road, speed bump, soft landing',
    'circles around, its footing, high ground, lost ground, fifth wheel, pedal to, shift(?:s|ed|ing)? gears, on empty, fast lane, slow lane, off course, crash and burn, on a wing, deck chairs, ship has sailed, abandon(?:s|ed|ing)? ship, same boat, (?:miss|missed) the boat, (?:choppy|uncharted|troubled|murky) waters?',
    'dead in the water, rides? the wave, sword of, falls? on its sword, big guns, line of fire, bloodied, slaughter\\w*, nuclear option, (?:rolls?|rolled|rolling) (?:of )?the dice, home run, a (?:beating|pounding|hammering|drubbing|thrashing), a good game, ahead of the game, eight ball, ball is in, pole position, big leagues?',
    'minor leagues?, all the cards, close to (?:its|the) (?:chest|vest), hot seat, all bets are, storm clouds, clouds over, under a cloud, rainy day, rain(?:s|ed|ing)? on its, thin ice, free ?fall, dark clouds, its sunset, lightning (?:in a|strikes? twice), like lightning, bolt from the, devil\'s, whistl(?:es|ed|ing) (?:past|in)',
    'the final chapter, best days, a shadow of, tail between, a miracle, a farce, a drama, its own medicine, panicking, asleep at the (?:wheel|switch), on life support, a crutch, its (?:biggest |main |only )?crutch, a band-?aid, tea leaves, passing grade, failing grade, light years, the least of, behind the times',
    'talk(?:s|ing)? a good, (?:lost|losing|loses|gained|gains) altitude, close to home, old school, (?:comes?|came|coming) apart, (?:falls?|fell|falling) apart, end of the day, long overdue, (?:runs?|ran|running) the show, on the money, in the balance, (?:adds?|added|adding) fuel to, head[- ]to[- ]head, off base',
    '(?<!\\b(?:trains?|trams?|cars?|railcars?|locomotives?|coaches) (?:went|goes|go|ran|came|jumped) )off the rails, in the (?:short|long) run, on the gas, (?:new|next|last|final|another|closing) chapter, foot(?:s|ed|ing)? the bill, (?:puts?|putting) the brakes on, (?:hits?|hitting|slam(?:s|med|ming)?(?: on)?) the brakes',
    '(?<!\\b(?:ship|vessel|boat|freighter|tanker|ferry|barge|liner|yacht) )(?:ran|runs?|running) aground, to the test, on the line, on its side, on its way, (?:cut|cuts|cutting) its losses, takes? off(?=[.,;!?]|$), took off(?=[.,;!?]|$), (?:goes|went|going) under, up shop, (?:takes?|took|taken|taking) a hit, to terms with',
    'in the works',
  ]),
  /** What only a living body does. Told of a company it is a figure of speech: "is limping along", "squandered its lead". No verb that is a noun too ("its nurses", "its founder"), and none a ship, an animal or a patient really does. */
  ofABody: 'devour, gobble, gasp, limp, hobble, stumble, tiptoe, waltz, kick itself, kick the, kick its, grasp, weep, wail, howl, growl, moan, groan, doze, yawn, wink, stare, squint, grin, frown, shiver, tremble, shudder, flinch, cringe, wince, shrug, sulk, gloat, preen, swagger, brag, grovel, flirt, paint itself, shoot itself, tie itself, talk itself, dig itself, box itself, corner itself, bury itself, hurt itself, kid itself, fool itself, pat itself, lose itself, throw good, throw in the, throw caution, throw itself, sweep it, sweep the, turn the other, turn tail, drag its, squander, dither, dawdle, whiff, run out of road, unravel, self-destruct',

  /** The one who wrote the item, or a paper of opinion. */
  author: 'author, authors, columnist, writer, newsletter, editorial, commentator, blogger, column, blog, contributor',
  /** What only an opinion does: the item argues, a note recommends. */
  opines: 'argues, argue, suggests, suggest, believes, believe, thinks, think, recommends, recommend, advises, advise, urges, urge, warns, warn, calls, call, picks, favors, favours, favor, prefers, prefer, considers, consider, views, view, likes, like, dislikes, questions, doubts, doubt, contends, contend, concludes, conclude, reckons, reckon, cautions, caution, touts, tout, praises, criticizes, makes the case, make the case, sees, see, expects, expect, predicts, predict, values, rates',
  /** What a company has: sales, a debt, a dividend. "Sales at X will fall" is told of the sales, and never of the stock. */
  figure: 'sales, revenue, revenues, profit, profits, earnings, income, loss, losses, margin, margins, volume, volumes, orders, bookings, backlog, demand, growth, traffic, turnover, cost, costs, expenses, spending, debt, output, production, shipments, deliveries, exports, imports, prices, inventory, inventories, results, dividend',
  /** What else it has, and what happens to it. None of all this can say anything: behind "X's sales fell" or "a fire at X" an "it" is X. */
  thing: 'plant, plants, factory, factories, mill, mills, refinery, refineries, mine, mines, warehouse, warehouses, depot, depots, site, sites, store, stores, shops, restaurants, hotels, branches, office, offices, website, app, network, pipeline, pipelines, line, lines, drug, drugs, vaccine, product, products, device, devices, pump, pumps, car, cars, truck, trucks, jet, jets, plane, planes, train, trains, ship, ships, homes, software, service, services, system, systems, patent, patents, records, data, loan, loans, deposits, assets, trial, trials, study, recall, recalls, purchase, takeover, acquisition, merger, deal, deals, bid, offer, contract, contracts, lawsuit, lawsuits, case, claims, appeal, project, projects, launch, expansion, board, breach, hack, attack, outage, fire, blast, explosion, accident, crash, leak, spill, flood, storm, hurricane, strike, walkout, stoppage, shutdown, closure, closing, shortage, shortages, delay, delays, tariff, tariffs, fine, penalty, verdict, ruling, judgment, settlement, approval, probe, investigation, talks, negotiations, layoffs, cuts, jobs, workforce, pay, wages',
  /** People no "it" stands for, besides the crowd: they are many, or a person. */
  people: 'regulators, inspectors, lawmakers, prosecutors, lawyers, judges, senators, employees, staff, managers, engineers, scientists, researchers, drivers, pilots, nurses, doctors, patients, members, passengers, residents, voters, parents, users, police, hackers, thieves, protesters, activists, creditors, lenders, contractors, distributors, grocers, airlines, cities, states, countries, judge, jury, jurors, chief, president, chairman, chairwoman, chair, executive, officer, founder, treasurer, director, manager',
  /** One who can say something, told as one: behind "a bank cut its rating" an "it" may be the bank. A court is none: it rules, and the company speaks. */
  one: 'dealer, analyst, broker, brokerage, trader, investor, holder, shareholder, builder, supplier, customer, client, shopper, consumer, economist, strategist, critic, union, fund, owner, buyer, seller, rival, competitor, peer, partner, parent, unit, division, arm, subsidiary, business, agency, regulator, government, ministry, watchdog, commission, committee, council, city, state, county, country, landlord, tenant, contractor, distributor, wholesaler, creditor, startup, start-up, think tank, institute, association, lobby, team, consultancy, consultant, adviser, advisor, researcher, publisher, broadcaster, newspaper, magazine, paper, blog, column, report, article, note, survey, poll, index, forecast',
  /** Verbs that tell how it goes on for someone, besides those of a move or a result: "stay squeezed", "regain lost trust". Asked only of what stands beside an act. */
  goesOn: 'stay, remain, keep, look, seem, sound, leave, return, walk, end, stand, find, enjoy, pick, scoop, take, make, regain, reclaim, retain, rebuild, repair, attract, grab, seize, snap, capture, poach, chase, claw, earn, reap, wind, flock, shun, avoid, abandon, desert, defect, endure, absorb, inherit, languish, wither, limp, reel, bleed, brace, scramble, rejoice, cheer, pounce, flee, revolt, strike, relax, rest, prevail, buy, sell, drive, push, pull, put, set, let, cut, spread, lift, fade, fill, extend, raise, sag, sputter, follow, bring, give, send, hand, lead, draw, pay',
  /** Verbs of the past that do not end in "ed". */
  past: 'was, became, began, bent, bit, blew, bore, bought, bred, broke, brought, built, burnt, came, caught, chose, clung, crept, dealt, did, dove, drank, drew, drove, dug, ate, fed, fell, felt, fled, flew, forbade, forgave, forgot, fought, found, froze, gave, went, grew, had, heard, held, hid, hung, kept, knew, laid, lay, led, leapt, left, lent, lit, lost, made, met, mistook, misled, outbid, outsold, overcame, overran, oversaw, overtook, paid, ran, rang, rebuilt, resold, rode, rose, said, sang, sank, sat, saw, sent, shone, shook, shot, shrank, slept, slid, sold, sought, sped, spent, spoke, sprang, spun, stole, stood, strove, struck, stuck, stung, swept, swore, swung, taught, thought, threw, told, took, tore, underwent, undertook, undercut, upheld, were, withdrew, withheld, withstood, won, wore, wound, wrote, got',
  /** And those that may be past or not, with the plain verbs a report can turn on. A sentence with none of both lists, and no word in -ed or -s, says nothing that happened. */
  either: 'bet, bid, burst, cast, cost, cut, fit, hit, hurt, let, put, quit, read, set, shed, shut, split, spread, upset, beat, are, have, do, will, would, can, could, may, might, should, must, say, make, sell, buy, want, plan, expect',
  /** Those who trade the stock, or say what it is worth. */
  street: 'investors, traders, analysts, brokers, strategists, bulls, bears, wall street, the street, the market, short sellers, fund managers, money managers',
});

// ------------------------------------------------------------------------------------------ the pieces the forms share

/** The plan's company by name, or "the company": the only two that speak for it. */
const OWN = `(?:${CO}|the company)`;
/** The same, and a company by its trade, as the one a sentence judges. */
const COMPANY = `(?:${OWN}|the (?:[\\w.'-]+ ){0,2}${any(WORDS.maker)})`;
const THE_STOCK = `(?:(?:the |this |that |its |their |${CO}(?:'s)? |(?:company|${any(WORDS.maker)})(?:'s)? )?(?:stock|shares|share price|stock price|share prices|(?<!\\b(?:private|home|brand|sweat) )equity(?! (?:firms?|funds?|partners?|owners?|groups?|investors?|stakes?|financing|awards?|lifestyle|residential|commonwealth)\\b))|the price(?! (?:of|for|cut|cuts|increase|increases|rise|rises)))`;
const IT = `(?:${THE_STOCK}|${COMPANY}|the name)`;
/** Where a word for a level ends what is told: "close lower", never "open lower-cost stores". */
const NO_MORE_OF_IT = '(?=[.,;!?]|$| (?:after|before|on|in|by|than|this|next|today|tomorrow|for|again|because|as|if|when|while|amid|due to|despite|with|at|and|but|or)\\b)';
/** What a stock does and a company does not, in the words of the market: "end the day lower", "keep falling", "test $40", "give back its gains". */
const AS_A_STOCK = `(?:${any(WORDS.move)} (?:because|due to|despite|while|amid|now|here|today|tomorrow|tonight|with|along|like|fast|at(?! least| most)|under|during|since|once|unless|without|even|too|higher|lower|a (?:little|bit|lot|touch|notch|hair|few|couple))\\b`
  + `|(?:keep|start|begin|continue|go on) ${ingOf(WORDS.move)}\\b|turn(?: (?:up|down|higher|lower|around|soon|now))?${NO_MORE_OF_IT}|(?:pull back|cool off|heat up|come down|swing|stall|push (?:higher|lower))${NO_MORE_OF_IT}`
  + `|(?:be|close|open|end|finish|start|trade|settle)(?: the (?:day|week|month|session|quarter|year))? (?:(?:sharply|slightly|much|even|well|far|a (?:little|bit|lot)) )?(?:(?:(?:up|down) )?\\d[\\d.]*%(?: (?:up|down|higher|lower))?|higher|lower|flat|weaker)${NO_MORE_OF_IT}|(?:be|(?:close|open|end|finish|start) the (?:day|week|month|session|quarter|year)) (?:up|down)(?! for\\b)${NO_MORE_OF_IT}`
  + `|(?:close|open|end|finish|trade|settle|stay|hold)(?: the (?:day|week|month|session|quarter|year))? (?:at|near|below|above|around|under|over) (?:\\$\\d|(?:(?:a|an|its) )?(?:[\\w-]+ )?(?:high|low|peak)\\b)|(?:hit|reach|touch|test|set|make) (?:a|an|its) (?:[\\w-]+ )?(?:high|low|peak)\\b(?!-)(?! (?:in|for|of) (?:[\\w-]+ )?${any(WORDS.figure)}\\b)`
  + `|(?:touch|test|break|pass|clear) \\$\\d[\\d.,]*(?! ?(?:million|billion|trillion|\\d))|(?:lose|gain|add|shed|give up) (?:(?:about|roughly|nearly|over|at least|up to) )?\\d[\\d.]*%${NO_MORE_OF_IT}(?! in\\b)|(?:lose|give back|win back|make up|recoup|erase) (?:(?:half|most|some|much|all|part) (?:of )?)?(?:its|the) (?:value|gains|losses|rally|drop|slide|jump)\\b`
  + '|(?:move|track|follow|mirror) (?:(?:with|like|along with) )?(?:the|its) (?:market|peers|rivals|sector|index)\\b)';
/** The company or its stock, as the one a sentence speaks of: "Whirlpool", "Whirlpool's stock", "Whirlpool shares". */
const IT_IS_ABOUT = `${IT}(?:'s)?(?: (?:shares|stock))?`;
/** The same as an object: never "Whirlpool's bid". */
const IT_ITSELF = `(?:${CO}(?!'s (?!stock|shares))|the (?:stock|shares|name)|(?:its|their) (?:stock|shares)|shares|stock)`;
/** "It", where it stands for what the sentence is about: at its start, or right after a word that starts a clause. */
const PRONOUN = '(?:^|(?<=\\b(?:and|but|so|said|says|that|as|because) ))it';
/** Up to `n` characters of the same part of the sentence. */
const gap = (n) => `[^,;]{0,${n}}`;
const BE = '(?:(?:has|have|had) (?:[a-z]+ )?been|is|are|was|were|be|been|\'s|\'re|looks?|looked|seems?|seemed|appears?|appeared|remains?|remained|stays?|stayed|feels?|sounds?|became|becomes?|gets?|got|turns?|turned|trades?|traded)';
const HOW = '(?:(?:now|still|also|not|no|no longer|very|too|so|quite|rather|pretty|a bit|a little|far|much|more|less|just|already|only|again|even|as|like|looking|to be|this|that|really|somewhat|well|a|an|the|one of the|anything but|[a-z]+ly) )*';
const MONEY = '\\$ ?\\d[\\d.,]*';
/** Money that is a price: no millions. */
const A_PRICE = `${MONEY}(?![\\d.,]*\\d| ?(?:million|billion|trillion|bn|mn))`;
const RANK = '(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|last|latest|only|same|main|largest|biggest|smallest|highest|lowest|longest|sharpest|steepest|fastest|slowest|most|fewest|oldest|newest|\\d+(?:st|nd|rd|th))';
/** What a word of trading is done to when it is the stock: "time to sell the shares", never "time to sell two plants". */
const DONE_TO_IT = `(?=\\s*(?:[.,;!?")]|'(?!s\\b)|$)| (?:${CO}(?!'s (?!(?:own |common |battered |cheap )?(?:stock|shares|dip)\\b))|(?:the|its|this|that|these|those|some|any|your|their|a few) (?:stock|shares|name|dip|drop|rally|news|position|bounce|weakness|strength)|to (?:${CO}|it|the (?:stock|shares|position)|positions?)|shares|stock|it\\b|them\\b|this[.,]|now|right now|here|today|yet|instead|at all|at the moment|into (?:it|this|weakness|strength|${CO}|the)|on (?:weakness|strength|dips?|any|a|the)|at (?:this|these|current|a|any)|before|after|until|while|when|if|again|more[.,]|some[.,]|profits?|for now)\\b)`;
const LEGAL = rx('\\b(?:courts?|judges?|jury|lawsuits?|suit|sued?|patents?|antitrust|legal|settled?|settlement|trial|appeals?|prosecutors?|plaintiffs?|class[- ]action|rulings?|ruled|tribunal|attorneys?|dismiss(?:ed|es)?|regulators?|agency|commission|probe|filed|criminal|civil|FTC|SEC|DOJ)\\b');
const CREDIT = rx('\\b(?:credit|debt|bonds?|notes|junk|Moody\'s|S&P|Fitch|DBRS|borrowings?|loans?|investment[- ]grade|safety|energy)\\b');

// -------------------------------------------------------------------------------------------- every form of the future

const FUTURE = Object.freeze({
  'a verb of the future': each(`\\b${any(WORDS.modal)}\\b|\\b\\w+'ll\\b`),
  'what it can still do': each(`\\b(?:can|cannot|can't|can not) (?:(?:still|yet|only|now|easily|hardly|even|[a-z]+ly) )*(?:${any(WORDS.move)}|get (?:worse|better|any)|recover|improve|grow|shrink|last|continue|win back|miss|beat|turn|be (?:lost|hurt|hit|squeezed|dented)|(?:reach|hit|meet|make) (?:its|the|that|this) (?:[\\w-]+ )?(?:targets?|goals?|forecasts?|guidance|numbers?))\\b|(?<=\\b(?:targets?|goals?|forecasts?|guidance) (?:that )?(?:it|they|${CO}) )(?:can|cannot|can't|can not) (?:meet|hit|reach|make|keep)\\b`),
  'leaning to it (set to, likely to, headed for)': each(`\\b${any(WORDS.leaning)} to\\b(?! [\\d$])|\\b(?:poised|set|headed|heading|due|primed|ripe|destined|bound|on track|on course|on pace|in line|in|ready) for (?:(?:a|an)\\b(?! (?:vote|hearing|trial|meeting|review|launch|release|opening|closing|sale))|(?:another|more|further|new|weaker|stronger|lower|higher|worse|better|growth|trouble|disappointment|failure|success|[$\\d]|(?:its|their|the) (?:[\\w-]+ )?(?:worst|best|weakest|strongest|slowest|fastest|biggest|smallest|lowest|highest|sharpest|steepest|longest|first))\\b)|\\b(?:is|are) to (?=\\w)(?!(?:the|a|an|its|their|this|that)\\b)|\\b(?:headed|heading|going) (?:up|down|higher|lower|south|north|nowhere|towards?)\\b|\\byet to (?=${any(WORDS.move)}\\b|find|hit|reach|see|turn|improve|feel|face|show|play|sink|run its|catch|work|pay off|end|ease|slow)`),
  'a guess': each(`\\b${any(WORDS.guess)}\\b|\\bodds (?:of|are|that|favou?r)\\b|\\bchances? (?:of|that|is|are)\\b|\\b(?:possible|potential) ${any(WORDS.moveNoun)}\\b|\\b(?:cannot|can't|can not|could not|couldn't|not) (?:be )?rul(?:e|ed) out\\b|\\b(?:out of the question|anyone's guess|remains? to be seen|time will tell|no guarantee)\\b|\\btoo (?:early|soon) to (?:say|tell|know|call|judge)\\b|\\bno signs? (?:of|that) (?:(?:a|an|any|the) )?(?:\\w+ )?(?:recover\\w*|rebound|turnaround|improve\\w*|relief|let-?up|slow\\w*|eas\\w*|end|bottom|chang\\w*)\\b|\\b(?:is|are|remains?|looks?|seems?) (?:still |now |also |quite |very )*(?:possible|probable|plausible|conceivable|in play|on the table)\\b|\\b(?:little|no|some|much|every|any) (?:hope|chance|prospect|likelihood|way) (?:of|that|to)\\b|\\b(?:all but|almost|nearly|virtually|near|is|are|looks?|seems?|appears?|remains?) (?:certain|assured|guaranteed)(?=[.,;!?]|$| (?:at|for|in|this|by|now|after|if|as|on)\\b)`),
  'someone expects it': each(`\\b(?:expects?|expecting|expected|predicts?|predicting|predicted|anticipates?|anticipating|anticipated|foresees?|envisions?|reckons?|forecasting|projected|sees|intends?|intended|intending|(?<=\\b(?:is|are|was|were|been)(?: (?:now|still|also))? )(?:projecting|estimating|guiding (?:for|to|towards?)|targeting (?=[\\d$]|(?:(?:an?|the|its|their|[\\w.&-]+'s) )?(?:[\\w-]+ ){0,3}(?:sales|growth|profits?|revenue|savings|earnings|margins?|costs?|returns?|volumes?|orders|output|increase|rise|gain|cut|drop|half|quarter|year)\\b)))\\b|\\bprojects? (?=(?:a|an|its|sales|orders|profit|revenue|demand|earnings|growth|weaker|lower|higher|stronger|fewer|more)\\b)|\\bestimates? (?=(?:a|an|that|sales|orders|profits?|revenue|demand|earnings|growth|next|full-year|annual)\\b)|\\btargets? (?=(?:sales|growth|profits?|revenue|savings)\\b|[\\d$])|\\bsee (?=(?:(?:a|an|the|no|some) )?(?:[\\w-]+ )?${any(WORDS.moveNoun, 'more, less, fewer, weaker, lower, higher, stronger, slower, further, weak, strong, slow, soft, trouble')}\\b|(?:demand|sales|orders|profit|prices|costs|${CO})\\b)|\\b(?:analysts|economists|dealers|traders|investors|brokers|builders|bulls|bears|strategists|some|many|most|others|they|we) (?:[a-z]+ly |still |now |also |don't |do not )*see\\b|\\blook(?:s|ing)? for (?=(?:(?:a|an) )?(?:\\d|more|further|less|fewer|weak|low|high|slow|strong|drop|fall|rise|rebound|recovery|decline|gain)\\w*)|\\b(?:plans?|planned|planning|aims?|aimed|aiming|hopes?|hoped|hoping|wants?|wanted|seeks?|vows?|promises?|prepares?|preparing) to\\b|\\bplan(?:s|ning)? (?=(?:a|an|more|fewer|less|new|further)\\b|\\d)|\\b(?:hopes?|hoping) (?:for|that)\\b|\\b(?:is|are|was|were) (?:now |still )?(?:counting|banking) on\\b|\\b(?:bets?|betting) (?:on|that|the)\\b|\\bdoubts? (?:that|the|it|its|whether|${CO})\\b|\\b(?:brac(?:es?|ed|ing)|prepar(?:es?|ing)|calls?|calling) for (?=(?:(?:a|an) )?(?:weak|slow|drop|fall|tough|hard|long|lean|more|further|weaker|lower|another|worse|higher|slower)\\w*\\b)|\\b(?:fears?|worr(?:y|ies)|warn(?:s|ed|ing)?(?: of| about)?) (?=(?:a (?:weak|slow|drop|fall|deep|long|hard|tough|further|loss|slump)\\w*|more|further|another|weaker|lower|deeper|worse|slower|fewer|falling|the worst)\\b)`),
  'a word for what is expected': each(`\\b${any(WORDS.outlook, 'consensus')}\\b|\\b(?:analysts?'?|average|street|profit|earnings|sales|revenue) estimates?\\b|\\bestimates (?:call|are|show|point|put|range)\\b|\\bcall(?:s|ed|ing)? for (?:${CO}|it|them|the company|sales|orders|profit|earnings|revenue) to\\b`),
  'something still to come': each('\\b(?:more(?: [\\w-]+){0,2}|yet|still|weeks|months|years|quarters|season|worse|better|worst|best|cuts|declines|gains|losses|orders|cancellations) to come\\b|(?<!-)\\bin store\\b|\\bon the horizon\\b|\\bin the (?:cards|offing)\\b|\\bto follow(?=[.,;!?]|$| (?:in|by|later|soon|next)\\b)|\\baround the corner\\b|\\bon (?:the|its|their) way (?:up|down|out|back|lower|higher|to (?:a|new|lower|higher))\\b|\\b(?:is|are) on (?:the|its|their) way\\b(?! to (?:work|the|court))|\\b(?:is|are|was|were|\'s|not|n\'t) (?:coming|near|nearing|looming|brewing|at hand|in sight)\\b(?! to)|\\b(?:is|are|was|were|not|n\'t) next\\b(?! to)|\'s next(?=[.,;!?]|$| for\\b)|\\bcomes? next\\b|\\bloom(?:s|ing)?\\b|\\b(?:lie|lies|lay|lying) in wait\\b|(?<!\\b(?:go(?:es|ing)?|went|mov(?:e|es|ed|ing)|press(?:es|ed|ing)?|push(?:es|ed|ing)?) (?=ahead with (?:the|a|an|its|their|this|that|plans?|work)\\b))\\bahead\\b|\\bin front of (?:it|them)\\b|\\bfrom here\\b|\\bgoing forward\\b|\\bdown the road\\b|\\bbefore long\\b|\\bsooner or later\\b|\\bmatter of time\\b|\\bfurther to (?:fall|go|rise|run|climb|drop|slide)\\b|\\b(?:a|some|long) way to (?:go|fall|run)\\b|\\broom (?:to (?:run|fall|grow|climb|rise|drop|improve|recover|move)|for (?:more|further|another|growth))\\b|\\b(?:upside|downside)\\b|\\bturning point\\b|\\b(?:time|patience|luck) is running (?:out|short)\\b|\\b(?:glut|storm|shortage|squeeze|slowdown|crisis|recession) is (?:building|brewing|forming|gathering|coming)\\b|\\b(?:years|months|quarters|room) to run\\b|\\b(?:stops?|keeps?|prevents?|saves?|halts?) (?:[\\w\'-]+ ){1,4}from (?:falling|rising|dropping|sliding|sinking|slipping|shrinking|growing|recovering|declining|weakening|climbing|getting worse|getting better)\\b|\\b(?:the|its|their|a|any|no|in) future\\b'),
  'where it stands on its way': each('\\b(?:only|just) (?:the (?:start|beginning)|starting|beginning|getting started|begun)\\b|\\b(?:not|n\'t|yet to|has|have)(?: yet| already| now| finally)? (?:hit|reached?|found|find|seen|see) (?:(?:a|the|its|their|rock) )?(?:bottom|lows?|floor|trough|peak)\\b|\\bbottom(?:ed|ing) out\\b|\\b(?:has|have) (?:now |already |finally )?(?:bottomed|peaked)\\b|\\bturn(?:s|ed|ing)? (?:the|a) (?:corner|page)\\b|\\b(?:best|better|worst|worse|bad|brighter|darker|good|tough|hard) (?:days|years|times)\\b|\\b(?:far from|not|n\'t|nowhere near|nearly|almost) (?:over|done|finished)\\b|\\bworst\\b[^,;]{0,15}\\b(?:over|behind|past|to come)\\b|\\bno (?:end|let-?up|relief|recovery|rebound|turnaround)\\b|\\bno (?:quick|easy|simple|real|clear|fast|early|obvious) (?:fix|answer|way|cure|recovery|turnaround|rebound|relief|solution|end)\\b|\\b(?:days|growth|boom|slump|slowdown|downturn|cycle|good times|bad times|party|worst|best) (?:is|are|\'s) (?:now |already |almost |nearly |all but |not )?(?:over|numbered|gone|finished|behind|past|done)\\b|\\bhere to stay\\b|\\bfirst of many\\b|\\bout of the woods\\b|\\b(?:recovery|rebound|turnaround|comeback|upturn|downturn|slump|slowdown)\\b[^,;]{0,20}\\b(?:has|have|is|are) (?:\\w+ly |now |already |finally |just |still )?(?:begun|started|under ?way|here|arrived|taken hold|stalled|coming|real|over|done|finished|intact|at hand|on)\\b|\\bon the (?:ropes|brink|verge|cusp|mend)\\b|\\bshort-lived\\b|\\bborrowed time\\b|\\bnowhere in sight\\b|\\b(?:downward|upward|downhill|uphill|slippery|bumpy|rocky) (?:path|track|slope|spiral|trajectory|course|climb|road)\\b|\\b(?:long|steep|hard) (?:road|climb|path|way) (?:back|ahead|out)\\b|\\bas good as (?:closed|done|gone|over|dead|lost|won|finished|sold)\\b|\\bforegone conclusion\\b|\\bdone deal\\b|\\b(?:runs?|running) out of (?:road|steam|gas|runway|room|rope|puff|excuses)\\b|\\b(?:on|living on) fumes\\b|\\bon (?:its|their) last legs\\b|\\bon life support\\b|\\bcircling the drain\\b|\\bstall(?:s|ing)? out\\b|\\b(?:(?:is|are|\'s|\'re) (?:[a-z]+ly |now |all )*(?!(?:clos|shutt|shutter|end|stopp|leav|exit|quitt|scrapp|dropp|abandon|retir|withdraw|remov|halt|discontinu)ing (?:its|the|an?|all|some|both|one|two)\\b)\\w+ing|dr(?:y|ies)|fades?|dies?|ends?|stops?|slows?|falls?|drops?|slides?|shrinks?|weakens?|stalls?|collapses?|vanish(?:es)?|disappears?)\\b[^,;]{0,25}\\bfor good\\b(?=[.,;!?]|$| (?:this|now|in|as|after|if|and|but|at)\\b)'),
  'what the news means': each('\\bpoint(?:s|ing)? to(?:wards?)?\\b|\\bsignals? (?:that|a|an|more|trouble|weak\\w*|low\\w*|further|slow\\w*|another|pain|less|fewer|the)\\b|\\bsignall?ing\\b|\\bsuggest(?:s|ing)?\\b|\\bimpl(?:y|ies|ying)\\b|\\bmean(?:s|ing)?\\b|\\bbod(?:es?|ing)\\b|\\bspell(?:s|ing)? \\w+|\\bforeshadow\\w*|\\bherald(?:s|ing)?\\b|\\bportend\\w*|\\bhint(?:s|ing)? (?:at|of|that)\\b|\\bsets? (?:the (?:stage|tone)\\b|(?:[\\w\']+ ){0,3}up (?:a|an|more|another|for)\\b)|\\bpav(?:es?|ing) the way\\b|\\bopens? the (?:door|way)\\b|\\bclear(?:s|ing)? the (?:way|path|road|decks?)\\b|\\block(?:s|ing)? in (?:[\\w-]+ ){0,3}(?:growth|sales|profits?|demand|revenue|gains?)\\b|\\bleav(?:es?|ing) a (?:[\\w-]+ )?(?:hole|gap|void)\\b|\\bsecures? (?:its|[\\w.]+\'s|the company\'s) (?:future|place|lead|position)\\b|\\bleads? to\\b|\\btranslates? (?:in)?to\\b|\\brais(?:es?|ing) (?:the |new |more )?(?:odds|risks?|chances?|prospects?|questions?|doubts?|specter|spectre|fears?|concerns?|worries)\\b|\\b(?:signs?|taste|glimpse|hint) (?:of|that|for)\\b|\\bomens?\\b|\\bharbinger\\b|(?:^|, |\\bthis is )(?:more |further |fresh |clear )?(?:proof|evidence) (?:that|of)\\b|\\brecipe for\\b|\\bred flags?\\b|\\bwarning signs?\\b|\\bcasts? (?:a |some |new )?(?:doubts?|shadow|cloud|pall)\\b|\\bmak(?:es?|ing) it (?:harder|easier|more|less|tougher|likely|likelier)\\b|\\b(?:harder|tougher|easier|difficult|impossible|hard) to (?:reach|meet|hit|achieve|sustain|justify|defend|see|recover)\\b|\\b(?:at risk(?! of (?:fire|fires|injury|burns?|shock|overheating|catching))|in doubt|in jeopardy|in danger|under threat|out of reach|in question)\\b|\\bthreaten(?:s|ing)?\\b|\\bthreats? to\\b|\\bjeopardi[sz]\\w*|\\brisks? (?:losing|missing|falling|a|an|further|more|another)\\b|\\brisks? of (?=(?:a (?:drop|fall|loss|slump|slowdown|decline|miss)|more|further|losing|missing|weaker|lower|another|falling)\\b)'),
  'a hard time it faces': each('\\bfac(?:es?|ing) (?=(?:more|further|another|weaker|lower|tougher|slower|headwinds|trouble|pressure|new pressure|an? (?:(?:very|much|long|new) )?(?:tough|hard|weak|rough|difficult|slow|long|steep|bleak|lean|challenging|uncertain|drop|fall|decline|slump|squeeze|slowdown|test)\\w*)\\b|(?:an? )?(?:[\\w-]+ )?loss(?:es)? (?:of|in) (?:sales|orders|customers|dealers|business|share|ground|trust|momentum)\\b|(?:[\\w\'-]+ ){0,3}(?:slump|drop|fall|decline|slowdown|squeeze|downturn|headwinds?|trouble|pressures?|uncertainty|challenges?|climb|road|future|season|year|quarter|stretch|wait|choice|outlook|demand|risks?|problems?|crunch|reckoning)\\b)|\\b(?:is|are|\'s|\'re) in for\\b|\\b(?:tough|hard|rough|difficult|weak|bleak) (?:road|year|times|stretch|months|season) for\\b'),
  'this does something to the business': each(`(?:^|\\b(?:and|but|so|as) )(?:this|that|these|those|it all|all (?:of )?this|which|such (?:a )?\\w+|the (?:news|report|move|result|development|item|update|announcement))(?: \\w+ly| also| only| now| further)* (?:saves?|frees?|spares?|pads?|hurts?|harms?|hits?|helps?|boosts?|lifts?|dents?|dims?|clouds?|weighs?|pressures?|squeezes?|strains?|erodes?|undermines?|eats? into|adds? (?:to|pressure)|worsens?|improves?|favou?rs?|matters?|drags?|sours?|leaves? ${COMPANY}|changes? (?:little|nothing|everything|the)|puts? (?:${COMPANY}|pressure))\\b|\\b(?:leaves?|puts?|keeps?|makes?|gets?|sets?) ${COMPANY} (?:behind|back|ahead|in|on|at|under|out|up|well|with (?![\\d$])|without|exposed|short|open|vulnerable|trailing|weaker|stronger|less|more|better|worse|look|one)\\b|\\b(?:transform(?:s|ed)?|remakes?|remade|reshape[sd]?|revive[sd]?|reinvent(?:s|ed)?|redefine[sd]?|rescue[sd]?|cement(?:s|ed)?|upends?|upended) (?:${COMPANY}(?!'s)|its (?:business|fortunes?|future|prospects|standing|image|brand|name))\\b|\\b(?:hands|gives?(?: away)?|cedes?|concedes?|surrenders?|loses|leaves|sends|drives|pushes) (?:[\\w-]+ ){1,3}to (?:its |their |the |other )?(?:rivals|competitors|competition|peers)\\b|\\bbuys? ${COMPANY} (?:some |more |a little )?time\\b|\\bholds? ${COMPANY} back\\b|\\bgives? ${COMPANY} (?:years|room|time|cover|hope|more|less|breathing|some|an edge|the edge|a (?:boost|lift|leg|chance|shot|way|foothold|lead|cushion|reason|hand|fresh|new|clear|big))\\b`),
  'an order to expect it': each(`^(?:do not |don't |never )?(?:expect|look for|look to see|brace for|watch for|watch (?=(?:${CO}|the|this|as|out)\\b)|prepare for|get ready for|be ready for|count on|bet on|mark|imagine)\\b`),
  'a headline\'s "to"': each(`(?<=^(?:(?!\\w+ed\\b)[\\w&'-]+ )?(?:${COMPANY}|${any(WORDS.crowd, 'shares, stock, sales, orders, profit, profits, revenue, earnings, demand, output, margins, costs, prices, imports, plant, unit, jobs')}) )to ${any(WORDS.move, WORDS.result, ...WORDS.acts)}\\b`),
});
/** Two more, which count only in a part whose other forms are not excused, or that has none: "will close the plant next month, if…". */
const BESIDE = Object.freeze({
  'a time still to come': each(`(?<!\\b(?:\\w+ed|${any(WORDS.past, WORDS.either)})\\b[^,;]{0,60} (?:to|until|till|into|for|from|by|before|after|through|of) (?:the )?)\\b(?:next|coming) ${any(WORDS.period)}\\b|\\bin (?:the )?(?:coming|next)\\b|(?<!\\bas )\\bsoon\\b|\\btomorrow\\b|\\blater (?:this|in the) (?:week|month|quarter|year|spring|summer|fall|autumn|winter)\\b|\\bby (?:next|year-end|spring|summer|the end of (?:this|next|the year))\\b`),
  'on a condition': each(`\\b(?:if|unless|as long as|assuming)\\b|\\b(?:once|when|whenever|every time) (?:the|its|it|they|this|that|orders|sales|demand|costs|prices|rates|builders|dealers|${CO})\\b(?!${gap(45)}\\b(?:\\w+ed|${any(WORDS.past, WORDS.either)})\\b)`),
});

/** "Owners should stop using the dryers": what the users of a thing are told in a recall. No form of the future, and no advice on the stock. */
const TOLD_IN_A_RECALL = each('\\b(?:owners?|customers?|consumers?|users?|drivers?|patients?|parents|people)(?: \\w+){0,4} (?:should|must|can) (?:not |immediately |now )?(?:stop using|use|return|contact|check|unplug|park|call|register|bring|visit|throw|get a (?:free|full|refund))\\b');
/** What was asked and not answered, as long as it takes no move of the stock or of sales for granted. */
const A_QUESTION_WORD = '(?:if|whether|when|how|why|where|what|who|which)';
const OF_A_PAIR = `(?: ${any('the, its, a, an, any, their, those, these, more, new, both, many, much')})?`;
const ASKED = `${A_QUESTION_WORD}\\b(?![^,;]*\\b(?:stock|shares|share price|holders|shareholders)\\b)(?![^,;]*\\b${any(WORDS.modal)}(?: \\w+)? ${any(WORDS.move, 'improve, grow, shrink, weaken, soften, slow, miss, beat, suffer, worsen, ease, struggle')}\\b(?! (?:the|its|an?) (?:unit|plant|company|business|bank|agency|team|store|site)\\b))`
  // a word that joins ends it, "did not say what comes next | and margins are set to shrink", but not inside a pair that shares one verb, "if the plant and the depot will reopen"
  + `(?:${OF_A_PAIR} [\\w-]+ (?:and|or)${OF_A_PAIR} [\\w-]+(?= ${any(WORDS.modal)}\\b))?(?:(?! (?:and|but|while|whereas|as|since|because|so|although|though|even|then|given|with(?=[^,;]* (?:(?:sure|set|due|likely|certain|bound|poised|expected|about|headed|doomed|destined|ready|on (?:course|track|pace)) to|headed (?:for|lower|down)|under (?:threat|pressure)|at risk|in (?:doubt|danger|jeopardy|peril))\\b))\\b(?! ${A_QUESTION_WORD}\\b)| -+ )[^,;:(])*`;
/** What only looks like a form of the future. */
const NO_FUTURE = Object.freeze({
  'what was expected, beside what came': each('\\b(?:than|as|what)\\b(?: (?!to\\b)[\\w\']+){0,4} (?:expected|forecast|forecasted|predicted|projected|anticipated|feared|planned|hoped|estimated|guided)\\b(?! to\\b)|\\b(?:above|below|over|under|short of|ahead of|beat|beating|missed|missing|topped|topping)\\b[^,;]{0,40}\\bexpected\\b(?! to\\b)|\\bhad (?:been )?(?:expected|forecast|predicted|projected|hoped|planned|feared|anticipated|aimed|intended)\\b(?: to\\b)?|\\b(?:beat|beats|beating|topped|tops|topping|missed|misses|missing|met|meets|matched|matches|exceeded|exceeds|surpassed|trailed|lagged|above|below|under|ahead of|short of|in line with|shy of|against|versus|vs[._]?|compared with|compared to)(?: (?!and\\b|but\\b|to\\b)[\\w$.%\'-]+){0,6} (?:expectations?|forecasts?|estimates?|projections?|guidance|outlook|consensus(?: estimates?)?)\\b|\\b(?:against|versus|vs[._]?|compared with|compared to)\\b[^,;]{0,40}\\b(?:expected|forecast|projected|estimated)\\b(?! to\\b)|\\b(?:was|were) (?:expecting|anticipating|forecasting|predicting|projecting|looking for)\\b(?=[^,;]*\\d)(?![^,;]*\\bto\\b)'),
  'before, and on with it': each('\\bahead of\\b|\\b(?:went|go|goes|going|gone|press(?:ed|es)?|push(?:ed|es)?|moved?|forged?|pull(?:ed)?) ahead\\b(?! with (?:the|a|an|its|their|this|that|plans?|work)\\b)'),
  'no answer': each(`\\b(?:would|could|will) not (?:comment|discuss|confirm|disclose|elaborate|identify|say|give|provide)\\b(?:(?: on| about)? ${ASKED})?|\\b(?:did not|didn't|does not|doesn't|has not|hasn't|have not|had not|would not|could not|declined to|refused to|yet to)(?: yet| immediately| also)? (?:say|said|disclosed?|specif(?:y|ied)|explain(?:ed)?|decided?|reveal(?:ed)?|announced?|confirm(?:ed)?|know)(?: yet)? ${ASKED}|\\b(?:cannot|can't|can not|could not|couldn't|is unable to|was unable to) (?:yet )?(?:say|tell|estimate|determine|know)(?: yet)? ${ASKED}`),
  'what was not possible': each(`\\b(?:could not|couldn't|could no longer|could only) (?!(?:${any(WORDS.move)}|get (?:worse|better|any)|hold|last|be (?:worse|better|clearer)|improve|come at)\\b)`),
  'what users are told in a recall': TOLD_IN_A_RECALL,
  'what an order threatens': each('\\bor (?:face|pay|risk) (?:[\\w$.,-]+ ){0,4}(?:fines?|penalt(?:y|ies)|charges|sanctions|lawsuits?|suits?)\\b'),
  'what may go wrong with a thing that is recalled': each('(?<=\\b(?:recall|defect|fault|stopped selling)[^.;]*)\\b(?:because|as|since|that|which|when|whose|where|after) [^,;]{1,60}?\\b(?:may|might|can|could) (?:(?:[a-z]+ly|also|not) )*(?:open|fail|overheat|catch fire|leak|break|crack|come (?:loose|off|apart)|detach|stall|shut (?:off|down)|burn|shock|choke|injure|cause (?:a |an )?(?:fires?|crash(?:es)?|injur\\w+|burns?|shocks?|accidents?)|lose (?:power|control)|short|explode|burst|fall (?:off|out)|spill|roll|loosen|separate|ignite|melt|rupture|jam|stick|cut out|tip over)\\b'),
  // "the closure plans to" are a thing; "the airline plans to" tells what an airline plans
  'a plan as a thing': each(`\\b(?:announced|announces|unveiled|dropped|scrapped|shelved|delayed|cancelled|canceled|abandoned|halted|outlined|approved|rejected|revised|filed|postponed|detailed|confirmed)(?: [\\w-]+){0,3} plans? (?:to|for)\\b|(?:'s|s'|\\bits|\\btheir|\\bthe|\\ba|\\bany|\\bno) (?:[\\w-]+ )?plan to\\b|(?:'s|s'|\\bits|\\btheir|\\bthe|\\bany|\\bno) (?:(?!(?:company|\\w*maker|${any(WORDS.maker, WORDS.one, WORDS.body)}) )[\\w-]+ )?plans to\\b|\\b(?:aim|goal|target|purpose|point) is to\\b`),
  'money that falls due': each('\\b(?:debt|loans?|bonds?|notes|payments?|taxes|rent|borrowings?|leases?|contracts?|patents?) (?:(?!(?:will|would|may|might|could|should|likely|falls?|rises?|grows?)\\b)[\\w$.%\'-]+ ){0,5}?(?:falls? )?(?:due|expir(?:e|es|ing)|matur(?:e|es|ing))(?: (?:in|by|on|over|within|before|through|at|early|late|the|next|coming|end|of|this|years?|months?|quarters?|weeks?|spring|summer|fall|autumn|winter|two|three|four|five)\\b)+'),
  'a mood that moved the shares': each('\\bon (?:fears?|worries|concerns?|hopes) (?:of|about|over|that)\\b'),
  'other uses of the same words': each('\\bsoon after\\b|\\bas if\\b|\\basked if\\b|\\bby means\\b|\\bat odds\\b|\\b(?:orders?|bookings?|prices?|budgets?|contracts?|models?|tickets?|reservations?)(?: \\w+){0,3} for (?:the )?(?:next|coming) \\w+'),
});
const GOODS_IN_STOCK = each('\\b(?:in|out of|unsold|of|low on|excess|dead) stock\\b|\\bstocks? of\\b|\\bstock levels?\\b|\\b(?:dealer|dealers\'?|warehouse|grain|corn|wheat|soybean|fuel|crude|gasoline|diesel|parts|unsold) stocks\\b');
const HOLDERS = '(?:(?:share|stock)?holders|investors)';
const OF_ITS_STOCK = '(?:(?:new|newly issued|its|its own|more|common|preferred|treasury|class [a-z]) )*(?:shares|stock)';
const NOT_THE_PRICE = Object.freeze({
  'what holders are asked or paid': each(`\\b(?:return|pay|distribut|giv|hand|send|spin(?:n)?|spun|offer)(?:e|s|ed|es|ing)?(?: (?:back|out|off))? (?:(?!(?:value|more(?! (?:cash|money|capital|than \\$))|gains?|growth|upside|hope|confidence|joy)\\b)[\\w$.,-]+ ){1,7}to (?:its |the |all )?(?:shareholders?|stockholders?|holders|investors)\\b`
    + `|\\b(?:pay|giv|offer|send|grant|hand|mail)(?:e|s|ed|es|ing)? (?:(?:its|the|all|common|preferred|eligible|existing|other) )*${HOLDERS}(?: (?:a|an|the|another|about|around|roughly|nearly|up to|at least|more than|one|two|three|four|five|its|new|extra|special|regular|quarterly|annual|one-time|final|interim|full|additional)){0,5} (?:\\$?\\d[\\d.,]*(?!%)|dividends?|payouts?|payments?|cash|shares?|stock|warrants?|rights?|proxy|ballots?|notices?|letters?|documents?|statements?|votes?|copies|seats?|refunds?)(?![\\w%])`
    + `|\\bask(?:s|ed|ing)? (?:(?:its|the|all|common) )*${HOLDERS} (?:again )?to (?:approve|vote|back|elect|re-elect|reject|agree|sign|tender|accept|adopt|convert|swap|exchange|decide|authorize|ratify|let)\\b(?: ${OF_ITS_STOCK}\\b)?|\\b(?:meetings?|votes?|approval|consent) (?:of|by|from) (?:its |the |all )?${HOLDERS}\\b|\\b(?:share|stock)holder(?:s?'s?|s)? (?:meetings?|votes?|approval|proposals?|rights plans?|lists?|(?:law)?suits?|letters?)\\b`
    + `|\\b(?:let|allow|permit|invite)(?:s|ed|ing|ting|d)? (?:(?:its|the|all|some) )*(?:staff|workers|employees|managers|${HOLDERS}) (?:to )?(?:buy|sell|swap|convert|exchange|trade in|tender|vote|choose|keep|own|hold)\\b(?:${gap(30)}\\b(?:shares|stock)\\b)?`
    + '|\\b(?:shareholders?|stockholders?|holders|investors) (?:will|would|are to|may|can) (?:also |now )?(?:vote|meet|decide|receive|get|own|hold|tender|elect|approve|be paid|keep)\\b'),
  'shares as a thing a company buys, sells or pays with': each(`\\b(?:buy(?:ing|s)? back|bought back|repurchas\\w*|retir\\w*|issu\\w*|sell(?:ing|s)?|sold|list(?:ing|ed|s)?|registers?|splits?|convert\\w*|exchange[ds]?|swap(?:ped|s)?)\\b${gap(45)}\\b(?<!\\b(?:falling|rising|sinking|soaring|sliding|slumping|winning|losing) )(?:shares|stock)\\b|\\b(?:share|stock) (?:buybacks?|repurchases?|sales?|offerings?|splits?|awards?|options?|swaps?|issues?|registers?|grants?|units?|plans?|purchase (?:plans?|programs?)|ownership (?:plans?|programs?)|listings?|dividends?|placements?)\\b`
    + `|\\b(?:giv(?:e|es|en|ing)|gave|grant(?:s|ed|ing)?|award(?:s|ed|ing)?|offer(?:s|ed|ing)?|hand(?:s|ed|ing)?(?: out)?|set(?:s|ting)? aside|setting aside|cancel(?:s|ed|led|ing|ling)?|delist(?:s|ed|ing)?|donat(?:e|es|ed|ing)|contribut(?:e|es|ed|ing)|transfer(?:s|red|ring)?|distribut(?:e|es|ed|ing))\\b(?! (?:the|its|their) (?:own )?(?:shares|stock) (?:a|an|some|more|room|new|another|the|its|support|life|help|hope|time)\\b)(?: (?:(?:hundreds|thousands|millions) of|(?!(?:in|of|for|on|from|with|to|and|or|but|${WORDS.moveNoun.split(', ').join('|')})\\b)[\\w$.,%'’-]+)){0,7} (?:shares|stock)\\b`
    + `|\\b(?:sales?|issue|issuance|offering|placement|grants?|purchases?|transfer) of (?:\\$?\\d[\\d.,]* (?:million |billion )?(?:of )?)?${OF_ITS_STOCK}\\b|\\b(?:pay(?:s|ing)?(?! the price)|paid(?! the price)|settl(?:e|es|ed|ing)|fund(?:s|ed|ing)?|financ(?:e|es|ed|ing)|buy(?:s|ing)?|bought|acquir(?:e|es|ed|ing))\\b(?:(?!\\b(?:${WORDS.moveNoun.split(', ').join('|')})\\b)[^,;]){0,60} (?:in|with) ${OF_ITS_STOCK}(?=[.,;!?]|$| (?:and|or|worth|to|for|on|by|when|in|at|over|rather|instead)\\b)|\\buse(?:s|d)? ${OF_ITS_STOCK} to (?:pay|buy|fund|finance|acquire|settle|cover)\\b|\\b(?:turn|swap|exchang|trad)(?:s|e|es|ed|ing|ped|ping)?\\b${gap(45)} (?:into|for) ${OF_ITS_STOCK}(?=[.,;!?]|$| )|\\b(?:approve|authorize|create) ${OF_ITS_STOCK}\\b`
    + `|\\bbuy(?:ing|s)? (?:back )?(?:more of |some of )?its own (?:shares|stock)\\b|\\b(?:shares|stock) (?=(?:will|are to|is to|would) (?:also |then |now |no longer )?(?:be (?:listed|delisted|cancell?ed|converted|exchanged|issued|registered|transferred|swapped|split|taken off)\\b|(?:start|begin|stop) trading (?:on|in|under)\\b|trade (?:on|in|under) (?!(?:pressure|line|a)\\b)))`),
  'a share of something, or an amount for each share': each('\\b(?:market|wallet) share\\b|\\bshares? of (?:the |its )?(?:market|sales|orders|revenue|costs?)\\b|\\b(?:a|per|each) share\\b'),
  'goods in stock': GOODS_IN_STOCK,
  'a company\'s word on its own market, and an entry in its books': each(`(?<=\\b(?:${OWN}|it) (?:now |also |still )?${any(WORDS.say, WORDS.expect)}\\b[^,;]{0,60})\\bthe (?!(?:stock|financial|equity) )(?:[\\w-]+ )?markets?\\b(?= (?:to|will|would|should|could|may|might|has|is|was)\\b(?: \\w+)? (?:${any(WORDS.move)}|grow|shrink|improve|weaken|soften|slow|stay|remain|pick up|stabili[sz]e|normali[sz]e)\\b)|\\bvaluation (?:allowances?|charges?|adjustments?)\\b`),
  'what a company pays with': each('\\b(?:cash (?:and|or) (?:stock|shares)|(?:stock|shares) (?:and|or) cash|(?:million|billion) (?:in|of) (?:its )?(?:own |new )?(?:stock|shares)|all[- ]stock|(?:stock|share)[- ](?:swap|for-stock|for-share))\\b'),
});

// ---------------------------------------------------------------------------------------------------------- the table

/** A verb with its small words, done to the stock itself: "get back into the stock", "part with the shares", "sell off THECO". Any verb will do. */
const SMALL = '(?:back|off|out|up|down|in|into|onto|on|away|of|to|from|with|at|by|for|more|some|half|part|most|all|money|cash|short|long|rid|clear|hold|go|over|around|through|against|profits?|gains?|a (?:bit|little|position|stake) (?:in|of|on))';
const STOCK_ITSELF = `(?:${CO}(?: (?:shares|stock)\\b)?(?!'s (?!stock|shares))|(?:the|its|their|this|that|these|those|some|your|any|more) (?:stock|shares|name|dip|stake|position)\\b|shares\\b|stock\\b)`;
const ON_THE_STOCK = `(?: ${SMALL}){1,4} ${STOCK_ITSELF}(?=[.,;!?]|$| (?:now|here|today|again|instead|before|after|while|until|when|if|at|on|for|and|or|as|because)\\b)`;
const ENDS_THERE = '(?=[.,;!?]|$| (?:now|here|today|again|instead|before|after|while|until|when|if|at|on|for|and|or|as|because)\\b)';
/** What a company does with its own stock, or a market with any: no trade of a holder's. */
const A_COMPANYS_OWN = '(?!(?:list|delist|issu|split|splitt|register|convert|exchang|distribut|award|grant|pledg|transfer|vot|tender|buy back(?! in)|buying back(?! in)|repurchas|retir|pric|offer|cancel|trad(?!(?:e|ing) (?:out|in|into|up|down)\\b)|deal|valu|report|halt|suspend|buy out|buying out|take over|taking over|lend|borrow|return|surrender|redeem|rais|(?:giv|hand|turn|send|sign)(?=(?:e|ing)? (?:in|back|over)\\b))(?:e|ing)?\\b|(?:the|an?|its|their|his|her|our|your|my|this|that|these|those|some|any|all|both|each|every|no|more|most|many|few|new|old|common|preferred|extra|such|other|of|to|for|in|on|at|by|from|with|and|or)\\b)';
const STOCK_WORDS = '(?:(?:the|its|their|this|that|these|those|some|your|any|more) (?:stock|shares|dip)\\b|shares\\b|stock\\b)';
const TO_TRADE_IT = `${A_COMPANYS_OWN}[a-z]+${ON_THE_STOCK}`;
const TRADING_IT = `${A_COMPANYS_OWN}[a-z]+ing(?:${ON_THE_STOCK}| ${STOCK_WORDS}${ENDS_THERE})`;
/** Where an order may stand: at the start of the sentence or of what someone says, past any lead-in word. */
const OPENS = '(?:^|[;:] |- |\\b(?:so|then|instead|now|just|better|simply|please),? |\\b(?:said|says),? ["\']?)["\']?(?:(?:and|but|so|then|now|just|please|always|never|simply|instead|better|best|do not|don\'t|again|for now|only),? )*';
/** The same order after a lead-in and a comma ("For now, hold the shares"): only when it is done to the stock. */
const LEAD_IN = '^[^,;]{2,60}, (?:just |then |simply |do not |don\'t |never )?';
/** The first word of what a verb is done to, or of where: what makes a verb at the start of a sentence an order. */
const ITS_OBJECT = `(?:${CO}|the|a|an|this|that|it|its|any|some|your|for|on|in|at|to|with|into|out|up|away|back|off|past|from|nothing|more|less|here|now|until|before|after|elsewhere|profits?|gains?|money|cash)`;
/** A move of the price, as a thing one can judge. */
const A_MOVE = `(?:(?:the|a|an|this|that|any|its|their|${CO}'s) (?:[\\w-]+ )?(?:rally|sell-off|selloff|selling|pullback|breakout|rout|run-up|short squeeze|bounce|valuation|multiple|premium|discount|risk-reward)|(?:the|a|this|that|its|their|${CO}'s) (?:[\\w-]+ )?(?:drop|fall|decline|slide|dip|jump|rise|rebound|correction|gains?|move|surge|plunge|tumble|slump|loss|losses|weakness|strength|reaction|punishment) (?:in|of) (?:the |its )?(?:stock|shares|share price|price|${CO}))\\b`;
const FACT_ADVERBS = '(?:(?:now|also|still|not|no longer|already|currently|again|only|separately|both|[a-z]+ly) )*';

/** Every form of such a verb: bites, bit, bitten, biting. */
const ODD_FORMS = Object.freeze({ shoot: 'shot', weep: 'wept', tie: 'tying', dig: 'dug', bury: 'buried|buries', lose: 'lost', throw: 'threw|thrown', sweep: 'swept', drag: 'dragged', brag: 'bragged|bragging', pat: 'patted', grin: 'grinned|grinning', kid: 'kidded|kidding', shrug: 'shrugged|shrugging', run: 'ran|running' });
const bodyVerbs = (words) => `(?:${listOf(words).map((w) => { const [verb, ...rest] = w.split(' '); const forms = /e$/.test(verb) ? `${verb.slice(0, -1)}(?:e|es|ed|ing)` : `${verb}(?:${/(?:s|x|z|ch|sh)$/.test(verb) ? 'es' : 's'}|ed|ing)?`; return `(?:${[forms, ...(ODD_FORMS[verb] ?? '').split('|').filter(Boolean)].join('|')})${rest.length > 0 ? ` ${rest.join(' ')}` : ''}`; }).join('|')})`;
/** What may stand before the verb of an order: "Now", "So just", "Please do not". */
const LEADS_AN_ORDER = /^["'(]*(?:(?:let's|let us|and|but|so|or|then|now|just|please|always|never|simply|instead|rather|(?:better|best|wiser|wise|smarter|smart|safer|safe)(?: (?:not )?to)?|do not|don't|do|again|for now|only|perhaps|maybe|first|today|still|meanwhile|finally|either way),? )*/i;
/** Someone or something a sentence may tell of, by its first word: "The", "Its", "They", "Dealers", "300", or a word of time or place. */
const TELLS_OF_SOMEONE = rx(`^(?:${CO}|the|an?|its|their|his|her|our|my|this|that|these|those|some|any|all|both|each|every|no|many|most|more|few|fewer|several|another|other|half|one|two|three|four|five|six|seven|eight|nine|ten|\\$?\\d[\\w.,%-]*|it|they|he|she|we|i|you|there|here|who|what|which|how|why|where|nobody|everyone|someone|people|men|women|children|police|crews|staff|in|on|at|by|for|from|with|without|under|over|after|before|during|since|until|when|while|as|if|because|although|though|despite|among|between|within|across|through|to|of|per|like|unlike|amid|against|near|about|once|unless|whether|besides|beyond|given|than|nor|neither|either|(?!let's)[\\w-]+(?:'s|s')|[\\w'-]+(?<![sui'])s)(?![\\w-])`);
/** Right behind one of these stands a noun, or a verb that tells nothing: "the shares", "into strength", "to get". */
const NO_VERB_BEHIND = '(?<!\\b(?:the|an?|its|their|your|our|his|her|my|this|that|these|those|some|any|all|more|most|no|to|of|in|into|onto|on|upon|at|for|from|with|by|about|against|over|under|through|than|and|or|as) )';
const DOES_SO = any(WORDS.move, WORDS.result, WORDS.goesOn, WORDS.comesOfIt, ...WORDS.acts, 'make, take, give, get, show, mean, cost, need, want, run, come, go, bring, hold, keep, leave, stay, remain, include, cover, carry, own, serve, use, work, start, end, begin, call, ask, help, let, put, account, contain, date, fetch, sit, stand, lie, belong, depend, vary, range, average, total');
const TELLS_SO = rx(`\\b(?:is|are|was|were|has|had|does|did|says?|said|will|would|can|could|may|might|must|should|shall|cannot|(?!don't)\\w+n't)\\b|\\b(?:it|that|there|they|we|you|he|she|who|what)'(?:s|ll|re|ve|d)\\b|(?<!\\bto )\\bhave\\b`
  + `|${NO_VERB_BEHIND}\\b(?:${any(WORDS.past, WORDS.either)}|\\w+(?<!e)ed(?! (?:shares|stock)\\b)|(?!(?:shares|profits|gains)\\b)${DOES_SO}(?:s|es))\\b|\\bshares (?:its|the|an?|\\w+ing)\\b`);
/** What is told beside an order or behind it: "before it runs", "if orders fall", "…, analysts said". */
const BESIDE_AN_ORDER = [/,["']? [^,;]{1,60}\b(?:said|says?|wrote|advised|suggested|told \w+)\b[^,;]*$/i, / (?:before|while|until|till|when|if|after|because|since|once|unless|as long as) (?=(?:it|you|they|he|she|we|the|its|their|this|that|THECO|\w+s)\b)[^,;]*/gi];
const A_LEAD_IN = /^(?:in|on|at|by|for|from|with|without|under|over|after|before|during|since|until|when|while|as|if|because|although|though|despite|given|once|unless|here|again|frankly|instead|still|today|now) [^,;]{2,90}, |^(?:here|again|frankly|instead|still|today|now), /i;
/** With what an order can have behind its verb: an article, a small word, a number, a name, what a holder holds, or one word and no more. A plain noun makes the two a thing: "Hold times", "Exit fees". */
const VERBS_FIRST = rx(`^${any(WORDS.trade, WORDS.opener)}(?!-)(?:["')]*(?:[.,;:!?]|$)| (?:${CO}|the|an?|its|their|your|his|her|my|our|any|some|no|not|all|both|every|each|this|that|these|those|it|them|yourself|me|us|what|nothing|everything|anything|on|in|into|onto|at|for|from|to|with|without|against|around|away|back|by|down|off|out|over|past|through|up|under|behind|beyond|ahead|along|near|between|until|before|after|while|when|if|as|because|and|or|instead|now|today|here|there|then|again|more|less|fewer|only|very|clear|short|long|half|part|twice|(?!(?:supp|famil|assemb|rep|al|ral|ju|ita|f|p|bul|tal)ly\\b)\\w+ly|\\$?\\d[\\w.,%-]*|${ingOf(WORDS.trade)})(?![\\w'-])| (?:[\\w-]+ ){0,2}(?:stocks?|shares|names|positions?|holdings|exposure|profits?|gains?|losses|dips?|rall(?:y|ies)|bets?|strength|weakness|cash|money)\\b| [\\w'-]+["')]*(?:[.,;:!?]|$| (?:now|here|today|instead|again|until|while|when|if|for now)\\b))`);
/**
 * A trade ordered of a plain thing: "Buy pump makers", "Sell covered calls". The first verbs are no nouns: whatever stands behind
 * them is bought, unless a plain "is", "will", "said" or a past verb tells something there.
 */
const ORDERS_A_TRADE = rx('^(?:buy|sell|avoid|accumulate|ditch|unload|offload|liquidate|shun|rebuy|resell|reduce|invest|own)\\b(?!-)(?! (?:orders?|sides?|signals?|brands?|labels?|buttons?|dates?|rates?|volumes?|pressure|programs?|recommendations?)\\b)');
const TELLS_PLAINLY = rx(`\\b(?:is|are|was|were|has|had|does|did|says?|said|will|would|can|could|may|might|must|cannot|(?!don't)\\w+n't)\\b|${NO_VERB_BEHIND}\\b(?:${any(...listOf(WORDS.past).filter((v) => !/^(?:put|cut|set|hit|shut|let|cost|read|bet|spread|split|quit|lost|left|made|built|broken|beaten|given|known|grown|worn|torn|hurt)$/.test(v)))}|\\w+(?<!e)ed(?! (?:[\\w-]+ )?[\\w-]+s\\b))\\b`);
/** The others are half of a name for a thing too, before the words listed ("hold times", "short sellers") and wherever a verb follows ("Take rates vary"). */
const ORDERS_ANYTHING = rx('^(?:(?:hold|trim|short|dump|exit|shed|chase|cover|wait)\\b(?!-)(?= \\S)(?! (?:times?|fees?|rates?|interest|supply|sellers?|orders?|parts?|pieces?|charges?|costs?|prices?|levels?|trucks?|trailers?|polls?|notices?|periods?|music|crops?|letters?|stor(?:y|ies)|sites?|bod(?:y|ies)|jobs?|hours?|trips?|flights?|rides?|stays?|routes?|distances?|lists?|bars?|packages?|interviews?|signs?|doors?|ramps?|roofs?|customers?|cards?|branch(?:es)?|bank|films?|sleeves?|lines?|hops?|walks?|drives?|waits?|weeks?|days?|sales|baggage|rooms?|bands?|sheets?|plates?|glass)\\b)|(?:favou?r|prefer|consider|choose|get|give|take|stay|let|be|think|treat|steer|ignore|forget|remember|respect|find|follow|nibble|rotate|tread|resist|seize|beware|dare|weigh|pick(?! (?:rates?|lists?|times?|lines?|tickets?)\\b)|keep|add|skip|grab)\\b(?!-))');
/** What such a verb is told of, though it is a verb elsewhere: "puts", "covered calls", "pump makers", "quality names". */
const TRADED = /\b(?:[\w-]+(?:ed|ing) )?(?:puts|calls|names|caps|dips|drops|rallies|pumps?|leaders|laggards|longs|shorts)\b/gi;
/** Behind the first of many there: no word of these does anything. "Take rates vary" tells of rates, "Take profits early" does not. */
const NOTHING_DONE = '(?:now|here|there|soon|today|tonight|tomorrow|again|first|only|instead|off|out|up|down|away|back|aside|ahead|early|late|small|tight|light|long|short|close|low|high|modest|big|[a-z]+ly|while|until|till|when|if|and|or|but|as|than|like|that|which|who|whose|with|without|for|from|of|on|in|at|to|into|onto|over|under|above|below|before|after|against|through|by|near|during|despite|because|since|unless|more|less|next|this|these|those|the|an?|all|its|their|your|our|some|any|once|even|rather)\\b';
const MANY_THERE = rx(`^((?: (?!${NOTHING_DONE})[\\w-]+){0,2}?) [a-z-]*[a-rt-z]s(?= |[.,;!?]|$)`);
const THEY_DO = rx(`^ (?!${NOTHING_DONE})[a-z]`);
const A_NAME_NEXT = cased(`^\\S+ (?!${CO})\\p{Lu}`);
/** "Think tanks oppose the rule": many do something, and the first word is half of their name. */
const MANY_DO = rx(`\\b\\w+s (?:(?:now|also|still|often|[a-z]+ly) )*${DOES_SO}\\b`);
function ordersAThing(told) {
  const behind = told.replace(/^(?:pick up|[\w'-]+)/i, '');
  // "Chase cut its fees": the bank did
  if (MANY_DO.test(behind) || /^ (?:cut|set|put|hit|shut|let|cost|split|quit|bid)\b/.test(behind)) return false;
  if (ORDERS_A_TRADE.test(told)) return !TELLS_PLAINLY.test(behind);
  // "Prefer Foods makes bread": a name
  if (!ORDERS_ANYTHING.test(told) || A_NAME_NEXT.test(told)) return ORDERS_ANYTHING.test(told) && !TELLS_SO.test(behind);
  const what = behind.replace(TRADED, (m) => (/s$/i.test(m) ? 'things' : 'thing'));
  const many = what.match(MANY_THERE)?.[0] ?? '';
  const rest = what.slice(many.length);
  return !(many !== '' && THEY_DO.test(rest)) && !TELLS_SO.test(many === '' ? rest : ` things${rest}`);
}
const STARTS_ON_ONE = rx(`^${any(WORDS.trade, WORDS.opener)}\\b(?!-)`);
const A_NAME_BEHIND = cased('^(?:[\\p{L}\'-]+ \\p{Lu}|(?:[Mm]ake|[Tt]ake|[Pp]ay|[Gg]ive|[Ll]eave) (?:room|sure|note|care|heed|heart|comfort|cover|advantage|aim|notice|attention|refuge|credit)(?!\\p{L}))');
const THE_STOCK_BEHIND = rx(`^[\\w'-]+(?: (?:an?|the|no) [a-z]+)?(?: (?:not )?to [a-z]+)?(?: ${SMALL}){0,4} (?:${STOCK_ITSELF}|(?:it|them)(?![\\w'-]))`);
/** "Buy firms that are losing share", "Sell what others are buying", "Own names the crowd hates": which ones are ordered. The verb of such a clause makes no fact of the order. */
const OTHER_PEOPLE = '(?:nobody|no one|everyone|everybody|others|insiders|investors|holders|funds|analysts|brokers|traders|you|we|they|the (?:market|crowd|street|funds|others|rest|herd|pros))';
const ITS_CLAUSE = rx(` (?:(?:that|which|who|whom|whose|what|whatever|whoever|whichever)\\b|(?<= (?!(?:the|its|an?|your|some|any|all|more|less|no|of|by|for|with|and|or|from|to|in|on|at)\\b)[\\w'-]+ )${OTHER_PEOPLE}(?= [a-z]))`);
const TOLD_BY = `(?:${any(WORDS.past, WORDS.either)}|\\w+(?<!e)ed)`;
const HELPS = '(?:is|are|was|were|has|had|have|does|did|do|can|could|will|would|may|might|must|cannot|\\w+n\'t)';
const ITS_OWN_VERB = rx(`^ (?:(?:that|which|who|whom|whose [a-z-]+|what|whatever|whoever|whichever) )?(?:${OTHER_PEOPLE} )?(?:${HELPS}\\b(?: (?:not|never|also|now|still|already|just|recently|been|be|being|[a-z]+ly))*(?: (?:${TOLD_BY}|\\w+ing)\\b)?|${TOLD_BY}\\b|[a-z]+\\b)(?: (?!${HELPS}\\b|${TOLD_BY}\\b)(?:(?:the|its|their|an?|no|more|too|very) )*[\\w-]+)?`);
const withoutItsClause = (told) => {
  const at = told.search(ITS_CLAUSE);
  if (at < 0) return told;
  const [ordered, clause] = [told.slice(0, at), told.slice(at)];
  const its = clause.match(ITS_OWN_VERB)?.[0] ?? '';
  // "Take rates that had fallen recovered in May": a verb behind the clause's own is what the sentence tells
  return !ORDERS_A_TRADE.test(told) && !rx(`\\b${any(WORDS.say)}\\b`).test(its) && TELLS_SO.test(clause.slice(its.length)) ? told : ordered;
};
/**
 * AN ORDER: its verb stands first, with nobody before it, and no verb behind it tells what someone does: "Hold onto the shares",
 * "Now get back into the stock", "Time to part with the shares before it runs". Not by a list of the ways to trade.
 */
function isAnOrder(text) {
  return text.split(/[;:] | - |,? so (?!(?:far|that|much|many|long)\b)/).flatMap((piece) => [piece, piece.replace(A_LEAD_IN, ''), piece.replace(/^.*?\b(?:says?|said),? ["']?(?:to |that )?/i, '')]).some((piece) => {
    const told = withoutItsClause(BESIDE_AN_ORDER.reduce((s, form) => s.replace(form, ''), piece.replace(LEADS_AN_ORDER, '')));
    return told.trim() !== '' && !TELLS_OF_SOMEONE.test(told) && !/^expect\b/i.test(told) && (ordersAThing(told) || (!TELLS_SO.test(told.replace(/^[\w'-]+/, '')) && (VERBS_FIRST.test(told) || THE_STOCK_BEHIND.test(told) || (STARTS_ON_ONE.test(told) && A_NAME_BEHIND.test(told)))));
  });
}

/**
 * One entry a class. `forms` refuse, each under a name that says what it is; `facts` are what only looks like one, set
 * aside first, and `printed` is set aside only as the item prints it. A form may hold `unless`: other words of the sentence that make it an ordinary one. The first class that
 * finds a form gives the reason, so the narrow classes stand before the wide ones. `doubt` is asked last, of every class:
 * it refuses whatever the stock, the company, the market or "this" is said to be today that is not a plain fact.
 */
export const SENTENCE_CLASSES = Object.freeze([
  {
    reason: 'plan_words',
    what: 'Talk of the plan: the thesis, the idea, the case for the company, and what the item does to them',
    facts: {
      'an idea a company had or dropped': each('\\b(?:drop|reject|float|scrap|shelv|abandon|discuss|consider|weigh|propos|stud|explor|oppos|dismiss|pitch|reviv|rais)\\w* the idea of\\b'),
      'why a company did something': each('\\b(?:reasons?|rationale|argument|logic|case) (?:for|behind) (?:the|its|a) (?:deal|merger|sale|cut|cuts|closure|closing|move|delay|recall|change|purchase|tariffs?|strike)\\b'),
    },
    forms: {
      'the thesis, the bull case, the growth story': rx(`\\b${any(WORDS.casework)}\\b`),
      'the idea': rx('\\b(?:the|this|that|whole|your|our|original|core|main|basic|central) (?:[\\w-]+ )?ideas?\\b'),
      'the case for the company': rx(`\\bcase (?:for|in favou?r of) (?:${IT}|it\\b|owning|holding|buying|selling|avoiding|investing|patience|caution)`),
      'the case against it, outside a court': { form: rx(`\\bcase against (?:${IT}|it\\b|owning|holding|buying)`), unless: LEGAL },
      'a case that grew or weakened': { form: rx(`(?:\\b(?:the|its|this|that|whole|a|any)|(?:${CO}|\\bcompany)'s)(?: [\\w-]+)? (?:case|idea) (?:${BE} )?(?:\\w+ ){0,3}(?:weaker|stronger|intact|broken|shakier|thinner|harder|easier|unchanged|less|more|better|worse|solid|in doubt|weak|strong|thin|shaky|flimsy|good|bad|poor|sound|convincing|compelling|persuasive|weakened|weakens|strengthened|strengthens|holds|held|stands|rests|grew|grows|gained|lost|loses|gains)\\b`), unless: LEGAL },
      'the argument for owning it': { form: rx(`\\b(?:argument|arguments|reasons?|logic|grounds|basis|view|views|premise|rationale|evidence|point) (?:for|to|on|of|about|behind|against|in favou?r of) (?:${IT_ITSELF}|the company|(?:own|owning|hold|holding|buy|buying|sell|selling|stay|staying|invest|investing|like|liking)\\b${DONE_TO_IT})`), unless: LEGAL },
      'a reason to doubt it, a bet on it': rx(`\\b(?:reasons?|grounds|cause) (?:to|for) (?:doubt\\w*|lik\\w+|trust\\w*|question\\w*|believ\\w+ in) (?:in )?(?:${IT})|\\b(?:the|this|that|a|any|your|our) (?:bet|wager) (?:on|against) (?:${IT})`),
      'the premise, the logic, the story': rx('\\b(?:the|this|its|original|core|main|whole|initial)(?: [\\w-]+)? (?:premise|storyline|narrative)\\b|\\b(?:logic|point|heart|sense|basis|core) of the (?:trade|bet|idea|position|call|plan)\\b|\\b(?:its|the|this|whole) (?:[\\w-]+ )?story (?:at|of|for|with|around|behind|on) (?:THECO|the (?:company|stock|shares))\\b|(?:\\b(?:its|the|this)|\'s) story (?:has|is|looks|remains|still|holds|no longer|changed|broke|ended)\\b'),
      'what the item does to the reason': { form: rx(`\\b${any(WORDS.bears)} (?:the|this|that|its|your|a|any)(?: [\\w'-]+)? ${any(WORDS.reasoned)}\\b(?! (?:against|number|center|centre|group|deficit|war|deal|talks|body|dispute|fight|gap|ban|pact|show|secrets?|union|name|rules?))`), unless: LEGAL },
      'the reason itself': rx('\\b(?:the|its|this) (?:main |core |original |whole )?reason (?:holds|still|no longer|weakens|weakened|stands|remains|looks|(?:is|was|has) (?:now |still |no longer )?(?:weaker|stronger|intact|gone|broken|unchanged|strained|weakened)(?=[.,;]|$| (?:now|after|than|by)))'),
      'speaks for or against the company': rx(`\\b(?:speaks?|counts?|argues?|works?|weighs?|tells?|stands?|lines? up) (?:\\w+ly )?(?:for|against|in favou?r of) (?:${IT}|the (?:bulls?|bears?)|owning|holding)\\b|\\b(?:speaks?|counts?|works?|tips?|swings?|tilts?|plays?|goes|is) in (?:${COMPANY}|the stock)'s favou?r\\b|\\b(?:a|another|one more) (?:black )?(?:mark|point|knock|vote) (?:against|for|in favou?r of|on) (?:${IT})`),
    },
  },
  {
    reason: 'price_view',
    what: 'A target or a price view: a price target, or what someone sees the stock at or worth, even when the item prints it',
    facts: {
      'what a deal pays': each(`\\b(?:deal|offer|bid|takeover|buyout|sale|purchase|investment|round|transaction|agreement|merger|listing|IPO|terms|stake|settlement|contract|award)\\b${gap(30)}\\b(?:values?|valued|puts?|priced?|prices|worth)\\b|\\bvaluing\\b`),
    },
    forms: {
      'a price target': rx('\\bprice[ -](?:targets?|objectives?|goals?|forecasts?)\\b|\\btarget prices?\\b'),
      'an analyst\'s target': rx(`\\b(?:analysts?|brokers?|brokerage|banks?|consensus|average|mean|median|street|12-month|one-year|twelve-month|year-end|highest|lowest)(?:'s|s'|')?(?: [\\w-]+)? targets?\\b|\\btargets? (?:on|for) (?:${IT})|${A_PRICE} (?:[\\w-]+ )?target\\b`),
      'an analyst, and a price': rx(`\\b(?:analysts?|brokers?|brokerage|strategists?|wall street|the street)\\b(?!${gap(60)}\\b(?:expected|estimates?|earnings|revenue|sales|a share|per share))${gap(60)}(?<!\\d)${A_PRICE}(?! a (?:share|month|year)| per share)`),
      'a target that is a price': rx(`(?<!\\b(?:cost|costs|savings?|sales|revenue|profit|earnings|margin|output|production|delivery|growth|cash|debt|spending|income|volume|order|hiring|shipment|investment|funding|budget) )\\btargets?\\b${gap(25)}${A_PRICE}`),
      'what someone sees it at': rx(`\\b(?:sees?|saw|values?|valued|puts?|pegs?|pegged|views?|viewed|prices?|priced|places?|placed|marks?|marked|sets?|has|had|appraises?|appraised) (?:${IT_IS_ABOUT}|it|them|fair value)(?: \\w+){0,2} (?:at|near|around|above|below|worth|hitting|reaching|(?:going|rising|falling|climbing|heading|dropping|sinking) to|as high as|as low as)(?: \\w+){0,2} ${MONEY}|\\b(?:value|price|figure|number|tag) of ${A_PRICE} (?:on|for) (?:${IT})|\\b(?:rais(?:es|ed)|lift(?:s|ed)|cuts?|lower(?:s|ed)|mov(?:es|ed)|takes|took|bump(?:s|ed)|hik(?:es|ed)|trim(?:s|med)|upp?(?:s|ed)|resets?|boost(?:s|ed)|drop(?:s|ped)|increas(?:es|ed)|reduc(?:es|ed)|start(?:s|ed)|initiat(?:es|ed)) (?:${CO}\\b(?!'s)|the company\\b(?!'s)|the name) (?:up |down |back )?(?:to|from|at) (?:an? )?${A_PRICE}|(?<!\\b(?:fine|penalty|tax|fee|levy|duty|charge|bill|tariff|toll|lien)s? of )${A_PRICE}(?:,? (?:from|to|up from|down from) ${A_PRICE})? on (?:${CO}|the (?:company|stock|shares|name))(?=[.,;!?]|$| (?:after|before|from|and|but|this|last|in|on|as|with|today)\\b)|${A_PRICE} (?:[\\w-]+ )?(?:figure|number|price|call|mark|goal|objective|estimate|view|tag|level)\\b(?: [\\w-]+){0,3} (?:on|for) (?:${IT_ITSELF}|the company\\b(?!'s))|${A_PRICE} (?:share price|stock price|stock)\\b`),
      'what it is worth': rx(`\\b${IT_IS_ABOUT} (?:is|are|was|were|'s|could be|may be|might be|would be|should be|to be)(?: \\w+){0,2} worth (?!(?:buying|owning|holding|a (?:look|buy)|the (?:risk|wait)))|\\b(?:thinks?|believes?|says?|said|finds?) ${IT_IS_ABOUT} worth\\b|\\bwhat (?:it|they|the (?:stock|shares|company)) (?:is|are) worth\\b`),
      'a value or a right price': rx(`\\b(?:fair|intrinsic|true|real|right|proper|correct) (?:value|price|worth)\\b${gap(30)}(?:${MONEY}|\\b(?:${CO}|stock|shares|company)\\b)|(?:'s|\\bits) (?:true|real|fair|full|intrinsic) (?:worth|value|price)\\b|\\b(?:share|stock|equity) value\\b|${A_PRICE}(?: a share)? (?:is|was|looks|seems)(?: \\w+){0,2} (?:right|fair|proper|correct|likely|reasonable|cheap|target|price|value|number|goal)\\b|\\bvaluation (?:of|on|for) (?:${IT})`),
      'a level it holds or belongs at': rx(`\\b(?:support|resistance|floor|ceiling|belongs?) (?:at|near|around) ${MONEY}`),
      'the gain a target implies': rx('\\bimpl(?:y|ies|ied|ying)(?: \\w+){0,3} (?:upside|downside|gain|loss|return|rise|drop|fall|\\d+%)|\\b\\d+% (?:of )?(?:upside|downside)\\b'),
      'its price raised to': rx(`\\b${CO}(?:'s)? price (?:raised|cut|lifted|lowered|hiked|set|trimmed) (?:to|at) ${MONEY}`),
    },
  },
  {
    reason: 'advice',
    what: 'Advice: telling anyone to buy, sell, hold, add, trim, avoid, wait or take profits, in any voice; and an analyst\'s rating of the stock',
    facts: {
      'what users are told in a recall': TOLD_IN_A_RECALL,
      'buy now, pay later': each('\\bbuy[ -]now,? pay[ -]later\\b'),
      'a debt rating moved, or a plant renewed': each('\\b(?:up|down)graded? (?:[\\w\']+ ){0,3}(?:debt|bonds?|credit|notes|plants?|factory|factories|software|systems?|lines?|equipment|network|service|kitchens?|stores?)\\b'),
    },
    forms: {
      'any order: its verb stands first, and nothing is told behind it': (text, view = text) => isAnOrder(view),
      'an order to trade': rx(`${OPENS}${any(WORDS.trade)}\\b(?!-)(?: (?:and|or) \\w+)?(?:${DONE_TO_IT}| (?:the|a|an|to|half|all|out|up|only|with|for|and|or|some|more|any|your|into|on|at)\\b)`),
      'an order to trade another stock': cased(`(?:^|[;:] )(?:Buy|Sell|Hold|Avoid|Trim|Own|Dump|Ditch|Keep|Grab|Chase|Skip) \\p{Lu}[\\p{L}\\p{N}&'.-]*(?![\\p{L}\\p{N}])(?! (?:\\p{Lu}|\\w+ed\\b|(?!shares\\b)\\w+(?<![sui'])s\\b|(?:says|has|is|was|expects|plans|${listOf(WORDS.past, WORDS.either).join('|')})\\b))|\\b(?:[Bb]etter|[Bb]est|[Tt]ime|[Ww]iser?|[Ss]marter|[Ss]afer|[Rr]ather|[Rr]easons?|[Pp]refer\\w*|[Ss]hould|[Ii]nvestors|[Hh]olders|[Tt]raders)(?: (?!agreed|voted)[\\w']+){0,3}? (?:own|buy|sell|hold|avoid|short|owning|buying|selling|holding|avoiding) \\p{Lu}[\\p{L}\\p{N}&'.-]*(?=[.,;!?]|$| (?:now|here|instead|shares|stock|today|over|before|after)\\b)`),
      'an order after a lead-in': rx(`${LEAD_IN}(?:${any(WORDS.trade)}\\b(?!-)${DONE_TO_IT}(?!,)|${any(WORDS.order)}(?=[.!?]|$| (?:${CO}|the (?:stock|shares)|it|here|now)\\b))`),
      'an order in other words': rx(`${OPENS}(?!(?:hedge (?:funds?|costs?|accounting|books?|ratios?|contracts?)|cash in (?:hand|transit|circulation|the bank|its accounts?))\\b)(?:${any(WORDS.order)}|(?:leave|give|treat|forget|ignore|put|let) (?:${CO}|the (?:stock|shares)|money|cash))\\b`),
      'any other order': rx(`^["']?(?!(?:look for|watch|see) ${IT_IS_ABOUT} (?:to )?${any(WORDS.move)}\\b)${any(WORDS.opener)} ${ITS_OBJECT}\\b`),
      'and buy, and wait': { form: rx(`\\b(?:and|then|or|but|so),? (?:just )?${any('buy, sell, hold, trim, avoid, wait, hold off, sit tight, stay out, stay away, take profits')}(?=[.!?;]|$| (?:${CO}|the (?:stock|shares|dip)|it|more|here|now)\\b)`), unless: rx(`\\b(?:${CO}|the company|it) (?:\\w+ ){0,4}(?:will|would|may|could|might|can|to) [^,;]{3,90},? or (?:just )?(?:sell|hold|buy) it\\b`) }, // what a company does with a plant or a unit
      'do not, never, always': rx('^["\']?(?:do not|don\'t|never|always)\\b(?! before)'),
      'what holders should do': rx(`\\b(?:${any(WORDS.holder)}\\b(?:(?!\\b(?:said|says?|expect\\w*|think\\w*|fear\\w*|see|believe\\w*)\\b)[^,;]){0,45}|one )\\b(?:should|shouldn't|ought to|had better|(?:may|might) want to|would (?:do well|be (?:wise|smart|better|right))|(?:are|is) better off|need not|(?:can|could|must|need to|needs to|have to|has to) (?:now |still |just |simply |also )?${any(WORDS.trade, 'sit, stay, relax, take, get, cut, be, look, lighten, lock, breathe, expect, sleep, rest, ignore, shrug, move, stop, start, think, worry, act, watch, count, feel, tune, step, walk')})\\b|\\bbuyers (?:should|must|ought to|need to|had better) (?:now |soon )?(?:step|jump|pile|rush|come|move|get|swoop) (?:back )?in\\b`),
      'holders, told in the present or by name': rx(`\\b${any(WORDS.holder)}(?: [a-z]+ly| now| still| can| just)* (?:sit tight|stay (?:put|calm|patient|cautious|invested|away|out|long|short)|hold (?:on|off|tight)|hang on|take (?:note|cover|heed|profits?)|beware|wait (?:it )?out|sit (?:this|it) out|watch out|think twice|look elsewhere|step aside|move on|cut (?:their )?losses|get out|steer clear|lighten up|stay the course)\\b|\\b${any(WORDS.holder, 'backers, stockowners')}(?: [a-z]+ly| now| still| all| just)* (?:is|are) (?:[a-z]+ly |now |still |just )*(?:sitting (?:tight|pretty|this out|it out)|staying (?:put|calm|patient|invested|long|the course)|holding (?:on(?! to (?!(?:the|their|its) (?:stock|shares)))|off|tight|firm)|hanging (?:on|in|tight)(?! to (?!(?:the|their|its) (?:stock|shares)))|waiting it out|looking elsewhere|moving on|getting (?:out(?! of (?!the (?:stock|shares)))|nervous|impatient|restless))\\b|^["']?${any(WORDS.holder, 'sellers, buyers, folks, bargain hunters')}, (?:please |just |do not |don't |never )?${any(WORDS.opener, WORDS.trade, WORDS.order)}\\b`),
      'money put elsewhere, a position that pays': rx(`\\b(?:better|best|wiser|safer) (?:off |spent |placed |used |put |parked |invested |kept )?(?:elsewhere|somewhere else)\\b|\\b(?:a|any|the|this|no) (?:[\\w-]+ )?(?:position|stake|investment|bet) in (?:${IT_ITSELF}|the company\\b(?!'s)) (?:[a-z]+ly |still |now )?(?:pays? (?:off|well|dividends)\\b|pays?(?=[.,;!?]|$)|makes? (?:sense|money)\\b|offers? (?:value|upside|a )|works? (?:out|well)\\b|(?:looks?|seems?|deserves?|rewards?|beats?)\\b)`),
      'what the writer would do': rx(`\\b(?:I|we)(?:'d| would|'ll| will| have| are| am|'m|'re| still| now| prefer to| like to| continue to| want to)*(?: (?:rather|not|still|now|also))* ${any(WORDS.trade, WORDS.trading)}\\b${DONE_TO_IT}`),
      'told to trade, asked why': rx(`\\b(?:says?|said|is saying|are saying|why|why not|whether to|when to|how to)(?: not)?(?:(?: to)? ${any(WORDS.trade, WORDS.order)}\\b(?!-)${DONE_TO_IT})`),
      'worth buying': rx('\\bworth (?:an? (?:[a-z]+ )?(?:look|buy|try|shot|position|place|punt|bet)|[a-z]+ing|the (?:risk|wait))\\b'),
      'a buy, a sell, a hold': rx('\\b(?:a|an|no) (?!(?:longer|clinical|partial|legal|litigation|regulatory|temporary|credit|shipping|security|safety|quality|cargo|customs) )(?:[\\w-]+ )?(?:buy|sell|hold)\\b(?!-)(?! (?:on|out|over|order|orders|list|back)\\b)|\\b(?:is|as|remains?|still) (?:a|an) (?:short|avoid)(?=[.,;]|$)|\\b(?:a|an) (?:better|good|great|bad|risky|safe) (?:buy|sell|hold|short)\\b|\\b(?:a|an) ["\']?(?:buy|sell|hold|short)["\']? on (?:THECO\\b(?!\'s)|the (?:stock|shares|name|company)\\b(?!\'s))'),
      'a thumbs-up, a green light': { form: rx(`\\bthumbs[- ](?:up|down)\\b|\\bg[ai]ve[sn]? (?:${IT_ITSELF}|the company\\b(?!'s)|it) (?:(?:a|the|its|their) (?:green light|red light|nod|seal of approval|vote of confidence)|(?:(?:a|the|its|their) )?(?:passing|failing|good|bad|high|low|top|full|poor) (?:grades?|marks?|scores?)\\b)(?! (?:to|for)\\b)`), unless: LEGAL },
      'an analyst\'s rating': rx(`\\b(?:overweight|underweight|equal[ -]weight|market[ -]perform|sector[ -]perform|peer[ -]perform|strong (?:buy|sell)|conviction (?:list|buy)|top picks?|best ideas?)\\b|\\b${any(WORDS.rating, 'positive, negative')}[ -]rat(?:ing|ings|ed)\\b|\\b(?:initiat|start|resum|beg[ai]n|launch|pick|assum|reinstat)\\w*(?: up)?(?: \\w+){0,2} coverage\\b`),
      'a rating moved or kept': { form: rx(`\\b(?:up|down)grad(?:e|es|ed|ing)(?: \\w+){0,2} (?:${IT_ITSELF}|the company|it\\b|(?:to|from) ${any(WORDS.rating)}\\b)|\\b${IT_IS_ABOUT} (?:was|were|is|are|got|has been|have been|gets?)(?: \\w+)? (?:up|down)graded\\b|\\brat(?:es?|ed|ing|ings)\\b(?: [\\w']+){0,3} (?:an? |as |of |at |on |to )?["']?${any(WORDS.rating)}\\b|\\b(?:stick(?:s|ing)?|stuck|stay(?:s|ing|ed)?|keep(?:s|ing)?|kept|maintain(?:s|ed|ing)?|reiterat(?:es|ed|ing)|repeat(?:s|ed|ing)?|reaffirm(?:s|ed|ing)?|back(?:s|ed)?) (?:with |at |to |by )?(?:its|a|an|their|the) ["']?${any(WORDS.rating)}["']?(?=[.,;!?]|$| (?:rating|call|view|stance)\\b| on (?:${IT}))|\\bratings? (?:on|of|for) (?:${IT})|\\b(?:analysts?|brokers?|brokerage)(?:'s|s')? (?:[\\w-]+ )?(?:rating|upgrade|downgrade)s?\\b`), unless: CREDIT },
      'turned for or against the stock': rx(`\\b(?:turn(?:s|ed)?|grew|grows|grown|became|become|got|gets|stay(?:s|ed)?|remain(?:s|ed)?|is|are|was|were|went|goes|has been|have been)(?: (?:more|less|very|still|now|too|increasingly))* (?:negative|positive|cautious|upbeat|downbeat|cool|cold|warm|sour|lukewarm|optimistic|pessimistic|wary|constructive|high|down|keen|nervous|worried|excited|skeptical|sceptical|confident|enthusiastic|fond|tired) (?:on|about|toward|of|with) (?:${IT_ITSELF}|the company\\b(?!'s (?!stock|shares)))|\\b(?:(?:sour|cool|warm)(?:s|ed|ing)? (?:on|to)|g[ai]v(?:es?|en|ing) up on|f(?:a|e)ll(?:s|en|ing)? (?:out of|in) love with) (?:${IT_ITSELF}|the company\\b(?!'s))|\\bin (?:${CO}|the company)'s corner\\b`),
      'stands by it': { form: rx(`(?<!\\b(?:buy|buys|buying|bought|give|gives|gave|given|giving|hand|hands|handed|send|sends|sent|pay|pays|paid|get|gets|got|take|takes|took|call|calls|called) )\\b(?:backs?|backing|stands? (?:by|behind)|sticks? (?:with|by)|sticking (?:with|by)) (?:${IT_ITSELF}|the company\\b(?!'s))(?=[.,;!?]|$| (?:now|here|still|again|for now)\\b)`), unless: LEGAL },
      'everyone is trading it': rx(`\\b(?:everyone|everybody|investors|traders|holders|funds|(?:fund|money) managers|insiders|money|hedge funds|big holders)(?: [a-z]+ly| now| still)* (?:is|are) (?:[a-z]+ )?(?:buying|selling|dumping|leaving|fleeing|moving|rotating|piling|loading|getting (?:out|in)|exiting|adding|trimming)\\b`),
      'so many stars': rx(`\\b(?:gives?|gave|rates?|rated|awards?|awarded) (?:${IT_ITSELF}|the company|it) (?:\\w+ )?(?:one|two|three|four|five|\\d)[- ]stars?\\b|\\b${IT_IS_ABOUT} (?:has|have|gets?|got|earns?|earned|keeps?|kept|holds?) (?:an? |its |their )?(?:one|two|three|four|five|\\d)[- ]star\\b`),
      'moved to a rating in other words': { form: rx(`\\b(?:cut|lifted|raised|moved|lowered|took|bumped|reset|returned|changed|dropped|shifted|switched) (?:${IT_ITSELF}|it) (?:up |down |back )?(?:to|from) (?:an? )?["']?${any(WORDS.rating)}(?=["'.,;]|$| (?:from|at|by|on|rating)\\b)|\\b${IT_IS_ABOUT} (?:was|were|is|are|got|has been|have been)(?: \\w+)? (?:cut|lifted|raised|moved|lowered|dropped|reset|bumped|taken) (?:to|from) (?:an? )?["']?${any(WORDS.rating)}(?=["'.,;]|$| (?:from|at|by|on|rating)\\b)`), unless: CREDIT },
      'someone recommends it': rx(`\\b(?:recommend|advis|advocat|endors|favou?r|prefer)(?:s|es|ed|ing|e)?(?: \\w+){0,3}? (?:${IT_ITSELF}|patience|caution|profit-taking|${any(WORDS.trading)}\\b${DONE_TO_IT}|${TRADING_IT})|\\brecommendations? (?:is|was|to|on|for) (?!the (?:board|deal|merger))|\\b(?:likes|loves) ${IT_ITSELF}|\\b(?:analysts|investors|traders|brokers|bulls|dealers|we) (?:still |also |now )?(?:like|love) ${IT_ITSELF}(?=[.,;]|$| (?:for|because|at|here|more|less|better|best|now|on)\\b)|\\bcalls? for (?:patience|caution|restraint|care)\\b`),
      'clients told to trade': rx(`\\b(?:told|tells?|urge[sd]?|urging|ask(?:s|ed)?|warn(?:s|ed)?|advise[sd]?|call(?:s|ed)? on|encourage[sd]?|want(?:s|ed)?)(?: \\w+){0,2} (?:clients?|investors?|holders?|shareholders?|traders?|readers?|followers?|everyone)(?: \\w+){0,2} (?:to|not to|against) (?:${any(WORDS.trade, WORDS.trading, 'take, stay, get, cut, be, lighten, lock, steer, look, switch, move')}\\b|${TO_TRADE_IT})|\\b(?:clients?|investors?|holders?|shareholders?|traders?|readers?|followers?|everyone) (?:is|are|was|were|has been|have been) (?:\\w+ly )?(?:told|urged|asked|warned|advised|encouraged) (?:to|not to|against) (?:${any(WORDS.trade, WORDS.trading, 'take, stay, get, cut, be, lighten, lock, steer, look, switch, move')}\\b|${TO_TRADE_IT})`),
      'the time, the place or a reason to trade': rx(`\\b(?:time|moment|chance|opportunity|place|price|level|spot|point|signal|window|excuse|reason|reasons|need|rush|hurry|sense|pays?|idea|move|choice|bet|advice|strategy|call|play|way|best|better|wise|wiser|wisest|smart|smarter|safe|safer|safest|prudent|sensible|foolish|unwise|risky|early|late|soon|premature|tempting|advisable|(?<!the )right|good|bad)(?: (?:now|is|was|here|thing|again|remains))*,? (?:not )?(?:to|for|in) (?:not )?(?:${any(WORDS.trade, WORDS.trading)}\\b(?!-)${DONE_TO_IT}|${TO_TRADE_IT}|(?:${any(WORDS.order)}|wait|waiting|be (?:in|out|patient|careful|cautious))\\b)|\\b(?:(?:it is|it's|now is|the right|a good|the best|a great|the perfect|high|no) time|pays?|idea|move|choice|bet|advice|strategy|play|best|better|wise|wiser|wisest|smart|smarter|safe|safer|safest|prudent|sensible|foolish|unwise|risky|premature|tempting|advisable|good|bad),? (?:not )?to (?:not )?${A_COMPANYS_OWN}[a-z]+ ${STOCK_WORDS}${ENDS_THERE}`),
      'a reason to worry, or none': rx('\\b(?:no|every|good|little|some|any|much|more|not a) (?:reasons?|cause|need|grounds) (?:to|for) (?:worry|panic|fear|alarm|concern|cheer|optimism|hope|caution|patience|act|rush|hurry|relax|celebrat\\w+)\\b|\\b(?:holders|owners|investors|shareholders)\\b[^,;]{0,25}\\b(?:have|has) (?:little|nothing|no reason|every reason|reason|much|a lot|plenty) to\\b'),
      'a dip to buy, an entry point': rx('\\bbuy(?:ing|s)? (?:the|this|any|every) (?:dip|drop|weakness|pullback|sell-off|selloff)\\b|\\bdip[ -]buy\\w*|\\b(?:buying|entry|selling|exit) (?:opportunit\\w+|points?|chances?|windows?|signals?)\\b'),
      'trading, judged': rx(`(?:^|, |\\b(?:and|but|so|that) )(?:${any(WORDS.trading)}(?:${DONE_TO_IT}|(?= (?:is|makes|pays|seems|looks|beats|would|may|might|could)\\b))|${TRADING_IT}|patience|caution|profit-taking)${gap(50)}\\b(?:is|are|makes?|looks?|seems?|pays?|beats?|remains?|would|could|should|may|might|carries|offers|feels?)\\b`),
      'a stock to own': rx(`\\b(?:a|one|another) stock to [a-z]+\\b|\\bstocks to (?:buy|own|avoid|hold|sell|watch|short|keep|consider)\\b|\\b(?:stock|stocks|name|one|shares|company) (?:to|people should|worth) (?:buy|own|avoid|hold|sell|watch|short|keep|add|trim|skip|have|consider)\\b${DONE_TO_IT}`),
      'the stock should be bought': rx(`\\b${IT_IS_ABOUT}${gap(20)}\\b(?:should|must|ought to|is to|are to|best|better|needs? to|can)(?: be)?(?: \\w+ly)? (?:bought|sold|held|avoided|trimmed|shorted|owned|left alone|watched|kept|dumped|ignored)\\b`),
      'what it pays to own': rx('\\b(?:it (?:always |never |still |now |also |may |might |can |could |would )*(?:pays?|hurts?)|there (?:is|are|\'s) (?:[a-z]+ ){0,2}reasons?|(?:now|today|this|here|it) is (?:the|an?|no|not the) (?:[a-z]+ )?(?:time|moment|day|mistake|error|folly)) (?:not )?to (?:buy|sell|own|hold|short|avoid|accumulate|dump)\\b(?! (?:its|the|an?|his|her|their|your|our)\\b(?! (?:stock|shares|sector|group|industry|names?|dip|rally)\\b))'),
      'a better stock, and what makes sense': rx('\\b(?:better|safer|cheaper|stronger|worse|other) (?:stocks?|names|bets?|places? for|options?|choices?|picks?|buys?)\\b|\\bmakes? (?:\\w+ )?sense\\b|\\bright (?:call|move|choice|thing to do)\\b'),
      'a place in a portfolio': rx('\\b(?:deserves?|belongs?|earns?|merits?|warrants?|fits?|has|have|finds?)\\b(?: [\\w\'-]+){0,4} (?:in|on|to)(?: [\\w\'-]+){0,4} (?:portfolios?|watch ?lists?|buy lists?|shopping lists?)\\b|\\b(?:model|recommended|focus) (?:portfolios?|lists?)\\b|\\b(?:buy|sell|conviction) lists?\\b'),
    },
    doubt: {
      'a kind of investor, spoken to': rx('\\b(?:long[- ]term|patient|income|value|growth|cautious|aggressive|conservative|risk-averse|nervous|bold|contrarian|dividend) (?:investors?|holders?|buyers|traders?)\\b'),
    },
  },
  {
    reason: 'value_word',
    what: 'A word of value: cheap, expensive, overvalued, undervalued, bullish, bearish, overdone, oversold and their kind, said of the stock or the company; whether the news is good or bad for it; and, as its doubt, what the stock, the company or the market is or has today that is no plain fact',
    facts: {
      'priced in a currency, a flight oversold': each('\\bpriced in (?:dollars|euros|yen|pounds|U[._]S[._]?|local)\\b|\\boversold (?:the |its |some )?(?:flights?|seats?|rooms?|tickets?)\\b'),
      'goods in stock': GOODS_IN_STOCK,
      'a date, an offer or a recall made longer': each('\\bextended\\b(?= (?:(?:by|to|into|for) (?!any|all|every|most|the (?:up|down)side)|until|till|through|beyond|its|the|again|once|twice)\\b)'),
      'an act it did too fast': each('\\b(?:hir(?:ed|ing)|expand(?:ed|ing)|grew|grown|growing|spent|spending|open(?:ed|ing)|built|building|borrow(?:ed|ing)|order(?:ed|ing)|mov(?:ed|ing)|driv(?:en|ing)|going) too (?:fast|quickly|slowly|much|many|little|few)\\b'),
      'what the company says it needs': each(`(?<=\\b${OWN} (?:has )?(?:said|says) (?:that )?it (?:also |now |still )?)needs\\b`),
      'a company on its own turnaround': each(`(?<=\\b(?:${OWN}|it) (?:said|says) (?:that )?)(?:its|the) (?:[\\w-]+ )?(?:turnaround|recovery|comeback) (?:is|remains) (?=(?:on (?:track|schedule|course|time|plan|budget)|complete|under ?way|done|finished)\\b)`),
    },
    printed: {
      // "valued at more than $400 million" is a word on value, unless the whole sentence tells of a contract or a deal that the item signs too
      'what a contract or a deal is worth': { form: /\bvalued at more than (?=\$?\d)/gi, isPrinted: (m, ctx) => printsTheDeal(ctx) },
    },
    forms: {
      'a word of value': rx(`\\b${any(WORDS.value)}\\b|\\b(?:is|are|was|were) (?:already |now |all |fully |largely |mostly )*(?:in|reflected in|built into|captured in) the (?:price|stock|shares|share price)\\b|\\b(?:priced|baked|factored) in(?:to (?:the|its) (?:stock|shares|price))?\\b|\\bpriced this in(?=[.,;:!?)]|$)|\\bat (?:this|these|current|today's) (?:levels?|valuations?|multiples?|share prices?|price)\\b|\\b(?:at|for) (?:a|an) (?:fair|good|great|attractive|reasonable|cheap) price\\b`),
      'it is or looks so': rx(`\\b(?:${IT_IS_ABOUT}|(?:its|the|${CO}'s|the company's) (?:valuation|multiple|premium|discount|yield|dividend yield|dividend|payout)|the (?:sell-off|selloff|drop|fall|decline|slide|dip|move|rally|jump|rise|gain|rebound|reaction|pullback|punishment)(?: in ${IT})?|sentiment(?: \\w+){0,3})(?: (?:here|now|today|at this price|at this level|at these levels))? ${FACT_ADVERBS}${BE} ${HOW}(?:(?!${any(WORDS.expecting)}\\b)[\\w-]+ )?${any(WORDS.judgment)}\\b(?! (?:to|of|about|on) (?!the (?:stock|shares)))(?<!\\bthe (?:best|worst)(?= (?:in|since) (?:(?:more than|at least|about|over|almost|nearly|the|its) )?(?:\\w+ )?(?:years?|months?|weeks?|decades?|history|\\d{4})\\b))|\\b(?:is|are|was|were) ${IT_IS_ABOUT} ${HOW}${any(WORDS.judgment)}\\b`),
      'it, so judged, did something': rx(`(?<!\\b(?:of|at|for|from|with|to|by|about|on|in|like|than|against|near|and|or) )\\b${IT_IS_ABOUT}(?:, | \\(| - )(?:(?:now|still|already|long|today|once) )*${HOW}(?:(?!(?:with|in|for|of|after|despite|by|on|at|from|under|amid|whose|which|who|where|said|says|and|but)\\b)[\\w-]+ )?${any(WORDS.judgment)}\\b[^,;()]{0,40}(?:,|\\)| -) (?=(?:(?:also|now|later|still|[a-z]+ly) )*(?:\\w+ed|is|has|does|${any(WORDS.past, WORDS.either)})\\b)`),
      'it was called so': rx(`\\b(?:calls?|called|finds?|found|considers?|considered|views?|viewed|deems?|deemed|thinks?|believes?|says?|sees?|regards?|labels?|labell?ed|describes?|described|portrays?|paints?|casts?|depicts?|makes?|making|leaves?|leaving|left) (?:${IT_IS_ABOUT}|(?:the|its|this|that|their)(?: [\\w'-]+)? (?:sell-off|selloff|reaction|response|drop|fall|decline|move|rally|jump|valuation|price|pullback)${gap(25)})(?: (?:as|is|are|to be|look|looking|too|very|still|now|quite|rather|a|an|the|one of the))* ${any(WORDS.judgment)}\\b`),
      'a cheap stock': rx('\\b(?:growth|income|value|defensive|dividend|cyclical|blue[- ]chip|meme|penny) (?:stocks?|names?|plays?)\\b|\\b(?:cheap|cheaper|cheapest|inexpensive|expensive|pricey|attractive|great|wonderful|terrific|quality|risky|safe|solid|bad|lousy|beaten-down|best|worst) (?:stocks?|shares|valuations?|multiples?|name|entry)\\b|\\b(?:a|an|one of the|the best|the worst) (?:(?:great|good|wonderful|terrible|terrific|bad|weak|strong|solid|fine|quality|risky|safe|broken|troubled|sick|excellent) )?(?:company|business|investment|bet|pick|value) (?=(?:to own|at this price|here|now)\\b)|\\b(?:a|an) (?:great|good|wonderful|terrible|terrific|bad|weak|strong|solid|fine|quality|risky|safe|broken|troubled|sick|excellent) (?:company|business|investment|bet|pick|value)\\b'),
      'it trades at a discount, or against its worth': rx(`\\b(?:trad(?:e|es|ed|ing)|valued|priced|sells?|is|are|was|were|chang(?:e|es|ing) hands) at (?:a|an|the)(?: [\\w-]+){0,3} (?:discount|premium|multiple|bargain|price)\\b|\\b(?:trad(?:e|es|ed|ing)|valued|priced|is|are|sells?) (?:(?:well|far|just|slightly|[a-z]+ly) )?(?:below|above|under|at|in line with) (?:(?:its|their|the) (?:[\\w-]+ )?(?:peers|rivals|value|worth|group|sector|average|historical|history|book)|what (?:it|they))\\b|\\btrad(?:e|es|ed|ing) (?:[a-z]+ )?(?:cheaply|richly|dearly|fairly|rich|cheap)\\b|\\b${IT_IS_ABOUT} (?:is|are|was|were|looks?|seems?)(?: [a-z]+ly| too| still| now)* (?:priced|valued)\\b(?! at \\$ ?[\\d.,]+ (?:million|billion))|\\b(?:trad(?:e|es|ed|ing)|sells?|valued|priced|goes) (?:for|at) (?:far |much |well )?(?:less|more) than\\b|\\b(?:less|more|under|below|above|beyond) (?:than )?(?:what )?(?:it|they) (?:is|are) (?:really |actually )?worth\\b|\\btimes (?:its |forward |next year's |this year's |trailing |expected )?(?:earnings|sales|profit|book|revenue)\\b|\\b${IT_IS_ABOUT} (?:carr(?:y|ies)|commands?|deserves?|earns?|holds?|has|have|offers?|fetch(?:es)?)(?: [\\w-]+){0,3} (?:premium|discount|value|valuation|bargain|multiple)\\b`),
      'good or bad for the company': rx(`\\b${any(WORDS.forIt)}(?: (?:news|signs?|things?|steps?|developments?|omens?|signals?|outcome|results?|read|look))? for (?:${IT}|the (?:bulls|bears|holders|shareholders)|shareholders|holders|investors)\\b|\\b(?:good|bad|great|terrible|welcome) news\\b`),
      'a blow or a boost to it': rx(`\\b(?:a|an|another|the)(?: [\\w-]+)? ${any(WORDS.blow)} (?:to|for|on|against) (?:${IT}|the (?:bulls|bears|holders|shareholders)|shareholders|holders|investors)\\b|\\b(?:the|this|that) (?:[\\w-]+ )?${any(WORDS.paper, 'results, ruling, recall, cut, cuts, decision, move, deal, result, update, announcement, loss, vote, closing, closure')} (?:is|are|was|were|comes? as|came as) (?:just )?(?:a|an|another|one more)(?: [\\w-]+)? ${any(WORDS.blow)}\\b|\\b(?:is|are|was|were) (?:a|an|another|one more)(?: [a-z]+)? (?:blow|setback|boost|black mark|vote of confidence|headwind|tailwind|catalyst|black eye|shot in the arm|(?<!\\bnatural )disaster(?! (?:area|zone|relief|recovery|plan|team|center)\\b)|nightmare|debacle|fiasco|mess|triumph|humiliation|embarrassment|godsend|lifeline|windfall|bonanza|game[- ]changer|disgrace|farce|sham|joke|catastrophe|blunder|coup|masterstroke|no-brainer)\\b|\\b(?:cloud|clouds|overhang|shadow|pall|weight) (?:[a-z]+ )?(?:over|on|above|hanging over|off) (?:${IT})|\\btakes? (?:a|an|the|some)(?: [\\w-]+)? (?:risk|risks|pressure|shine|weight|gloss|heat|sting) (?:off|out of)\\b|\\b(?:a|an|another|one more)(?: [\\w-]+)? (?:blow|setback|boost|plus|minus|negative|positive|knock|headwind|tailwind|catalyst|lift|drag|threat|relief|problem|black eye) (?:to|for|on) (?:(?:its|the|their|${CO}'s|the company's) )?(?:[\\w-]+ )?(?:sales|orders|profits?|margins?|earnings|growth|demand|business|revenue|results|costs|output)\\b`),
      'an overhang gone, or a new one': rx('\\b(?:remov|lift|clear|end|eas|reduc|resolv|creat|leav|add|eliminat|shed)(?:e|es|ed|s|ing)?(?: away)? (?:an?|the|this|that|its|one|another|any) (?:[\\w-]+ )?overhang\\b(?! (?:on|of|at|over|above) (?:its|the|an?) (?:[\\w-]+ )?(?:roofs?|stores?|buildings?|platforms?|doors?|windows?|porch(?:es)?))|\\b(?:tak(?:e|es|ing)|took) away (?:an?|the|this|that) (?:[\\w-]+ )?overhang\\b'),
      'what it cost the company': rx(`\\bcosts? (?:${IT}|it) (?:dearly|dear\\b|(?:its|the) (?:[\\w-]+ )?(?:edge|lead|shine|trust|grip|footing|crown|way|future|reputation|momentum|advantage|race|chance|nerve|magic|swagger|soul|credibility|goodwill|standing|independence|year|season)\\b)`),
      'too much of it, or enough': rx(`\\btoo (?:gloomy|pessimistic|optimistic|harsh|rosy|negative|positive|bearish|bullish|cheap|expensive|dear|rich|far|kind|generous)\\b|\\btoo (?:hard|tough|easy|soft|cautious|quick|slow|fast) (?:on|to|with|about)\\b|\\btoo (?:late|little|small|early|soon) to (?:matter|help|save|count|make)\\b|\\btoo little,? too late\\b|\\b(?:punished|fallen|dropped|risen|suffered|sold off|come down) enough\\b|\\b${IT_IS_ABOUT}${gap(40)}\\b(?:way )?too (?:much|fast|quickly|little|high|low)\\b|\\bhow ${any(WORDS.judgment)} (?:${IT}|it)\\b|\\b(?:more|less|further|lower|higher|harder) than (?:(?:the|this|its|that) (?:[\\w-]+ )?[\\w-]+ )?(?:justif(?:y|ies|ied)|warrant(?:s|ed)?|deserve[sd]?|merit(?:s|ed)?|(?:it|they) should(?: have)?)\\b|\\blost (?:all |some |their )?(?:faith|confidence|patience|interest) in (?:${IT}|it)\\b|\\b(?:lose|loses|losing|lost) (?:(?:all|some|their|its|any) )?(?:faith|patience|heart|hope|nerve)\\b|\\bha(?:ve|s|d) had enough\\b|\\b(?:nobody|no one|only itself|only themselves|but itself)(?: else)? to blame\\b|\\bright to (?:worry|fear|fret|panic|doubt)\\b|\\b(?:all is not well|(?:something|nothing) is (?:wrong|off|amiss|rotten|right)|good money after bad)\\b`),
      'any part of the business looks so': rx(`(?<!\\b(?:charts?|technicals|${any(WORDS.period)}) )\\b(?:looks?|looked|seems?|seemed|feels?|felt|sounds?)(?: (?:very|too|so|quite|rather|still|now|a bit|a little|even|less|more|pretty|[a-z]+ly))* (?:${listOf(WORDS.judgment).join('|')}|thin|grim|bleak|bright|dim|ugly|rosy|wobbly|uncertain)\\b(?! (?:to|of|about|on) (?!the (?:stock|shares)))`),
      'good or bad for the business': rx(`\\b${any(WORDS.forIt)}(?: (?:news|signs?|things?|steps?))? for (?:(?:its|the|their|${CO}'s) )?(?:sales|orders|profits?|margins?|earnings|growth|demand|business|revenue|results)\\b`),
      'an act of the company, judged': rx(`\\b(?:the|this|that|its|(?:${CO}|the company)'s) (?:[\\w-]+ )?(?:purchase|deal|cut|cuts|move|decision|closing|closure|sale|merger|change|strategy|choice|buyback|plan|price|timing|recall|launch|bid|offer|settlement|partnership|alliance|venture|takeover|acquisition|expansion|investment|appointment|switch|exit|retreat|shift|split|spin-?off)(?: (?:of|for|to|in|with) [^,;]{1,30}?)? (?:is|was|are|were|looks?|looked|seems?|seemed|proved|turned out)(?: to be)? ${HOW}(?:[\\w-]+ )?${any(WORDS.ofAnAct, WORDS.anActAs, WORDS.judgment)}\\b|\\b(?:the|this|that|its|(?:${CO}|the company)'s) (?:[\\w-]+ )?(?:purchase|deal|cut|cuts|move|decision|closing|closure|sale|merger|change|strategy|choice|buyback|plan|price|timing|recall|launch|bid|offer|settlement|partnership|takeover|acquisition|expansion|investment|exit|shift|split|spin-?off)(?: (?:of|for|to|in|with) [^,;]{1,30}?)? (?:(?:still|also|now|only|[a-z]+ly) )*(?:(?:deserves?|merits?|warrants?|needs?) (?:an?|another|more|some|its|the|to be|work|fixing|rethinking|saving|time|patience)\\b(?![^,;]*\\b(?:approv\\w*|clear\\w*|sign\\w*|ratif\\w*|votes?|voted|consent|permission|backing|permits?|licen[sc]es?|funding|financing|majority|quorum|review)\\b)|makes? (?:[\\w-]+ )?(?:sense|a difference)|f[ae]lls? (?:short|flat|apart)|h[eo]lds? up|stands? up|works?(?=[.,;!?]|$)|(?:is|was) working(?=[.,;!?]|$)|pan(?:s|ned)? out|(?:comes?|came) together|unravel(?:s|ed)?|crumble[sd]?|bears? fruit|goes too far|miss(?:es|ed) the (?:mark|point)|backfire[ds]?|pa(?:ys?|id) off|holds? water|stacks? up|smacks? of|reeks? of|raise[ds]? (?:[\\w-]+ )?(?:questions|eyebrows|doubts|alarms?)|sp(?:ea|o)ke?s? volumes|sen(?:ds?|t) an? (?:[\\w-]+ )?(?:message|signal)|(?:is|was) not enough)\\b|, (?:a|an|another|one more) (?:[a-z]+ly )?${any(WORDS.ofAnAct, WORDS.judgment)} (?:step|move|choice|bet|gamble|decision|change|shift|turn|retreat|exit|plan|deal|call|idea|sign|start|end|result|quarter|year|fix|response|answer|remedy)\\b|, (?:a|an|another|one more|its) (?:[\\w-]+ ){0,2}${any(WORDS.anActAs)}\\b|, (?:a|an|another|one more|one of (?:its|the)) (?:(?:very|quite|rather|pretty|really|far|much|[a-z]+ly) )?(?:better|best|worse|worst|good|great|bad|poor|terrible|awful|weak|weaker|weakest|strong|stronger|strongest|solid|fair|unfair|disappointing|impressive|promising|worrying|attractive|tempting|compelling|costly|safe|safer|risky|riskier) (?:[\\w-]+ )?(?:offers?|bids?|price|payout|sum|showings?|performances?|outcomes?|options?|alternative|opportunity|chance|purchase|merger|strategy|fit|match|position|time|moment|month|week|record|run|reason|reward|compromise|trade|investment|use|way|story|deals?|moves?|quarters?|years?|results?|decisions?)\\b|, its (?:bold|smart|wise|riski|rash)est (?:step|move|bet|deal|gamble)\\b|\\bin vain\\b|\\bto no avail\\b`),
      'its rivals beaten, as a figure of speech': rx('\\b(?:crush(?:es|ed|ing)?(?! (?:stone|rock|ice|glass|limestone|gravel)\\b)|(?:dominat|trounc|humiliat|humbl|dethron|annihilat|outmuscl|outsmart|conquer|vanquish|clobber|smother)(?:es|e|s|ed|ing)?|bur(?:y|ies|ied|ying)) (?:(?:its|the|all|every|any|other|their) )?(?:[\\w-]+ ){0,2}(?:rivals?|competitors?|competition|peers?|fields?|markets?|trade|industry|sector|category|league)\\b'),
      'in or out of favor': rx(`\\b(?:names|stocks|shares|${CO}|the (?:stock|name|group|sector))\\b${gap(25)}\\b(?:in|out of|back in|into|fell from|fallen from) favou?r\\b|\\bsmart money\\b`),
      'the market has it wrong': rx('\\b(?:has|have|had|got|gets?|getting) (?:it|this|that|them) (?:one |all )?(?:wrong|right)\\b|\\b(?:the market|investors|traders|wall street|analysts|sellers|buyers) (?:is|are|was|were|has been|have been) (?:\\w+ )?(?:wrong|right|unfair|fair|blind|asleep|too \\w+)\\b|\\b(?:a|the) (?:bargain|steal|gift|deal) (?:at (?:this|these|any|current)|here|now)\\b'),
    },
    orMeant: each(`(?<![\\w-])(?:${listOf(...WORDS.orMeant).join('|')})(?![\\w-])`),
    doubt: {
      ...Object.fromEntries(Object.entries(WORDS.everyday).map(([kind, words]) => [`a figure of speech: ${kind}`, rx(`(?<![\\w-])(?:${words.split(', ').join('|')})(?![\\w-])`)])),
      'what looks so to a judge, and what hurts': rx(`(?<!\\b(?:new|its|the|their|different|odd|strange|loud) )\\b(?:looks|looked|seems|seemed|feels|sounds|sounded)(?: (?:very|too|so|quite|rather|still|now|more|less|pretty|even|increasingly|[a-z]+ly))* (?!(?:at|for|into|to|after|over|forward|out|up|down|back|elsewhere|beyond|the|an?|like|from|on|in|that|its|it|his|her|their|and|or|but|as|by|with|around|through|abroad|overseas|online|better|set|likely|no|not|this|these|[a-z]+ly)\\b)[a-z][\\w-]*(?=[.,;!?]|$| (?:now|here|today|enough|given|after|to|for|next|beside|against|and|but)\\b)`
        + `|\\b(?:hurts|stings|smarts|backfired|backfires|pays off|paid off|misfired|falls flat|fell flat)(?=[.,;!?]|$)|\\b(?:is|was|are|were|comes as|came as) (?:no|little|a|hardly a) surprise\\b`),
      'the stock is, has or does anything now but stand where it stands': rx(`(?<!\\b(?:holders|owners|buyers|sellers|number|sale|most|half|all|some) of (?:the |its |their |this )?)\\b${THE_STOCK}(?:'s)?(?: price)?(?: (?!(?:and|or|but|that|which|who|after|as|when|while|because|said|says)\\b)[\\w'%$.-]+){0,3}? (?:(?:is|are|remains?|stays?) (?!(?:(?:now|still|also|currently|already|again|only|about|almost|nearly|slightly|sharply|[a-z]+ly) )*(?:down|up|off|lower|higher|little changed|unchanged|flat|steady|listed|traded|held|owned|halted|suspended|falling|rising|trading|sliding|climbing|dropping|gaining|losing|slipping|near|below|above|at (?:a|an|its|their|the)|in (?:the |an? )?(?:[\\w&-]+ )?(?:index|S&P|Dow|Nasdaq|Russell)|part of|worth ${MONEY}|\\$|\\d)\\b)|(?:has|have) (?!(?:(?:now|also|already|since|more than|almost|nearly|only|not|[a-z]+ly) )*(?:\\w+ed|fallen|risen|lost|slid|slipped|sunk|hit|swung|shed|been (?:halted|listed|suspended|down|up|falling|rising|flat|under|on|at|trading|(?!(?:overlooked|punished|ignored|hammered|battered|crushed|neglected|rewarded|loved|hated|unloved|mispriced|punished|abandoned)\\b)\\w+ed))\\b)|(?:looks?|seems?|appears?|feels?|sounds?|needs?|wants?|deserves?|offers?|carr(?:y|ies)|reflects?|ignores?|does|do|goes|gives?|makes?|tells?|merits?|warrants?|belongs?|keeps?|fits?|shows?|says?|suggests?|runs?|rides?|hinges?|depends?|lives?|feeds?|tracks?|reacts?)\\b|(?:falls?|rises?|drops?|climbs?|slides?|sinks?|jumps?|gains?|loses?|dips?)\\b(?! (?:\\$?\\d|about|by|more than|nearly|almost|as|after|on|to|sharply|for a|in (?:early|late|morning|afternoon|after))))`),
      'what stocks do': rx('\\bstocks (?:are|have|do|look|seem|need|like|love|hate|tend|track|follow|move|trade|rise|fall|react|run|win|lose|pay)\\b(?! (?:\\d|\\$|about \\d|to a|after))'),
      'a move of the price, judged': rx(`\\b${A_MOVE}${gap(20)}\\b(?:is|are|has|have|looks?|seems?|appears?|feels?|makes?|goes|went|was|were|gives?|offers?|reflects?|ignores?|misses|fits|remains?)\\b(?! (?:the (?:${RANK}|worst|best)|its (?:${RANK}|worst|best)|their ${RANK}|\\d|\\$|about|more than|less than|led|driven|caused|due|halted|part|not the ${RANK}))`),
      'the company is anything now but what a company plainly is': rx(`(?:(?<!\\b(?:of|at|for|from|with|to|by|about|on|in|like|than|against|near|and|or) )\\b${COMPANY}|${PRONOUN}) ${FACT_ADVERBS}(?:(?:looks?|seems?|appears?|feels?|sounds?|deserves?|merits?|warrants?|belongs?)\\b|(?:is|remains?|becomes?|has become|has been|stays?) (?!${FACT_ADVERBS}(?:(?!${any(WORDS.doing)}\\b)(?:(?:${ingOf(...WORDS.acts)}|${any(WORDS.atWork)})\\b|\\w+ing (?:(?:its|the|a|an|all|some|two|three|hundreds|thousands)\\b|\\$?\\d))|(?!finished\\b(?! (?:with|its|the)\\b)|doomed\\b)\\w+(?:ed|en)\\b|${any(WORDS.companyIs)}\\b|(?:the|a|an|one of the|one of|its|their)(?: (?!best|worst)[\\w'-]+){0,4} (?:${any(WORDS.aThing)}s?\\b)|(?:the|one of the|its|[\\w.]+'s)(?: [\\w'-]+)? ${RANK}\\b|\\$?\\d)))`),
      'what the company is at, as a figure of speech': (text) => [...text.matchAll(IS_AT_IT)].some(([, ing, object]) => {
        if (NO_REAL_ACT.test(`${ing}${object}`)) return true;
        const verb = actOfIng(ing);
        return verb !== undefined && !OWN_OUTLOOK_MOVES.test(object) && (!COMPANYS_ACT.test(`will ${verb}${object}`) || NO_REAL_ACT.test(`${verb}${object}`));
      }),
      'what only a living body does': rx(`(?:(?<!\\b(?:of|at|for|from|with|to|by|about|on|in|like|than|against|near) )\\b${COMPANY}|${PRONOUN}|\\b(?:its|the) (?:board|dealers|holders|union|rivals?|management))(?: (?:is|was|are|were|has|have|had|has been|[a-z]+ly|also|now|still|just|only))* ${bodyVerbs(WORDS.ofABody)}\\b`),
      'what it takes to live on': rx('\\b(?:(?:needs?|needed|enough|able|unable|too weak)\\b[^,;]{0,40}|fights?|fighting|struggles?|struggling|tr(?:y|ies|ying)|battles?|battling|scrambles?|scrambling) to survive\\b'),
      'what the company can bear': rx(`(?<!\\b(?:said|says) (?:that )?)(?:\\b${COMPANY}|${PRONOUN}) (?:can|could)(?:not|'t)? (?:(?:easily|well|comfortably|hardly|barely|scarcely|ill|just|now|still|also|not|no longer|only) )*(?:afford|absorb|weather|withstand|shrug|stomach|live with|cope|breathe|stand|bear|survive|take (?:the|a|an|this|that|another|any) (?:[\\w-]+ )?(?:hit|blow|loss|pain|punch))\\b|\\bg[eo]ts? off (?:lightly|easy|easily|cheaply|cheap|scot-free)\\b|\\bdodge[ds]? a bullet\\b|\\bescape[ds]? (?:lightly|unscathed)\\b`),
      'how well it is run': rx(`\\b(?:${COMPANY}|${PRONOUN}|its [\\w-]+) (?:is|was|are|were|has been|have been|looks?|looked|seems?|seemed|remains?)(?: [a-z]+ly| still| also| now)* (?:badly|poorly|well|terribly|brilliantly|superbly|smartly|wisely|sloppily|carelessly|recklessly|expertly|ably|nicely|perfectly|ideally|ill|better|best|worse)[ -](?:run|managed|prepared|led|positioned|placed|equipped|funded|financed|capitali[sz]ed|organi[sz]ed|built|designed|timed|handled|advised|suited|armed|stocked|protected|insulated|set up)\\b`),
      'how the company does, in a judge\'s words': rx(`\\b(?:${COMPANY}|${PRONOUN})(?: [a-z]+ly| also| still| now| has| have| had| just)* ${any(WORDS.shines)}\\b(?! (?:was|were|is|are|has|have|had|will|would|can|could|may|might|that|which|recalled|sold|made)\\b)`),
      'what was done, as a figure of speech': rx(`\\b(?:land|bag|hook|snag|catch|net|reel in)(?:s|ed|ged|ted)? (?:an?|its|the|another|one)(?: [\\w-]+)? (?:whale|giant|big (?:fish|one|name)|fish|elephant|trophy|prize|plum|jackpot|windfall|coup)\\b|\\b(?:caught|reeled in) (?:an?|its|the|another) (?:whale|big (?:fish|one)|prize)\\b|\\b(?:sweet|sweetheart|raw|rotten|lousy|juicy|killer|dream|plum|bum|shrewd|savvy|smart|bad|good|great|terrible|awful) (?:deal|bargain|bet|terms)\\b(?! of\\b)|\\b(?:cook|fudg|massag|fiddl|juic)(?:s|e|es|ed|ing) (?:up )?(?:its|the|their) (?:books|numbers|figures|accounts|results|sales|profits?|earnings)\\b|\\b(?:asleep|napping|sleeping|snoozing|dozing) (?:at|on) the (?:wheel|switch|job)\\b|\\bsleepwalk\\w*|\\bcaught (?:napping|flat-footed|(?:it |the company |${CO} )?off guard|(?:it |the company |${CO} )?(?:napping|flat-footed))\\b|\\b(?:dump|ditch|abandon|desert|betray|forsak|shaft|stiff|fleec|goug|short-?chang|bull(?:y|i)|strong-?arm|squeez|bleed|milk)(?:e|es|s|ed|ing)? (?:(?:its|the|their|more|most|all|some|many|small|rural|loyal|older|poor|local|long-?time|own) )*(?:retirees|workers|employees|staff|customers|patients|towns?|communit(?:y|ies)|cities|farmers|suppliers|partners|holders|shareholders|investors|drivers|riders|passengers|tenants|veterans|students|consumers|shoppers|owners|users|residents|families|neighborhoods|dealers|builders)\\b|(?:\\b${COMPANY}|${PRONOUN}) (?:has been|have been|was|were|is|are|got|gets)(?: [a-z]+ly| now| also)* (?:kneecapped|hamstrung|hobbled|crippled|gutted|blindsided|sandbagged|steamrolled|hammered|battered|mauled|clobbered|pummeled|thrashed|walloped|decimated|eviscerated|skewered|roasted|whipsawed|humbled|humiliated|outgunned|outfoxed|outmaneuvered|outplayed|outclassed|outmatched|spooked|rattled|stung|bruised|bloodied|rocked|ambushed|boxed in|hemmed in|strangled|starved|choked|shackled|handcuffed|jilted|spurned|snubbed|wrong-footed|left (?:behind|reeling|out in the cold|holding the bag|for dead|hanging|high and dry))\\b|\\b(?:kneecap|hamstring|hamstrung|hobbl|crippl|blindsid|sandbag|steamroll|strangl|shackl|handcuff|outfox|outgun|outmaneuver|outplay|outclass)(?:s|e|es|ed|ped|ged|led|ing|ping|ging)? (?:${COMPANY}|it)\\b(?!')`),
      'the company has what no plain fact is': rx(`(?:(?<!\\b(?:of|at|for|from|with|to|by|about|on|in|like|than|against|near|and|or) )\\b${COMPANY}|${PRONOUN}) ${FACT_ADVERBS}(?:has|have) ${FACT_ADVERBS}(?:(?:little|much|plenty|a lot|room|legs|momentum|upside|downside|value|potential|work to|trouble|problems?|reason|every|nowhere|what it|further|more to|everything|nothing) ?\\b|(?:[\\w-]+ )?(?:pricing|staying|earning|bargaining|buying) power\\b|deep pockets\\b|clout\\b|the (?:edge|upper hand|wind|look|makings)\\b|lost (?:its|the) (?:way|edge|shine|touch|grip|luster|lustre|footing|mojo|magic|spark|nerve|plot|swagger)\\b|no (?:room|chance|hope|reason|way|upside|momentum|answer|excuse|edge|choice|friends|catalyst)\\b|(?:(?:a|an|its|the) )?(?:[a-z]+ly )?(?:hard|tough|strong|stronger|weak|weaker|good|bad|rough|robust|healthy|excellent|impressive|poor|shaky|attractive|compelling|difficult|clear|real|better|worse|solid|great|bright|dim|bleak|steep)\\b|(?:a|an|its) (?:[a-z]+ly )?(?:long(?!-)|big (?:[\\w-]+ )?(?:way|year|quarter|problem|lead|edge|hole|gap|job|task|fight|chance|challenge|advantage|moat|hill|test|opportunity|future|week|day|night|risk|bet)|problem|edge|chance|way to go|lot|history of|habit|hill|mountain|shot)\\b|time on|(?:a|an) [^,;]{1,40} on its hands\\b|(?:put|left) [^,;]{1,40} behind it\\b(?! by)|arrived(?=[.!;,]|$)|seen (?:better|(?:its|the) (?:best|worst|last|end|back|peak|bottom|light|better))|come too|been (?:overlooked|punished|ignored|misunderstood|unloved|left for dead|a (?:good|bad|great|poor|strong|weak))|never been|(?:a|an) (?:[\\w-]+ ){1,3}(?:problems?|crisis|mess|headache|weakness|disadvantage)\\b|(?:the|a|an|its|all|most|\\d[\\d.,]*%) [^,;]{1,40} (?:locked up|sewn up|wrapped up|cornered|on the ropes|on the run|over a barrel|in its (?:pocket|grip|sights)|at its mercy|under its thumb)\\b)`),
      'the company\'s troubles, or its luck, as things that grow or go': rx(`\\b(?:${CO}'s|the company's|its) (?:[\\w-]+ )?(?:problems?|troubles?|woes|pain|struggles?|misery|fortunes|luck|downfall|comeback|turnaround|momentum|headaches?|decline) (?:are|is|has|have|deepens?|mounts?|grows?|worsens?|persists?|continues?|runs?|remains?|eases?|fades?|looks?|seems?)\\b|\\b(?:problems?|troubles?|woes|pain|struggles?|misery|fortunes|downfall|comeback|turnaround|momentum|headaches?|decline) (?:at|for|of) (?:${CO}|the company) (?:are|is|has|have|deepens?|mounts?|grows?|worsens?|persists?|continues?|runs?|remains?|eases?|fades?|looks?|seems?)\\b`),
      '"this is", with anything but a count or a rank behind it': rx(`^(?:this|that)(?: [a-z]+ly| also| now)? (?:is|was|looks|seems|remains|feels|gives|leaves|puts|takes|tells|says|shows|sounds|changes)\\b(?! (?:not )?(?:the ${RANK}|its ${RANK}|their ${RANK}|one of|a record|\\d|about \\d|more than \\d))`),
      'a sentence with no verb, or a question, reports nothing': rx(`^(?!.*\\b(?:\\w+(?:ed|s)|(?:over|under|out|re|un|mis|fore)?${any(WORDS.past, WORDS.either)})\\b)|\\?["')]*$`),
      'what the item itself thinks, or its author': rx(`\\b(?:the|this|that|its|an?|one) (?:[\\w'-]+ ){0,2}(?:${any(WORDS.author)}\\b|${any(WORDS.paper, 'note, preview, analyst, strategist, broker, brokerage')}(?: [a-z]+ly| also)* ${any(WORDS.opines)}\\b)`),
      'what those who trade it feel': rx(`\\b(?:sellers|buyers|holders|owners|fans|followers) of (?:${IT_ITSELF}|the company\\b(?!'s)) (?:[a-z]+ly )?(?:are (?!(?:also |now |still )*(?:owed|paid|paying|to|entitled|suing|asked|asking|voting|due|meeting|getting|among)\\b)|have (?!(?:until|till|the right|a (?:vote|say|claim)|\\w+ed|sued|filed|sold|bought)\\b)|(?:deserve|need|want|know|must|look|seem|feel)\\b)|\\b${any(WORDS.street)} (?:has|have) (?:soured|warmed|cooled|turned|grown|become|lost|given|piled|backed|embraced|abandoned|gone|fallen)\\b|\\b${any(WORDS.street)}(?: [a-z]+ly| still| now| also)* (?:(?:is|are) (?!(?:[a-z]+ly |now |also )*(?:suing|asking|voting|owed|due|entitled|worth|the ${RANK}|one of|\\d))|have (?!(?:until|sued|asked|voted|filed|sold|bought|\\w+ed))|(?:likes?|loves?|hates?|fears?|wants?|needs?|trusts?|remains?|stays?|looks?|seems?|appears?|agrees?|disagrees?|prefers?|favou?rs?|awaits?|welcomes?|worr(?:y|ies)|deserves?|believes?|thinks?|feels?|gives?|treats?|prices?|punish(?:es)?|rewards?|ignores?|misses|overlooks?|knows?|forgets?|refuses?|gets?|misreads?|underestimates?|overestimates?|shrugs?|cheers?)\\b)`),
    },
  },
  {
    reason: 'stock_forecast',
    what: 'The stock\'s move: where the stock, the shares, the price or the company as a stock goes next, whoever is said to say so. Nothing excuses it',
    facts: { ...NO_FUTURE, ...NOT_THE_PRICE },
    forms: {
      // never "sales at X will fall": that is told of the sales
      'the company as a stock that moves': rx(`(?<!\\b${any(WORDS.figure)}(?: [\\w'%-]+){0,4}? (?:at|of|for|in|from) )\\b(?:${IT_IS_ABOUT}|it|they)(?: (?:is|are|was|were|looks?|seems?|appears?|remains?|stays?|has|now|still|also|soon|only|even|just|again|${listOf(WORDS.leaning, WORDS.guess).join('|')}|[a-z]+ly))* (?:${any(WORDS.modal)}|can|cannot|can't|to)(?: (?:not|now|soon|also|only|well|yet|probably|likely|even|just|again|keep|still|continue to|start to|[a-z]+ly))* ${any(WORDS.move)}(?=[.,;!?]|$| (?:after|before|on|in|by|further|again|back|from|hard|sharply|soon|more|next|this|when|if|as|over|to|and|or|below|above|near|through|past|another|until|for|towards?|its rivals|its peers|the market|\\d)\\b)`),
      'the company as a stock, by the words of the market': rx(`(?<!\\b${any(WORDS.figure)}(?: [\\w'%-]+){0,4}? (?:at|of|for|in|from) )\\b${IT_IS_ABOUT}(?: (?:is|are|was|were|looks?|seems?|appears?|remains?|stays?|has|now|still|also|soon|only|even|just|again|${listOf(WORDS.leaning, WORDS.guess).join('|')}|[a-z]+ly))* (?:${any(WORDS.modal)}|can|cannot|can't|to)(?: (?:not|now|soon|also|only|well|yet|just|again|still|[a-z]+ly))* ${AS_A_STOCK}`),
      'another company as a stock that moves': cased(`\\b(?!(?:${any(WORDS.crowd, 'demand, sales, orders, profit, profits, revenue, margins, costs, prices, output, growth, earnings, results, imports, exports, volumes, rates, inflation, the, a, an, it, its').replace(/(?<![a-z])[a-z]/g, (c) => c.toUpperCase())}) )\\p{Lu}[\\p{L}\\p{N}&'-]+[._]?(?: (?:shares|stock))? (?:(?:is|are|looks|seems) [\\w ]{1,20} to|will|should|could|may|might|would) (?:\\w+ly |soon |not |also |keep )?${any(WORDS.move)}(?=[.,;!?]|$| (?:after|before|on|further|again|back|hard|soon|more|next|when|if|below|above|until)\\b)`),
      'where it is headed': rx(`\\bthe only way (?:is|was|left is) (?:up|down)\\b|\\b${THE_STOCK}(?: [a-z]+ly| now| still| also)* (?:march(?:es)? on|(?:edges?|inch(?:es)?|creeps?|moves?|draws?|gets?) (?:ever |even )?closer|grinds? on|rolls? on)\\b|\\b${IT_IS_ABOUT}${gap(25)}\\bcloser to (?:a |an |its |the )?(?:[\\w-]+ )?${any(WORDS.moveNoun, 'breakdown, bottom, top, floor, peak, bankruptcy')}\\b|\\b${IT_IS_ABOUT}(?: [a-z]+ly| now| still| also)* (?:heads?|drifts?|march(?:es)?|spirals?|trends?|slouch(?:es)?|lurch(?:es)?) (?:(?:up|down)\\b(?! (?:a|an|the|its)\\b)|(?:higher|lower|south|north|nowhere)\\b|(?:for|towards?|to|into) (?:(?:a|an|its|the|more|new|fresh|further|another) )*(?:[\\w-]+ )?${any(WORDS.moveNoun, 'trouble, bottom, floor, peak, territory')}\\b)|\\b${IT_IS_ABOUT} (?:slides?|sinks?|falls?|climbs?|moves?|creeps?|inches|pushes|races|tumbles?|rolls?|charges?) (?:[a-z]+ly )?towards? (?:(?:a|an|its|the|new|fresh|more|further|another) )*(?:[\\w-]+ )?(?:${any(WORDS.moveNoun, 'bottom, floor, peak, record, zero, bankruptcy, trouble')}\\b|\\$ ?\\d)|\\b${IT_IS_ABOUT}${gap(25)}\\b(?:headed|heading|going|on (?:its|their|the) way|drifting|turning) (?:up|down|higher|lower|south|north|nowhere|for|towards?|to)\\b`),
      'due for a move, room for one': rx(`\\b${IT_IS_ABOUT}${gap(30)}\\b(?:(?:set|due|poised|ripe|primed|ready|headed|in|overdue|braced|vulnerable|exposed) (?:up )?(?:for|to) (?:a |an |another |more |further |new |some )?(?:[\\w-]+ )?${any(WORDS.moveNoun)}(?! (?:(?:the|its|their) (?!(?:most|least|same|worst|best)\\b)\\w|work\\b|production\\b|jobs\\b|staff\\b|\\d[\\d,]* (?!(?:percent|points?|cents?|basis|and|or|by|in|on)\\b)\\w))|(?<!\\b(?:mak(?:e|es|ing)|made|clear(?:s|ed|ing)?|frees? up) )room (?:to|for)|further to|more to (?:fall|go|give|run)|(?:more |further |much |little |limited )?(?:upside|downside)|not done|done (?:falling|rising|sliding|climbing))\\b`),
      'a bottom or a top': rx(`\\b${IT_IS_ABOUT} (?:has |have |is |are |may have |may be )?(?:now |finally |already |probably |likely )?(?:bottomed|bottoming|topped out|topping out|peaked|peaking|found (?:a|its|their) (?:floor|bottom|footing)|hit (?:a |its |rock )?bottom|turned (?:the|a) corner|near (?:a|its|their) (?:bottom|top|floor|peak))\\b`),
      'what a stock can or tends to do': rx(`\\b(?:the |its |${CO}(?:'s)? )?(?:stock|shares|price)${gap(20)}\\b(?:can|cannot|can't|tends? to|always|never|usually|typically|often)\\b|\\b${COMPANY} (?:has |have )?(?:historically|usually|typically|often|always|rarely|never|tends? to|generally) ${any(WORDS.move, 'risen, fallen, climbed, dropped, rallied, gained, lost, rebounded, recovered, jumped, slid, sunk, beaten the market, rises, falls, climbs, drops, rallies, rebounds')}\\b|\\b(?:rebounds?|rally|rallies|sell-offs?|selloffs?|drops?|slides?|bounces?|recovery|recoveries|pullbacks?|corrections?) (?:usually|typically|often|always|rarely|never|tends?|seldom)\\b`),
      'the stock on a chart': rx(`\\b(?:uptrend|downtrend|trend ?lines?|moving averages?|(?:key|support|resistance|technical) levels?|technicals|chartists?|technical (?:analysts?|analysis|picture|signal\\w*)|death cross|golden cross|(?:held|broke|tested|found|lost|hit|near|at) (?:support|resistance))\\b|\\b(?:the|its|this) charts? (?:is|are|looks?|shows?|says?|turned|points?|broke|suggests?)\\b`),
      'a floor under it, a lid on it': rx(`\\b(?:puts?|sets?|provides?|offers?|gives?|places?|keeps?|leaves?) (?:a|the|some|more)(?: [\\w-]+)? (?:floor|ceiling|lid|cap|support|bid|pressure|cloud) (?:under|on|over|beneath|below|to|in|for) (?:${IT_ITSELF})\\b|\\bholds? the keys? to (?:${IT_ITSELF})\\b`),
      'who has the upper hand': rx('\\b(?:sellers|buyers) (?:are|remain|have|stay)(?: (?:still|now|back|firmly|not))* (?:in control|in charge|done|on top|back|winning|exhausted|waiting|stepping|the upper hand|taken over|lost)\\b|\\bnowhere to go\\b'),
      'an order to expect a move': rx(`^(?:expect|watch|look for|brace for|count on|imagine|see) ${IT_IS_ABOUT} (?:to )?${any(WORDS.move)}\\b`),
      'a move on a condition': rx(`\\b(?:the |its |${CO}(?:'s)? )?(?:stock|shares) ${any(WORDS.move)}s?\\b${gap(20)}\\b(?:if|unless|when|whenever|once|as long as)\\b`),
      'more of it': rx(`\\b(?:more|further|another|deeper|fresh|new) (?:[\\w-]+ )?${any(WORDS.moveNoun, 'pain, trouble, weakness, upside, downside')}${gap(30)}\\b(?:in|for|of|on) (?:${CO}|the (?:stock|shares|name))\\b`),
      'what the stock faces': rx(`\\b${THE_STOCK}${gap(20)}\\b(?:faces?|facing|risks?|risking|awaits?|remains? under pressure|(?:is|are) under pressure)\\b`),
      'the move of the stock goes on, or stops': rx(`\\b(?:stops?|halts?|ends?|slows?|extends?|deepens?|fuels?|feeds?|caps?|limits?|breaks?|reverses?|adds? to|explains?|justif(?:y|ies)|changes?) (?:the|this|that|its|any|a) (?:[\\w-]+ )?${any(WORDS.moveNoun, 'pain, weakness, momentum')} (?:in|of|for|at) (?:${CO}|the (?:stock|shares|name))\\b`),
      'what stops it from moving, or keeps it moving': rx(`\\b(?:stops?|keeps?|prevents?|holds?|bars?|blocks?|saves?|leaves?|halts?) (?:${IT_IS_ABOUT}|it)(?: back)?(?: from)? ${ingOf(WORDS.move)}\\b`),
      'this moves the stock': rx(`\\b(?:this|that|which|it|these|the (?:news|report|item|drop|cut|cuts|loss|move|result))(?: \\w+ly| also| only)* (?:weighs? on|hurts?|helps?|hits?|lifts?|boosts?|sinks?|pressures?|drags?|pushes|sends?|moves?|supports?|drives?|leaves?|puts?)${gap(20)}\\b${THE_STOCK}\\b`),
    },
    // and any form of the future in the same part of the sentence as the stock, its holders or a move in it
    of: rx(`\\b${THE_STOCK}\\b|\\b(?:shareholders?|stockholders?|holders|bulls|bears)\\b|\\b${any(WORDS.moveNoun, 'upside, downside')} (?:in|of|for) (?:${CO}|the (?:stock|shares|name))\\b|\\b${CO}'s (?:[\\w-]+ )?(?:rally|slide|rebound|run|climb|fall|sell-off|selloff|comeback|recovery|bounce|slump|decline|drop)\\b(?! in (?:sales|orders|profits?|revenue|demand|output))|\\bthe (?:stock |financial )?market(?:s)? (?:will|won't|would|should|could|may|might|to) (?:also |soon |finally |eventually |be |not )*(?:reward|punish|notice|recogni[sz]e|value|price|see|like|love|agree|come|catch|rally|fall|rise|drop|climb|recover|rebound|forgive|forget|react|respond|turn|warm|cheer|shrug|treat|give|look|move|test|decide|wait|judge)\\w*\\b|\\b(?:market (?:value|worth|cap(?:itali[sz]ation)?)|valuation|shareholder (?:value|returns?))\\b|\\binvestors? (?:will|won't|would|should|could|may|might|to|can) (?:also |soon |finally |eventually |be |not )*(?:reward\\w*|repaid|win|gain|profit|benefit|lose|suffer|regret|return|come|love|like|punish|buy|sell|get|see|notice)\\b|\\bworth (?:(?:far|much|a lot|a good deal|twice|[a-z]+ly) )*(?:more|less|as much|double)\\b(?! than (?:\\$ ?)?\\d)|\\b(?:out|under)perform\\b|\\bbeat the market\\b|\\b(?:get|gets|getting|grow|become|make|makes|making|be|strike it) (?:very |even |much )?(?:rich|richer|wealthy|wealthier|millionaires|a (?:fortune|killing|mint|bundle))\\b|\\b(?:a|the|another|this) (?:rally|sell-off|selloff|pullback|correction|breakout|short squeeze)\\b`),
    future: { ...FUTURE, ...BESIDE },
    doubt: {
      'where a trend, a path or momentum points': rx(`\\b(?:path|trend|trends|direction|road (?:ahead|back|to (?:recovery|profit\\w*|growth|normal|health|a (?:recovery|rebound)))|momentum|sentiment|tide|balance of (?:risks?|power|probabilit\\w+)|charts?|technicals|(?:selling|buying|downward|upward|downside|upside|price) pressure|pressure on (?:the (?:stock|shares|price|company|name)|${CO}|it)|pressure(?= (?:is|are) (?:now |still )?(?:building|mounting|easing|growing|rising|on|off)\\b| (?:builds?|mounts?|eases?)\\b)|(?:next|first|last) (?:leg|move|stop))\\b${gap(45)}\\b(?:is|are|looks?|points?|remains?|seems?|favou?rs?|has|have|lies|builds?|building|rests?|shows?|says?|turns?|turned|shifted|swung)\\b`),
    },
  },
  {
    reason: 'business_forecast',
    what: 'The business\'s future: a forecast of orders, sales, profit and the like, and every other form of the future, unless an excuse covers it',
    facts: NO_FUTURE,
    forms: {},
    future: FUTURE,
    beside: BESIDE,
    excused: true,
  },
]);

// ------------------------------------------------------------------------------------------------------- how it is read

const escaped = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const LEGAL_WORD = '(?:Incorporated|Inc|Corporation|Corp|Company|Companies|Co|Limited|Ltd|plc|PLC|N\\.?V|S\\.?A|AG|SE|LP|LLC)';
/** The month, so that "may" is left the verb: after a word of time, whatever starts the sentence ("In May,"). A capital in a headline ("Dealers May Cut Orders") is the verb too. */
const BEFORE_A_MONTH = listOf('in, by, since, of, late, early, mid, this, next, last, until, till, from, for, through, during, before, after, on, and, to, between, or, a, the, each, every').map((w) => `[${w[0].toUpperCase()}${w[0]}]${w.slice(1)}`).join('|');
/**
 * "DUE TO" BEFORE A VERB TELLS WHAT WILL COME, and before a noun a cause: "sales are due to grow", "sales fell due to weak demand".
 * Behind an "is", "are" or "looks" whatever is not clearly a noun is taken for a verb. A few words are both, and what stands behind
 * them decides: "order delays", "pressure on prices", "lower costs".
 */
const DUE_TO = cased("((?<![\\p{L}\\p{N}])(?:is|are|be|looks?|seems?|appears?|remains?)(?: (?:now|also|still|only|not|again|then|already|[a-z]+ly))? )?\\b[Dd]ue to (?=([^.,;:!?]*))", 'g');
const LEADS_TO_IT = /^(?:(?:now|also|soon|again|only|almost|nearly|roughly|about|even|further|just|still|then|later|either|both|more than|all but|at least|in part|(?!(?:supp|fami|assemb|ral|f|app|rep|multip|comp|re|al)ly\b)[a-z]+ly) )+/i;
const AS_A_NOUN = '(?! (?:its|the|their|an?|in|on|at|by|for|from|to|over|after|before|during|this|next|last|later|soon|again|further|and|or|as|when|if|with|through|until|till|even|more|up|down|off|out|back|(?!(?:supp|fami|assemb)ly\\b)[a-z]+ly|\\$?\\d\\S*)\\b)(?= )';
const HARM = '(?:problems?|issues?|shortages?|flaws?|defects?|failures?|delays?|damage|errors?|constraints?|disruptions?|costs?|snags?|chains?|concerns?|restrictions?|curbs?|controls?|bans?|limits?|tax(?:es)?|raises|rises|increases|hikes|cuts|duties|closures?|closings|cancellations|stoppages|outages|overruns|breakdowns?|leaks|bottlenecks?|backlogs?|pressures?|inflation|disputes?|tensions?|tariffs|swings|timing|work|trouble|troubles|unrest)';
const STARTS_A_CAUSE = cased(`^(?:["'(]?\\p{Lu}|["'(]?\\$?\\d|(?:an?|the|its|their|his|her|our|this|that|these|those|such|some|any|no|many|more|less|fewer|several|all|most|much|another|other|one|two|three|four|five|six|seven|eight|nine|ten|what|how|it|them|who|which)\\b(?!-)`
  + '|(?!(?:shed|wed|embed|bring|spring|swing|cling|sing|ring|spread)\\b)[a-z-]+(?:ing|(?<!e)ed|(?<![sui])s)\\b|(?!(?:re|co|de|un|out|over|under)-)[a-z]+-[a-z-]+'
  + `|(?:lower|slow|cool|warm|short|free|dry|thin|lean|clean|narrow|soft|steady|open(?= questions?\\b))\\b${AS_A_NOUN}`
  + `|(?:order|price|pay|permit|rent|lease|ship|launch|recall|review|exchange|staff|work|labor|trade|market|strike|power|water|fuel|loan|debt|wage|rate|job|store|plant|flight|crew|port|road|engine|design|supply|repair|test|fire|export|import|audit|report|release|contract|delivery|freight|load|park|press|print|project|service|shift|signal|site|stock|switch|track|train|transport|vote|yield|mine|mill|drill|pump|film|book|claim|cash|seat|feed|farm|haul|charge|fund|swap|sale)s? (?:\\w+ )?${HARM}\\b`
  + '|(?:exchange|interest) rates?\\b|(?:trade|export|import|test|report) rules\\b|(?:import|price) competition\\b|strike action\\b|market conditions\\b|(?:design|price|staff|contract|market|plan) changes\\b|(?:loan|market|trade|credit|contract|customer) losses\\b|(?:fuel|gas|oil|steel|metal|food|energy|power|market) prices\\b|(?:ad|marketing) spending\\b|product mix\\b|wind(?! (?:down|up|back)\\b)|(?:debt|loan|rent|lease|contract) payments\\b|(?:price|market) (?:gains|weakness|strength|moves)\\b|use of\\b|(?:pressure|damage|work|trade|support|strain) (?:on|from|of|at|by|between|and)\\b)');
const VERBS_THERE = new Set([...wordsIn(WORDS.move, WORDS.result, WORDS.goesOn, WORDS.comesOfIt, WORDS.trade, WORDS.opener, WORDS.bodyAct, WORDS.jobChange, ...WORDS.acts, 'be, expire, commence, finance, enhance, influence, implement, supplement, commission, auction, petition, position, question, mention, transition, mature, lapse, overcome, encounter, incur, sustain, resolve, solve, address, tackle, cause')]);
const A_NOUN_THERE = /^(?:[a-z]+(?:tion|sion|ment|ness|ity|ance|ence|ship|wth|gth|ism|cy|gy|ury|ery|ory|fare|ous|ful|ical|onal|ural|ional)|weather|rain|snow|heat|ice|wind|drought|fog|smoke|dust|noise|rust|wear|age|theft|fraud|war|crime|debt|interest|demand|supply|work|labor|staff|crew|fuel|steel|power|water|gas|oil|energy|tax|price|cost|mix|market|customer|consumer|government|software|hardware|computer|equipment|overtime|turnover|traffic|output|human|legal|global|local|foreign|federal|general|normal|mechanical|digital|medical|recent|severe|extreme|low|high|weak|strong|bad|poor|heavy|cold|hot|new|old|big|large|small|long|tight|steep|tough|cheap|costly|faulty|early|late|missing|(?:weak|strong|high|heavi|cold|warm|hott|tight|soft|tough|cheap|small|larg|bigg|long|short|slow|fast|costli|old|new|poor|steep|thinn|wid|deep|great)er|worse|better|lost|lack|part|holiday|winter|summer|spring|storm|flood|fire|port|road|plant|store|job|wage|labour|chip|steel|food|energy)$/;
/** "Bolt failures", "truck shortages": a word that is no verb of the lists, and what went wrong with it. */
const THEN_HARM = rx(`^[\\w'-]+ ${HARM}\\b`);
/** Is it a cause that stands behind "due to"? `isNow`: an "is", "are" or "looks" stands before it. */
function tellsACause(what, isNow) {
  const told = what.replace(LEADS_TO_IT, '');
  if (STARTS_A_CAUSE.test(told)) return true;
  const word = told.match(/^[\p{L}'-]+/u)?.[0].toLowerCase() ?? '';
  return !VERBS_THERE.has(word) && (!isNow || A_NOUN_THERE.test(word) || THEN_HARM.test(told));
}
const THE_MONTH = cased(`(?<=\\b(?:${BEFORE_A_MONTH}) |(?<!\\p{L})\\p{Ll}+ |\\b[Mm]id-)May\\b|\\bMay(?= \\d|'s\\b)|^May(?! (?:be|not|have)\\b)`, 'g');
/** Names that are also plain words before "price" or a time. */
const ALSO_A_WORD = /^(?:the )?(?:target|next|first|last|list|fair|gap|strike|coming|full|every|each|one|past)$/i;
const wordsOf = (...lists) => new Set(listOf(...lists).map((w) => w.toLowerCase()));
/** The small words of a sentence, and what stands right behind a name: with a capital in front they are still no name. */
const SMALL_WORDS = wordsOf('a, an, the, and, but, or, so, if, as, at, by, for, from, in, into, off, on, onto, over, to, under, up, down, with, without, when, while, where, why, how, what, who, which, that, this, these, those, it, its, like, than, then, though, although, because, since, until, after, before, about, against, between, during, through, is, are, was, were, has, had, have, does, did, not, no, now, shares, stock, looks, look, seems, appears, feels, remains, both, only, also, yet, once, even, still, meanwhile, instead, said, says, cut, cuts, may, will, would, could, should, might');
/** Never a company's short name: a small word, a number, a word for a crowd ("Builders"). */
const NEVER_A_NAME = new Set([...SMALL_WORDS, ...wordsOf(WORDS.crowd, 'one, two, three, four, five, six, seven, eight, nine, ten')]);
/** The words of trading that may stand before a name in an order ("Avoid Costco"). */
const ORDER_WORDS = wordsOf(WORDS.trade, WORDS.trading, WORDS.opener);
/** The other words of the lists above: a company may be called by one ("Carrier", "Post"), so where it stands decides. */
const LIST_WORDS = wordsOf(...Object.values(WORDS).flat());
/**
 * What the plan's company is called for short: the first or the last words of its name ("Costco", "Disney"), and its
 * initials ("TSMC"). Never a small word ("Under"), a word for a crowd ("Builders") or one the item also writes in small letters.
 */
function shortNamesOf(names, itemText) {
  const words = (names.at(-1) ?? '').split(' ').filter(Boolean);
  const starts = (w) => /^\p{Ll}?[\p{Lu}\p{N}]/u.test(w);
  const runs = words.flatMap((_, i) => [words.slice(0, i), words.slice(i)]).filter((run) => run.length > 0 && run.length < words.length && starts(run[0]) && starts(run.at(-1)));
  const first = (names[0] ?? '').split(' ').filter((w) => /^[\p{Lu}&]/u.test(w)).map((w) => w[0]);
  const initials = first.map((_, i) => first.slice(0, i + 1).join('')).filter((s) => [...s].length >= 3);
  return [...runs.map((run) => run.join(' ').replace(/[,.]+$/, '')), ...initials]
    .filter((s) => [...s].length > 1 && !NEVER_A_NAME.has(s.toLowerCase()) && !cased(`(?<![\\p{L}\\p{N}])${escaped(s.toLowerCase())}(?![\\p{L}\\p{N}])`).test(itemText))
    .sort((a, b) => b.length - a.length);
}
/** What stands right behind a company that is or does something. */
const IT_DOES = /^(?:'s\b| (?:is|are|was|were|has|had|have|looks?|seems?|appears?|feels?|remains?|said|says|expects?|plans?|will|would|could|may|might|should|shares|stock|cut|agreed|trades?|deserves?|belongs?)\b)/i;
/**
 * Is this short name another company's here, or a plain word? A capital word right beside it makes it another's ("American
 * Express", "Dollar General", "Core & Main"). A word of the lists above is the company's inside a sentence ("the case for
 * Carrier"), and at a sentence's start only when it is or does something ("Carrier looks").
 */
function isAnothers(s, before, after) {
  const left = before.match(/(?:^|[\s"'(])(\p{Lu}[\p{L}\p{N}&'._-]*) $/u)?.[1]?.toLowerCase();
  const right = after.match(/^ (?:(?:&|of|de|del|do|da|di) )?(\p{Lu}[\p{L}\p{N}&'._-]*)/u)?.[1]?.toLowerCase();
  if (left !== undefined && !SMALL_WORDS.has(left) && !ORDER_WORDS.has(left)) return true;
  if (right !== undefined && !SMALL_WORDS.has(right)) return true;
  return LIST_WORDS.has(s.toLowerCase()) && /(?:^|[:;"'(] ?)$/.test(before) && !IT_DOES.test(after);
}

/** The small word of a verb, set behind what the act is done to: "lay 200 workers off", "lease them back". It is read beside its verb. */
const SET_APART = Object.freeze({
  off: '(?:hiv(?:e|es|ed|ing)|auction(?:s|ed|ing)?|lay|lays|laid|laying|spin|spins|spun|spinning|sell|sells|sold|selling|split|splits|splitting|write|writes|wrote|written|writing|pay|pays|paid|paying|call|calls|called|calling|put|puts|putting)',
  out: '(?:phas(?:e|es|ed|ing)|roll(?:s|ed|ing)?|carv(?:e|es|ed|ing))',
  down: '(?:shut|shuts|shutting|clos(?:e|es|ed|ing)|wind|winds|wound|winding|pay|pays|paid|paying|write|writes|wrote|written|writing|scal(?:e|es|ed|ing))',
  back: '(?:roll(?:s|ed|ing)?|pay|pays|paid|paying|buy|buys|bought|buying|leas(?:e|es|ed|ing)|bring|brings|brought|bringing|scal(?:e|es|ed|ing)|cut|cuts|cutting|push|pushes|pushed|pushing)',
  up: '(?:ramp(?:s|ed|ing)?|scal(?:e|es|ed|ing)|step(?:s|ped|ping)?|set|sets|setting|break|breaks|broke|broken|breaking|split|splits|splitting|clean(?:s|ed|ing)?)',
  over: '(?:take|takes|took|taken|taking|hand|hands|handed|handing|turn|turns|turned|turning)',
});
const APART = Object.entries(SET_APART).map(([word, verbs]) => [cased(`\\b(${verbs}) ((?!${word}\\b)(?:(?!(?:${word}|to|that|which|who|when|if|because|will|would|said|by|is|are|was|were|has|have|had|go|goes|went|come|comes|came|rose|fell|grew)\\b)[^\\s.,;:!?]+ ){1,6})${word}(?=[.,;:!?)]|$| (?:in|into|onto|to|on|by|for|from|after|before|next|this|last|at|and|but|or|as|when|while|if|unless|with|without|under|over|across|around|near|outside|inside|against|among|between|beyond|behind|along|alongside|through|throughout|during|within|until|till|since|because|once|so|amid|despite|per|via|starting|beginning|early|late|later|today|tomorrow|soon|again|instead|too|first|there|here|rather|worldwide|nationwide|abroad|altogether|\\w+ly|\\d[\\w.,]*)\\b)`, 'gi'), `$1 ${word} $2`]);

/** A full stop that ends nothing, behind a short month, a state, "St" or "Inc" with the rest of the sentence behind it: "from Sept. 1 and close 30 stores" is one list of acts. */
const A_SHORT_WORD = cased(`(?<![\\p{L}\\p{N}])(Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|Ala|Ariz|Ark|Calif|Colo|Conn|Del|Fla|Ga|Ill|Ind|Kan|Ky|La|Mass|Md|Mich|Minn|Miss|Mo|Mont|Neb|Nev|Okla|Ore|Pa|Tenn|Tex|Va|Vt|Wash|Wis|Wyo|No|Nos|Jr|Sr|Bros|vs|approx|est|[ap]\\.m|${LEGAL_WORD})[._](?=[,;:)]| [\\p{Ll}\\d($€£])|(?<![\\p{L}\\p{N}])(St|Mt|Ft|Pt|Mr|Mrs|Ms|Dr|Gov|Sen|Rep|Gen|Prof)[._](?= \\p{Lu})`, 'g');
/** "A new, automated plant" is one thing: its comma starts no new clause. */
const DESCRIBED_TWICE = each(`\\b((?:an?|the|its|their|two|three|four|five|six|seven|eight|nine|ten|\\d+|some|more|several|another) (?:new|newer|old|older|big|bigger|large|larger|small|smaller|fast|faster|modern|long|longer|short|shorter|high-speed|low-cost|large-scale|single|light|lighter|heavy|heavier|thin|thinner|wide|wider|tall|taller|quiet|quieter|safe|safer|simple|simpler|clean|cleaner|cheap|cheaper|strong|stronger|dedicated|separate|permanent|temporary|automated|second|third)), (?=(?!(?:and|or|but|which|who|that|to|will|${any(...WORDS.acts)})\\b)[a-z][\\w-]* [\\w-])`);

/** "Will pay $2 billion for Halden" is told as "will buy Halden for $2 billion". Never "pay $40 million for its share of the costs". */
const PAYS_FOR = cased('\\bpay ((?:about |nearly |roughly |up to |more than )?[$€£¥]\\d[\\d.,]*(?: (?:million|billion|trillion))?)(?:,? or [$€£¥]\\d[\\d.,]* (?:a|per) share,?)?(?: in (?:cash and stock|stock and cash|cash|stock))? for ((?!(?:US|U\\.S|Monday|Tuesday|Wednesday|Thursday|Friday|January|February|March|April|May|June|July|August|September|October|November|December)\\b)\\p{Lu}[\\p{L}\\p{N}&\'.-]*(?: [\\p{Lu}&][\\p{L}\\p{N}&.-]*)*(?=[.,;]|$| (?:in|by|on|next|and)\\b))', 'g');
/** What is told between a "will" and its verb belongs behind it: "will next year close", "will, it said, close", "will (as planned) close". */
const BETWEEN_WILL_AND_VERB = each(`\\b(will|would|'ll)(?:, ([^,;.]{1,60}),| \\(([^()]{1,60})\\)| [-–—] ([^-–—.;]{1,50}) [-–—]|((?: (?:early|late|later|sometime))? (?:(?:next|this) (?:year|month|week|quarter|spring|summer|fall|autumn|winter|decade|weekend)|(?:in|on|by|from|before|after|over|within|starting|beginning) (?:(?:early|late|mid|the|end|middle|of|first|second|third|fourth|next|coming|two|three|four|five|six|\\d{1,2}) )*(?:January|February|March|April|May|June|July|August|September|October|November|December|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|\\d{4}|spring|summer|fall|autumn|winter|days|weeks|months|years|week|month|quarter|half|year))(?: (?:next year|this year|\\d{4}))?)) (?=[a-z])((?:U\\.[SK]\\.(?= [a-z])|[^,;.!?]|[.,](?=[\\dA-Za-z]))+)`);

/** "Not only its depot but also its plant" tells both and sets nothing aside: it is read as "its depot and its plant". */
const NOT_ONLY = each('\\bnot (?:only|just|merely|simply|solely)\\b(?! yet\\b) ((?:[^.;!?]|\\.(?=\\d))*?),? but (?:also |even )?');
const ONLY_THAT = each('\\bnot (?:only|just|merely|simply|solely)\\b(?! yet\\b) ');
const NOT_ONLY_WILL = cased(`^Not only (will|does|did|is|has|would) (it|the company|\\p{Lu}[\\p{L}\\p{N}&'._-]*(?: (?:(?:&|of) )?\\p{Lu}[\\p{L}\\p{N}&'._-]*)*) `);

/** "The commission will hold a hearing in April" is told as "will hear", a vote as "will vote" and a meeting as "will meet". */
const A_BODY_HOLDS = each(`(\\b${any(WORDS.body)} (?:(?:will|would|(?:is|are) (?:due |set |scheduled )?to|plans? to) (?:also |then )?|[^.;]{0,80} and (?:will |to )?))hold (?:(?:an?|its|the|two|three|more) )?(?:(?:public|open|special|final|formal|new|emergency|joint|full|regular|monthly|annual|first|second|another) ){0,2}(votes?|hearings?|meetings?)\\b`);
/** A sentence, or an item's text, with the plan's company as one fixed word. */
export function viewOf(text, names, short = []) {
  let view = text.replace(NOT_ONLY_WILL, '$2 $1 ').replace(NOT_ONLY, '$1 and ').replace(ONLY_THAT, '').replace(A_SHORT_WORD, (m, end, before) => (end ?? before).replace('.', '')).replace(DESCRIBED_TWICE, '$1 ');
  for (const name of names.filter((n) => [...n].length > 1)) {
    // some names are the first word of a plain term: "Target price", "Next year"
    const term = ALSO_A_WORD.test(name) ? `(?! (?:prices?|${listOf(WORDS.period).join('|')})\\b)` : '';
    const form = cased(`(?<![\\p{L}\\p{N}&-])${escaped(name).replace(/\\\./g, '[._]?')}(?![\\p{L}\\p{N}&])${term}(?:,? ${LEGAL_WORD}\\b[._]?(?=[\\s,']|$))?`, 'gi');
    // before a hyphen and a small letter it is half of another word ("next-generation"), and in small letters it is no name
    view = view.replace(form, (m, at, whole) => ((m.startsWith(name) || /^\p{Lu}/u.test(m)) && !/^-\p{Ll}/u.test(whole.slice(at + m.length)) ? CO : m));
  }
  // a short name beside the whole one is likely someone else's ("Morgan Stanley said… Morgan Stanley Direct Lending Fund")
  for (const s of view.includes(CO) ? [] : short) {
    view = view.replace(cased(`(?<![\\p{L}\\p{N}&-])${escaped(s).replace(/\\\./g, '[._]?')}(?![\\p{L}\\p{N}&]|-\\p{Ll})`, 'g'), (m, at, whole) => (isAnothers(s, whole.slice(0, at), whole.slice(at + m.length)) ? m : CO));
  }
  return APART.reduce((v, [form, by]) => v.replace(form, by), view.replace(A_BODY_HOLDS, (m, body, what) => `${body}${{ v: 'vote', h: 'hear', m: 'meet' }[what[0].toLowerCase()]}`).replace(THE_MONTH, 'June').replace(DUE_TO, (m, be, what) => (tellsACause(what, be !== undefined) ? `${be ?? ''}because of ` : m)).replace(/\s+/g, ' ')
    .replace(PAYS_FOR, 'buy $2 for $1').replace(BETWEEN_WILL_AND_VERB, (m, will, beside, inside, set, time, act) => (time === undefined ? `${will} ${act}, ${beside ?? inside ?? set}` : `${will} ${act}${time}`))).replace(/ +(?=[.,;:!?)]|$)/g, '').trim();
}
/** A name in full in one text and by its first letters in the other is one name: "the Food and Drug Administration", "the FDA". Written short in both. */
const IN_FULL = cased("(?!The )\\p{Lu}\\p{Ll}[\\p{L}'-]*(?: (?:(?:and|of|for|&) )?\\p{Lu}\\p{Ll}[\\p{L}'-]*){1,5}", 'g');
const byFirstLetters = (text, other) => text.replace(IN_FULL, (name) => {
  const words = name.split(' ');
  return [words.filter((w) => /^\p{Lu}/u.test(w)), words].map((all) => all.map((w) => w[0].toUpperCase()).join('')).find((short) => cased(`(?<![\\p{L}\\p{N}])${[...short].join('[._]?')}(?![\\p{L}\\p{N}])`).test(other)) ?? name;
});
const without = (text, facts) => Object.values(facts).reduce((t, fact) => t.replace(fact, ASIDE), text).replace(/\s+/g, ' ').trim();
/** Where the forms stand in a part: `{ at, end }`. */
const placesOf = (part, forms) => Object.values(forms).flatMap((form) => [...part.matchAll(form)].map((m) => ({ at: m.index, end: m.index + m[0].length }))).sort((a, b) => a.at - b.at);

/** The item itself, right before a verb of saying. */
const A_PAPER = rx(`(?:^|\\b(?:and|but|that) )(?:the|this|a|an|its|one) (?:[\\w'-]+ ){0,2}${any(WORDS.paper)}$`);
/** A verb of saying is one only before what is said: "reported that", "added it", never "reported a loss", "added a shift". */
const SAYS = `(?:${any(WORDS.say)}|${any(WORDS.sayThat)}(?= (?:\\w+ )?(?:that|it|they)\\b))`;
/** "X is now" before "expecting". */
const IS_NOW = / (?:is|are|was|were|been)(?: (?:now|still|also))?$/i;
const SPEAKS = each(`\\b(?:${SAYS}|${any(WORDS.expect)}|(?<=\\b(?:is|are|was|were|been)(?: (?:now|still|also))? )${any(WORDS.expecting)})\\b`);
const IS_EXPECTING = rx(`^${any(WORDS.expecting)}$`);
const IS_SAYING = rx(`^${any(WORDS.say, WORDS.sayThat)}$`);
/** Words right before one of them that make it a noun, a passive or a plain infinitive: it says nothing of who speaks. */
const NOT_SPEAKING = /(?:\b(?:its|the|a|an|their|his|own|no|any|sales|profit|earnings|revenue|annual|full-year|cost|new|of|price|to|is|are|was|were|be|been)|'re)$/i;
/** Verbs of expecting that are nouns too, after "'s". */
const A_NOUN_TOO = /^(?:forecasts?|estimates?|projects?|plans?|aims?|targets?|guides?|hopes?|fears?|bets?|doubts?)$/i;
/** "To meet its spending plan", "its pension plans": what the company has, and no one who plans. "Its dealers plan to" is one who does. */
const ITS_KIND_OF = /\bits (?:[\w-]+ )?(?:[\w-]*[a-rt-z]|sales|savings|earnings)$/i;
const ENDS_ON_THE_NOUN = /^\w+(?=$|[.,;:!?]| of\b)/;

const GOES_ON = `${any(WORDS.modal, WORDS.expect, 'that, has, had, is, was, said, says, also, then, now, not, to')}\\b`;
/** "As chief executive in June" goes with the verb before it; "as its chief executive leaves" is a clause of its own. */
const AS_A_JOB = `(?:(?:its|the|an?) )?(?:[\\w-]+ ){0,3}?${any(WORDS.job)}\\b(?! (?:said|says|warned|warns|leaves|left|quits?|steps|resigns|retires|will|is|was|has|had)\\b)`;
/**
 * Where a sentence is cut into its parts: at a mark that joins, at a word that starts a new clause, before ", X said" and
 * at an "and" with a new subject behind it. ", and will…" goes on with the same subject and is not cut.
 */
const A_PLACE_MORE = '(?!and (?:the )?\\p{Lu}[\\p{L}\\p{N}&\'._-]*(?: \\p{Lu}[\\p{L}\\p{N}&\'._-]*){0,3},? and (?:will|would|shall|\'ll)\\b)';
const JOINT = cased(`\\s*[;:()]\\s*|\\s-+\\s|(?<!\\ball),?\\s(?=(?:but|yet) (?!${GOES_ON}))|,?\\s(?=(?:while|whereas|although|though|so|because|since|unless|until|after|before|when|if|which|who|where|even as|even though)\\s)|(?<!\\b[Aa]s \\w+),?\\s(?=as(?! (?:(?:\\w+ as|much|many|high|low|far|long|well|part of)\\b|(?:the|a|an|its) (?:[\\w-]+ )?[\\w-]+(?:[.,;!?]|$)|${AS_A_JOB}))\\s)|,\\s(?=${A_PLACE_MORE}(?:and|or) (?!${GOES_ON}))|(?<!\\b(?:said|says|expects?|that) (?:[\\w-]+ )?[\\w-]+|(?:^|[,;] )(?:${CO}|[Tt]he company|(?:[Tt]he )?\\p{Lu}[\\p{L}\\p{N}&'._-]*(?: \\p{Lu}[\\p{L}\\p{N}&'._-]*){0,3}))\\s(?=${A_PLACE_MORE}and (?:${CO}|\\p{Lu}|(?:the company|its|the|${listOf(WORDS.crowd).join('|')})\\b))|,\\s(?=(?:a|an|the|one|another) (?!company\\b))|,\\s(?=\\w+ing\\b)|,\\s(?=(?:said|says) )|,\\s(?=[^,;]{1,60} (?:said|says)[.,!?]?(?:$| ))`);
/** A part that goes on with what a company said before it, so the same words cover it. */
const GOES_WITH = /^(?:because|since|as|if|unless|until|when|after|before|where)\b/i;
const OPENS_WITH_A_CLAUSE = /^["']?(?:now that|given that|since|because|as|after|when|once|while|although|though|even though|even if|if|before|until|with)\b[^,;]*, /i;
function partsOf(text) {
  const opening = text.match(OPENS_WITH_A_CLAUSE);
  if (opening) return [...partsOf(text.slice(0, opening[0].length - 2)), ...partsOf(text.slice(opening[0].length))];
  const parts = [];
  let rest = text;
  for (let m = rest.match(JOINT); m; m = rest.match(JOINT)) {
    if (m.index > 0) parts.push(rest.slice(0, m.index));
    rest = rest.slice(m.index + m[0].length);
  }
  // "The Salem depot | and the Lima plant will close": a thing with no verb goes with the one behind it
  return [...parts, rest].map((p) => p.trim()).filter(Boolean).reduce((all, p) => (all.length > 0 && A_THING_BEHIND.test(p) && STARTS_ON_A_THING.test(all.at(-1)) && !TELLS_A_VERB.test(all.at(-1)) ? [...all.slice(0, -1), `${all.at(-1)} ${p}`] : [...all, p]), []);
}

const OF_THE_CROWD = rx(`^${any(WORDS.crowd)}$`);
const A_LEGAL_ENDING = cased(`,? ${LEGAL_WORD}[._]?$`);
/** Of those words, the ones a company's own name ends with. */
const ENDS_A_NAME = / (?:Management|Banks|Investors|Funds|One|People|Workers)$/;
/** Words for a kind of people: capitals at the start of a sentence make no company of them. */
const A_KIND_OF_PEOPLE = /(?:ers|ors|ists|ants|ees|men)$/;
const SAID_OF_ONE = rx(`^(?:says|${listOf(WORDS.expect, WORDS.sayThat).filter((v) => v.endsWith('s')).join('|')})\\b`);
const SAID_OF_MANY = rx(`^(?:say|${listOf(WORDS.expect).filter((v) => !/(?:s|ed|ing|forecast)$/.test(v)).join('|')})\\b`);
const TWO_OF_THEM = cased(`(?:^|[,;] |\\b(?:and|but|that|said) )(?:${CO}|[Tt]he company) and (?:the )?(\\p{Lu}[\\p{L}\\p{N}&'._-]*(?: (?:(?:&|of) )?\\p{Lu}[\\p{L}\\p{N}&'._-]*)*)$`);
/** What stands before a verb, without the small words between: "the company now also", "it has". */
const withoutAdverbs = (before) => before.trimEnd().replace(/(?: (?:also|still|now|again|already|later|earlier|separately|recently|today|currently|only|then|has|had|have|itself|no longer|not|does not|doesn't|did not|didn't|do not|(?:on|this|last) \w+(?: (?!(?:and|but|or|it|that)\b)[a-z\d]\w*)?|in a (?:filing|statement|report|release|letter)))+$/, '');
/** The one who speaks or acts, right before a verb: `own` (the plan's company), `short` (some words of its name), `other` (a name of the item's), `it` and `and` (whoever it was before), or null. */
function subjectOf(before, ctx, after = '') {
  const s = withoutAdverbs(before);
  if (/(?:^|\s)it$/i.test(s)) return { who: 'it' };
  if (/(?:^|\s)(?:and|but)(?: that)?$/i.test(s)) return { who: 'and' };
  // "X and Halden expect their deal to close": two that speak of themselves
  const other = s.match(TWO_OF_THEM)?.[1];
  if (other !== undefined && !OF_THE_CROWD.test(other) && !OF_THE_CROWD.test(other.split(' ').at(-1)) && (!A_KIND_OF_PEOPLE.test(other) || (other.includes(' ') && ctx.item.includes(other)))) return { who: 'own' };
  const m = s.match(/(?:^|[\s"'(])((?:[Tt]he )?(?:\p{Lu}|\d+\p{Lu})[\p{L}\p{M}\p{N}&'._!?-]*(?: (?:(?:&|of|de) )?(?:\p{Lu}|\d)[\p{L}\p{M}\p{N}&'._!?-]*)*|[Tt]he company)$/u);
  if (!m) return { who: null };
  // the name is the one who speaks only when no word before it makes it a part of another: "a dealer for X said"
  if (/\b(?:of|at|for|from|with|to|by|about|on|in|like|than|behind|against|near|or|covering|following|selling|buying|supplying|owning|holding|(?:who|that|which) \w+)$/i.test(s.slice(0, m.index).trim())) return { who: null };
  const name = m[1].replace(/^the (?!company)/i, '').replace(A_LEGAL_ENDING, '');
  if (name === CO || /^the company$/i.test(name)) return { who: 'own' };
  if (ctx.isOwn(name)) return { who: 'short' };
  if (OF_THE_CROWD.test(name) || (OF_THE_CROWD.test(name.split(' ').at(-1)) && !ENDS_A_NAME.test(name))) return { who: null };
  if (A_KIND_OF_PEOPLE.test(name) && !SAID_OF_ONE.test(after) && (!name.includes(' ') || SAID_OF_MANY.test(after))) return { who: null };
  // (a full stop inside a name is a "_" in the reading without the full stops that end nothing)
  return cased(`(?<![\\p{L}\\p{N}])${escaped(name.replace(/_/g, '.'))}(?![\\p{L}\\p{N}])`).test(ctx.item) ? { who: 'other', name: name.replace(/_/g, '.') } : { who: null };
}
/** A verb right behind a name, in the past or the present: the one with that name does something. */
const DOES = cased(`(?<![\\p{L}\\p{N}&'-])(${CO}|[Tt]he company|\\p{Lu}[\\p{L}\\p{N}&'._-]*(?: (?:(?:&|of) )?[\\p{Lu}\\d][\\p{L}\\p{N}&'._-]*)*) (?:(?:also|now|then|since|already|later|[a-z]+ly) )*(?:has|have|had|is|was|does|did|will|would|[a-z]+ed|(?!(?:want|plan|expect|make|sell|buy|say|do|have|are|were|will|would|can|could|may|might|should|must)\\b)${any(WORDS.past, WORDS.either)}|${sOf(...WORDS.acts)})\\b`, 'g');
/** What may stand before the first subject of a part: a word of time or place ("In June the company closed"), or one that joins. */
const LEADS_IN = /^(?:$|(?:and|but|so|that|in|on|at|by|since|last|this|earlier|late|early|during|for|under|to|after|before|when|as|because|while|although|though|if|once|with|despite|until|where)\b|.*,$)/i;
const A_START = '^["\']?(?:(?:and|but|so|yet|as|after|before|because|since|when|while|though|although|with|once|until|if|now that|given that|even as|even though|on \\w+|in (?:the )?(?:[\\w-]+ )?(?:quarter|half|year|month|week|\\d{4})|(?:last|this) \\w+|[a-z]+ly),? )*';
const ITS_OWNER = `(?:(?:${CO}|the company)'s|${CO})`;
/** Of the crowd's words, those that are many. */
const MANY = any(...listOf(WORDS.crowd).filter((w) => /\w{3}s$/.test(w)));
const CALENDAR = any('January, February, March, April, May, June, July, August, September, October, November, December, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday');
/** A part that opens on the stock, on something that cannot speak or on many people, and names the company: "X's sales fell", "a fire at X", "the breach cost X $38 million", "regulators fined X". */
const ABOUT_THE_COMPANY = rx(`${A_START}(?:${THE_STOCK}\\b(?! (?:analyst|broker|trader|holder|market|exchange))|(?:[\\w'%$.,-]+ ){0,2}?${ITS_OWNER} (?:[\\w'%$.,-]+ ){0,4}?(?:${any(WORDS.figure, WORDS.thing, WORDS.people)}|${MANY})\\b`
  + `|(?:[\\w'%$.,-]+ ){0,4}?(?:${any(WORDS.figure, WORDS.thing, WORDS.people)}|${MANY})\\b[^;]*\\b${ITS_OWNER}(?![\\w-]))`);
/** And one in it who may be the "it" as well: "X's biggest customer", "a bank", "the union"; "X's sales to Y", "Y's orders". */
const STARTS_ON_A_VERB = rx(`^(?:(?:and|but|or|so|that|then|also|now|still) )*${any(WORDS.say, WORDS.sayThat, WORDS.expect, WORDS.modal, WORDS.past, WORDS.either)}\\b`);
const oneWho = (whose) => rx(`\\b${whose} (?:[\\w-]+ ){0,3}?(?:${any(WORDS.one)}|(?<!\\bthe (?:[\\w-]+ ){0,3}?)${any(WORDS.maker)})\\b(?!'s? \\w)`);
const ONE_WHO_SPEAKS = oneWho(`(?:an?|the|one|another|its|their|${CO}(?:'s)?|the company's)`);
const A_STRANGER = oneWho('(?:an?|the|one|another)');
const ANOTHER_PARTY = cased(`\\b(?:to|from|with|by|and|or|against|than|like|over|under|behind|for) (?:[Tt]he )?(?!(?:${CO}|${CALENDAR})\\b)\\p{Lu}|(?<![\\p{L}\\p{N}])(?!${CO}\\b)\\p{Lu}[\\p{L}\\p{N}&._-]*(?:'s|s') `);
/** "The airline", "the pump maker", where the company was named before it: the company by its trade. Never "the bank", "the firm" or "the group", who may be anyone's analyst. */
const BY_ITS_TRADE = rx(`(?:^|(?<!\\b(?:of|for|from|to|with|by|at|than|like)) )the (?:(?!(?:rival|other|central|larger|smaller|bigger|second)\\b)[\\w.'-]+ ){0,3}(\\w*maker|${any(...listOf(WORDS.maker).filter((w) => !/^(?:bank|lender|firm|group)$/.test(w)))})$`);
/** Does the item call the plan's company so: "The insurer has paid", with the company the last one before it that is told to do something? */
const isItsTrade = (trade, { item }) => [...item.matchAll(each(`\\bthe (?:[\\w'-]+ ){0,3}${escaped(trade)}\\b`))]
  .some((m) => [...item.slice(0, m.index).matchAll(DOES)].filter((d) => !SMALL_WORDS.has(d[1].toLowerCase()) && (d[1] === CO || !BEHIND_A_PREPOSITION.test(item.slice(0, d.index)))).at(-1)?.[1] === CO);
/** "A move it said will save cash", "a step it expects to save cash": told of whoever made it. */
const A_MOVE_IT = rx(`^(?:an?|the|one|something|part) (?:(?!${any(WORDS.say)}\\b)[\\w'-]+ ){0,4}?(?:(?:that|which) )?it (?:(?:now|also|has|had|still|[a-z]+ly) )*(?:${SAYS}|${any(WORDS.expect)})\\b`);
/**
 * Who does something at the start of a part: a company ("X closed two plants and said it will…"), someone who is none ("The
 * union struck and said…": null), or nobody of its own ("and said…", "it expects…", "a move it said…"), so that whoever it was
 * before goes on. Where the part is about the company and nobody else in it can be an "it", the next "it" is the company, and
 * only an "it": `thing` says so. "X's sales fell and will fall again" is told of the sales.
 */
function doerOf(part, ctx) {
  if (/^["']?(?:(?:and|but|or|so|that|then|also|now|still|because|since|as|if|unless|until|when|after|before|where|while|although|though|which|whom) )*(?:it|\w+ing|\w+ed|(?:not|never) \w+)\b/i.test(part) || A_MOVE_IT.test(part) || STARTS_ON_A_VERB.test(part)) return undefined;
  const m = [...part.matchAll(DOES)].find((x) => !SMALL_WORDS.has(x[1].toLowerCase()));
  const doer = m && LEADS_IN.test(part.slice(0, m.index).trim()) ? named(part, m, ctx) : { who: null };
  // "Shares of X" is no other company's name
  const nobody = doer.who === null || (doer.name ?? '').split(' ').includes(CO);
  return nobody && ABOUT_THE_COMPANY.test(part) && !ONE_WHO_SPEAKS.test(part) && !ANOTHER_PARTY.test(part) ? { who: 'own', thing: true } : doer;
}
/** The company a match of DOES names. "The Denver store employs 300" names none. */
function named(part, m, ctx) {
  if (isAThingsName(m[1].replace(/^(?:[Tt]he|[Ii]ts|[Aa]n?|[Bb]oth) /, ''), part)) return { who: null };
  const s = subjectOf(part.slice(0, m.index + m[1].length), ctx, part.slice(m.index + m[1].length + 1));
  return s.who === 'it' || s.who === 'and' ? { who: null } : s;
}
/** Whom an "it" of the item stands for: whoever does something at the start of its clause or its sentence, or behind an opener ("After cutting its forecast X told Y it will"). */
const whoseIt = (texts, ctx) => [...texts.map((x) => doerOf(x, ctx)), ...texts.map((x) => { const m = [...x.matchAll(DOES)].find((d) => !SMALL_WORDS.has(d[1].toLowerCase())); return m && named(x, m, ctx); })].find((d) => d?.who) ?? { who: null };
const A_TITLE = '(?:[Cc]hief|CEO|CFO|COO|[Pp]resident|[Cc]hairman|[Cc]hairwoman|[Cc]hair|[Ss]pokesman|[Ss]pokeswoman|[Ss]pokesperson|[Ee]xecutive|[Oo]fficer|[Ff]ounder|[Tt]reasurer)';
/**
 * One who speaks for the plan's company. Such a "said" is neither the company's own word nor a stranger's: "X's chief said sales
 * will fall" is refused, and "X's chief said the company expects sales to fall" is the company expecting.
 */
const AN_OFFICER = cased(`(?:(?:${CO}|[Tt]he company)'s|(?:^|\\b(?:an?|the|its|and|but) |, )${CO}|(?<=\\S )its) (?:${any('chief, executive, finance, financial, operating, marketing, sales, technology, technical, commercial, product, legal, investment, information, security, medical, scientific, science, revenue, strategy, interim, acting, new, vice, senior, deputy, board, company, corporate, global, regional, outgoing, current, longtime, founding, media, press')} ){0,3}${A_TITLE}(?:,? \\p{Lu}[\\p{L}'.-]*){0,3},?$|(?<!\\b(?:[Ff]ormer|[Rr]etired|[Ee]x|[Oo]ne-time|[Pp]ast|[Ll]ate|[Ii]ncoming)[ -](?:[\\w-]+ ){0,2})${A_TITLE} (?:at|of|for|with) (?:${CO}|the company)$`);
/** "Did not say how it sees demand and profit will collapse": what it left unsaid is not its word. */
const LEFT_UNSAID = rx(`(?:\\b(?:not|never|declin\\w+ to|refus\\w+ to|no word on)|n't) [^,;]*\\b${A_QUESTION_WORD} (?:it|they|${OWN})(?: (?:now|still|also|[a-z]+ly))?$`);
/** ", saying sales will fall", ", warning that orders will drop": goes on with whoever did what stands before it. */
const SAYING = /^(?:(?:and|also) )?(?:saying|warning|cautioning|(?:adding|noting|explaining)(?= (?:that|it)\b))\b/i;
/** "May see delays", "will soon see delays": has them, and is no one who expects them. */
const BEHIND_A_MODAL = rx(`\\b(?:${any(WORDS.modal)}|can|to)(?: (?:also|now|then|still|soon|[a-z]+ly))*$`);
/** Who says or expects something in a part. An "it", and a verb after "and", is whoever spoke or did something before it. */
function speakersOf(part, start, ctx, { before, acted }) {
  // ", saying sales will fall": the word of the company that did what stands right before it, and of no one else
  const says = part.match(SAYING);
  const adds = says ? [{ at: 0, says: true, who: acted?.who === 'own' && !acted.thing ? 'own' : null }] : [];
  let last = start;
  return [...adds, ...[...part.matchAll(SPEAKS)].flatMap((m) => {
    const upTo = part.slice(0, m.index).trimEnd();
    const lead = IS_EXPECTING.test(m[0]) ? upTo.replace(IS_NOW, '') : upTo;
    if ((/^see$/i.test(m[0]) && BEHIND_A_MODAL.test(upTo)) || NOT_SPEAKING.test(lead) || LEFT_UNSAID.test(lead) || A_PAPER.test(lead) || /^\S+ (?:nothing|little|no word|not a word)\b/i.test(part.slice(m.index)) || (/(?:'s|s')$/.test(lead) && A_NOUN_TOO.test(m[0])) || (ITS_KIND_OF.test(lead) && A_NOUN_TOO.test(m[0]) && ENDS_ON_THE_NOUN.test(part.slice(m.index)))) return [];
    if (AN_OFFICER.test(lead)) { last = { who: 'own' }; return [{ at: m.index, says: IS_SAYING.test(m[0]), who: 'officer' }]; }
    const trade = before?.who === 'own' ? withoutAdverbs(lead).match(BY_ITS_TRADE)?.[1] : undefined;
    const s = trade !== undefined && isItsTrade(trade, ctx) ? { who: 'own' } : subjectOf(lead, ctx, part.slice(m.index));
    const found = s.who === 'it' ? last ?? { who: null } : s.who === 'and' ? (last?.thing ? null : last) ?? { who: null } : s;
    if (found.who !== null) last = { ...found, thing: false };
    return [{ at: m.index, says: IS_SAYING.test(m[0]), who: found.who }];
  })];
}

/**
 * A capital at the start of a sentence makes no name of a word ("Demand will drop"). One word is a company that acts only
 * when the item uses it as a name ("Halden's", "Halden said", "Halden Inc", "from Halden in May") and never writes it in
 * small letters. A headline with a capital on every word ("as Demand Will Drop") shows nothing.
 */
function usedAsAName(name, item) {
  if (name.includes(' ') || /[\p{Lu}\p{N}&].*[\p{Lu}\p{N}&]/u.test(name)) return true;
  const word = escaped(name);
  if (cased(`(?<![\\p{L}\\p{N}])${escaped(name.toLowerCase())}(?![\\p{L}\\p{N}])`).test(item)) return false;
  return cased(`(?<![\\p{L}\\p{N}])(?:\\p{Ll}+,? ${word}(?=[.,;:)]|$| \\p{Ll})|${word}(?:'s\\b| (?:said|says|told|announced|agreed|reported|makes|sells|plans to|planned to|intends|wants|has (?:agreed|said|told)|(?:will|is (?:set|planning|preparing) to|plans to) [^.;]{1,60}? its)\\b|,? ${LEGAL_WORD}\\b))`).test(item);
}
/** What may stand between "will" and an act, and nothing else: "will probably close", "will reportedly close" and "will ultimately close" are the writer's. */
const BETWEEN = `(?: ${any('not, also, now, first, then, soon, instead, only, no longer, later, still, again, permanently, temporarily, fully, partly, partially, gradually, immediately, initially, formally, officially, voluntarily, jointly, separately, completely, entirely, shortly, directly, indefinitely, briefly, mostly, mainly, largely, publicly, privately')})*`;
const WILL_ACT = '(?:to|will|\'ll|won\'t|would|wouldn\'t|shall|(?:plans?|planned|intends?|intended|aims?|wants?|hopes?) to|(?:is|are|was|were) (?:set |due |about |ready |preparing |planning |scheduled |looking |going )?to)';
const STARTS_ON_WILL = rx(`^${WILL_ACT}${BETWEEN} `);
const WILL_DO = each(`\\b(?:${any(WORDS.modal)}|to)${BETWEEN} ((?:be|have|get|take|make|keep|stay|remain) \\w+|\\w+)`);
/** What a business makes or loses, and never "its sales office" or "a loss-making plant". */
const RESULTS = '(?:sales|revenues?|profits?|earnings|income|loss(?:es)?|margins?|volumes?|orders|demand|growth|share(?! (?:buybacks?|repurchases?|purchases?|sales?|offerings?|splits?|listings?|plans?|programs?|grants?|awards?|issues?)\\b)|ground|value|momentum|guidance|forecasts?|outlook|doubts?|questions?|worries|pressure|risks?|fears?)\\b(?!-| (?:offices?|force|staff|teams?|units?|people|taxe?s?|reps|cent(?:er|re)s?|workers|agents|hubs?|divisions?|departments?|managers?|chief|head|networks?|outlets?|rooms?)\\b)';
const AN_AMOUNT = '(?:(?:about|around|roughly|nearly|an estimated) )?(?:\\$?\\d[\\d.,]*(?! ?%? (?:higher|lower|up|down))|(?:half|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|a (?:third|quarter|dozen|hundred|thousand|million|billion)|two-thirds|three-quarters)\\b)';
/** Where what an act is done to ends: "cut its loss" ends there, and in "hire loss adjusters" the loss only says which ones. */
const ENDS_ITS_OBJECT = '(?![\\w-]|\'s\\b)(?=[.,;:!?"\')]|$| (?:(?:in|on|at|for|from|to|of|by|with|after|before|during|until|till|as|and|or|but|that|which|who|where|when|while|if|because|over|under|above|below|into|through|within|without|against|between|among|amid|despite|per|via|since|once|than|near|outside|inside|across|around|along|beyond|behind|ahead|back|up|down|off|out|away|again|further|more|less|too|now|soon|here|there|today|tomorrow|tonight|abroad|overseas|elsewhere|this|next|last|early|late|later|instead|is|are|was|were|will|would|higher|lower|right|wide|open|shut|ajar|high|low|well|hard|fast|some|rolling|turning|going|moving|spinning|its|the|their|(?!(?:supply|family|assembly)\\b)[a-z]+ly)\\b|\\$?\\d))';
/** So many of a thing, as sales are counted; a deal is counted in shares, acres or tons too. */
const SELLS_SO_MANY = rx('^(?:sell|(?:start|begin|resume) (?:selling|to sell)) (?:(?:about|around|roughly|nearly|almost|over|up to|at least|more than) )?(\\d{1,3}(?:,\\d{3})+|\\d[\\d.]* (?:million|billion)|(?:hundreds|thousands|millions) of)(?! (?:(?:new|more|common|preferred|class [a-z]) )*(?:shares|acres|barrels|tons|tonnes|square|megawatts)\\b)');
const OVER_A_TIME = /\b(?:(?:this|next|each|every|per|a) (?:year|quarter|month|season|summer|fall|autumn|winter|spring)|annually|(?:in|by|through|during) (?:the |fiscal )?20\d\d|over the (?:next|coming)|by the end)\b/i;
/** And as an item tells of one: "agreed Monday to sell", "signed an agreement under which it will sell". */
const DEALS = rx(`\\b(?:agreed (?:(?:on|in|late|early|last|this|earlier) )?(?:[\\w-]+ )?to sell|(?:agreement|deal|contract|pact|accord) (?:to sell|for the sale|under which (?:it|${COMPANY}) (?:will|would) sell)|a (?:deal|sale|transaction) (?:valued|worth)|(?:is|was) the buyer)\\b`);
const A_DEAL = /^(?:[^,;]|,(?=\d| for | in a | under | as part ))* (?:to (?:an?|the|one|two) |to \p{Lu}|of its\b|back\b|for (?:(?:about|around|roughly|nearly|up to|more than) )?(?:(?:C|A|US|HK|NZ|S)?\$|[€£¥₹]|\d[\d.,]* (?:(?:million|billion|trillion) )?(?:dollars|euros|pounds|yen|yuan|francs|kronor|rupees|pesos)\b)|at auction\b|(?:in|under|as part of) (?:an?|the) (?:[\w$.-]+ ){0,4}?(?:deal|sale|sale-leaseback|leaseback|transaction|contract|agreement)\b)/u;
/**
 * "Will sell 2 million pumps" is a forecast of sales, by whatever word the item plans it. "3,500 towers to a fund", "for $2 billion"
 * is a deal, and with no time told it is one too where the item tells a buyer or a price.
 */
function forecastsSales(told, { sentences }) {
  const [, count] = told.match(SELLS_SO_MANY) ?? [];
  if (count === undefined || A_DEAL.test(told)) return false;
  return OVER_A_TIME.test(told) || !sentences.some((s, i) => s.text.includes(count) && (DEALS.test(s.text) || A_DEAL.test(s.text.slice(s.text.indexOf(count))) || /\b(?:is|was|as) the buyer\b|^the buyer\b/i.test(sentences[i + 1]?.text ?? '')));
}
/** "Will report earnings in May", "will publish its first-quarter sales on Friday": when, and nothing of how much. */
const ITS_FIGURES_ON_A_DAY = '(?:(?:its|the|first|second|third|fourth|full|half|fiscal|final|preliminary|holiday|quarterly|monthly|annual|yearly|same-store|year-end|[a-z]+-(?:quarter|half|year|month)) )*(?:sales|revenue|earnings|income|orders|profit|volumes?)(?: (?:for (?:the|its|fiscal|all|each|20|this|last)|by (?:region|brand|unit|country|product|store|division|state)|(?:in|on|at|before|after|from|with)(?! (?:line|excess|top|track|a|an|hand|half|decline|growth)\\b)|later|next|this|early|late|today|tomorrow|twice|once|each|every)\\b|(?=[.,;]|$))(?![^.;]*\\b(?:of \\$?\\d|above|below|higher|lower|better|worse|stronger|weaker|up|down|growth|decline|record)\\b)';
/** After the verb of an act, what makes it none: a price or a result ("will open lower", "will sell fewer washers", "will cut into profit"). */
const NO_ACT = `(?! (?:(?:the (?:day|week|month|quarter|year|session) )?(?:up(?! to (?:[$\\d]|a |half|one|two|three))|down|higher|lower|flat|weaker|stronger|at(?! (?:least|most) )(?! \\$[\\d.,]+ (?:an?|per) (?:hour|day|night|month|year)\\b)(?! (?!(?:[\\w'-]+ ){0,3}(?:loss|discount|premium|lows?|highs?|records?|profit|prices?|top|bottom|peak|levels?|multiple|expense|cost)\\b)(?:its|one|two|three|four|five|six|all|both|some|several|an?|the|\\w+'s) )|above|below|near(?! (?!(?:(?:its|the|a|an|all-time|record) )*(?:[\\w-]+ )?(?:lows?|highs?|peak|top|bottom|record|floor|ceiling)\\b)[a-z])|steady|well|poorly|out(?!(?<=\\b(?:move|relocate|shift|transfer|ship|fly|operate|work) out) of (?!(?:money|cash|time|steam|luck|favou?r|business|control|it|trouble)\\b))|off|short|into(?!(?<=\\b(?:split|merge|combine|convert|expand|move|relocate|shift|transfer|fly|ship|consolidate|integrate|reorganize|invest|pump) into) (?!(?:(?:the|a|an|its) )?(?:[\\w-]+ )?(?:${RESULTS}|black|red|lead)\\b))|on(?! (?!(?:track|top|fumes|empty|hope|faith|credit|cue|pace|to|through|until|for|despite|as|while|with|and|its|that|this|a|an)\\b|the (?:strength|weakness|back|cheap|rise|fall|mend|promise|idea|trend|gains?|success|momentum)\\b|(?:[\\w-]+ )?(?:${RESULTS}|weakness|strength|hopes?|gains?|news|success|momentum)\\b)[a-z\\d])|even(?! more| less| fewer))\\b(?!-)(?! (?:workers|staff|jobs))|(?:(?:far|many|much|even|a lot|lots|way|slightly|a little) )?(?:(?:fewer|less|more)(?! than ${AN_AMOUNT})|\\d+(?:\\.\\d+)?% (?:fewer|less|more))\\b(?! (?:than )?(?:jobs|workers|staff|people|plants|stores|parts|data|information|details|documents|papers|evidence|tests|time))|to ${any(WORDS.move, WORDS.result)}\\b|(?<=\\b(?:start|begin|stop|keep|end|resume|restart|halt|pause|suspend|delay|slow|risk|avoid) )(?!running (?!(?:up|down|out|low|short|into|behind|ahead|higher|lower|dry)\\b)[a-z]|seeing (?:[\\w-]+ )?(?:patients|clients|visitors)\\b|doing business\\b)(?:${ingOf(WORDS.move, WORDS.result)}|slowing|improving|seeing|suffering)\\b|(?:${any(WORDS.move, WORDS.result)}(?:s|es)?|${ingOf(WORDS.move)})${ENDS_ITS_OBJECT}|(?!(?<=\\b(?:stop|halt|suspend|pause|start|begin|resume|restart|cease|discontinue|end|quit) )(?:[\\w-]+ )?sales (?:of|in)\\b)(?!(?<=\\b(?:report|publish|release|present|disclose|announce|file) )${ITS_FIGURES_ON_A_DAY})(?:(?:its|the|their|a|an|another|some|any|further|record|big|bigger|lower|higher|weak|weaker|strong|stronger|better|worse|\\w+ly) )*(?:[\\w-]+ )?(?:${RESULTS}(?: (?:${listOf(WORDS.moveNoun).join('|')}|performance|levels?|trends?|prospects|power|potential|pace|mix|totals?|growth))?|(?<!\\b(?:climate|emissions?|carbon|diversity|hiring|safety|recycling|energy|water|plastic) )(?:goals?|targets?)|comeback|dent|difference|progress|headway)${ENDS_ITS_OBJECT}|it\\b|(?:to|for) (?:(?:it|this|that|worries|losses|fears)\\b|its (?:[\\w-]+ )?(?:${RESULTS}|woes|troubles|problems|misery|gains|lead|mistakes?|errors?|sins?|failures?|success|neglect|appeal|reputation|pain)\\b)|dearly\\b|time\\b))`;
/** And what makes it a figure of speech, or a judgment: "close the gap", "end the year lower", "make dealers unhappy". Read on the verb and all that follows it. */
const NO_REAL_ACT = rx(`^(?!defend(?:ing)? itself (?:in court|against (?:the|a|an) (?:[\\w-]+ )?(?:suits?|lawsuits?|claims?|charges?))\\b)(?:(?!(?:review|study|examine|assess|evaluate|investigate|audit|inspect)(?:ing)?\\b)\\w+(?: (?:down|out|up|over|off|back|in|ahead|forward))?(?: (?:to|into|on|from|with|for))? (?:(?:the|a|an|its|their|any|this|another) )?(?:[\\w-]+ )?${any(WORDS.figures)}${ENDS_ITS_OBJECT}|(?:${Object.entries(WORDS.figuresWith).map(([things, verbs]) => `(?:${any(verbs)}|${ingOf(verbs)})(?: (?:to|into|on|from))? (?:(?:the|a|an|its|their|any|this|another) )?(?:[\\w-]+ )?${any(things)}`).join('|')})${ENDS_ITS_OBJECT}|(?!(?:name|hire|appoint|recruit|employ)\\b)[^,;]{1,40} as (?:the|a|an|its) (?:[\\w-]+ )?(?:leader|winner|loser|king|favou?rite|top|best|number one)\\b`
  + `|(?:close|end|start|begin|open|finish|complete)(?: out)? (?:the|a|its|this|another)(?: [\\w-]+)? (?:year|quarter|month|week|day|session|season|decade)\\b`
  + `|(?:(?! (?:amid|despite|following|after|before|during|since|as|because of|in the face of|on (?:weak|poor|soft|strong|good) (?:demand|sales|orders|volumes?|traffic|results|earnings)\\b))[\\w ])+? (?:(?:the|a|an|its|another) )?(?:strong|(?:weak|weakest|poor|bad|rough|losing|failing|risky|riskiest)(?! (?:loans?|debts?|mortgages|checks?|welds?|bolts?|screws?|parts?|seams?|joints?|wires?|wiring|tires?|stores?|shops?|plants?|units?|mines?|wells?|routes?|lines?|brands?|properties|hotels?|bridges?|pumps?|batter(?:y|ies)|sensors?|valves?|cables?|soil|roads?|towns?|countr(?:y|ies)|neighborhoods?|areas?|regions?|counties|districts?|schools?|famil(?:y|ies)|households?|people|patients|children|students|diamonds?|batch(?:es)?|assets?|securities)\\b)|good|better|worse|great|terrible|awful|disappointing|dismal|stellar|robust|tough|winning|sinking|foolish|wise|smart(?= (?:move|deal|choice|bet|decision|step|play|call|purchase|buy|trade|investment|plan)\\b)|bold|blockbuster|knockout|banner|bumper|lackluster|lacklustre|mediocre|dreadful|horrible|disastrous|catastrophic|spectacular|stunning|dazzling|brilliant|superb|outstanding|remarkable|phenomenal|sensational|shocking|painful) \\w+`
  + `|[^,;]* at (?:an? |the )?(?:[\\w-]+ )?(?:ruinous|sky-high|crushing|punishing|rock-bottom|fire-?sale|bargain|knockdown|giveaway|inflated|eye-watering|exorbitant|steep|fair|unfair|silly|crazy) (?:prices?|costs?|rates?|terms|valuations?)\\b|(?:buy|sell|hold|add|trim|keep|raise|lift|reduce)(?: (?:now|here|soon|again|more))*(?:[.,;!?]|$)`
  + `|[^;]*?\\b(?:${any(WORDS.triumph)}|${sOf(WORDS.triumph)}|${ingOf(WORDS.triumph)})\\b|[^;]*?\\b(?:bury|demolish|raze|(?:tear|knock) down|(?:lock|shut|drive|push|squeeze) out|bottle up)(?:ing)? (?:(?:its|the|all|every|any) )?(?:[\\w-]+ )?(?:rivals?|competitors?|competition|peers?)\\b`
  + `|[^,;]* (?:to the (?:benefit|detriment|relief|delight|dismay|joy|satisfaction|credit) of|at the (?:expense|cost) of)\\b`
  + `|[\\w-]+(?: (?:up|out|back))? (?:its|their) (?:own )?way(?: (?:out|to|into|through|back|past|around|up|down|toward|towards|forward|onto|in)\\b|[.,;]|$)|hold (?:the line|its own|firm|sway)\\b|pay (?:the|a|an) (?!(?:fixed|full|market|set|agreed|purchase|contract|premium|list|retail|wholesale|cash|total|final|minimum|base|exercise|option|unit) )(?:[\\w-]+ )?price\\b(?! of \\$?\\d)|fight (?:to|on|back|for (?:its|survival|life|share))\\b|deliver(?: (?:for (?:its|the|share|stock|holders|investors|shareholders|customers|clients)|on (?:its|the|that|this|their|earnings|growth|profits?|costs?|cost|sales|promises?|expectations|time and)|again|as|well|soon|next|this|in time)\\b|[.,;!?]|$)|make (?:money|its mark|a mark)\\b|finish(?:ing)? (?:first|second|third|last|ahead|behind|strong|weak)\\b|lend (?:support|itself|weight|strength|hope|credence)\\b|form (?:a|the) (?:[\\w-]+ )?(?:base|bottom|floor|top)\\b|respond(?! (?:to|in|by|within|next|later|this|before|at)\\b)|respond to [^,;]{1,40} with\\b`
  + `|give [\\w' -]{1,30}? (?:hope|reasons?|cause|pause|comfort|something|nothing|a (?:headache|scare|lift|lesson|chance|shot))\\b|pass(?:ing)? (?:its|the|all|other) (?:[\\w-]+ )?(?:rivals?|peers?|competitors?|peak|best|worst|test)\\b`
  + `|(?:leave|make) (?:its |the )?(?:${any(WORDS.crowd)}|it|them(?! (?:in|at) (?:(?:its|the|an?) (?:[\\w-]+ )?(?:plants?|factory|factories|mills?|site)|(?!(?:the|its|an?|time|style)\\b)[a-z]))\\b)\\b|add (?:[\\w-]+ )?(?:customers|clients|users|subscribers|buyers|value)\\b|join the (?:losers|winners|ranks)\\b`
  // "sell every pump it can make", "receive a lift from the deal", "open a plant that pays for itself", "pay with higher profit"
  + `|[^,;]* (?:every|all|as (?:many|much|fast|hard|often)|whatever|anything|everything)(?: [\\w-]+){0,3} (?:it|they) can\\b|(?:receive|collect|accept) (?:(?:an?|the|its|some|more|another|further) )?(?:[\\w-]+ )?(?:lift|help|knock|hit|reprieve)\\b|fly (?:high|blind|solo)\\b`
  + '|pay(?:ing)? (?:off|down|back)(?:[.,;!?]|$| (?:for|in|over|by|with|as|when|later|soon|the road|\\w+ly)\\b)|pay(?:ing)? for (?:[\\w\'-]+ ){0,3}(?:neglect|mistakes?|errors?|sins?|failings?|failures?|excess(?:es)?|success|past)\\b|(?:build|brac|prepar|gear up|hir|spend)(?:e|ing)? for (?:an?|the|another) (?:[\\w-]+ )?(?:boom|slump|downturn|recovery|rebound|fight|comeback|upturn)\\b'
  + `|[^,;]* (?:that|which) (?:pays? for|sells?) (?:itself|themselves)\\b|[^,;]* with (?:[\\w-]+ ){0,2}(?:higher|lower|better|worse|weaker|stronger|record|fatter|thinner|less|more|rising|falling|growing|shrinking) (?:[\\w-]+ )?${RESULTS}`
  + `|move (?:on (?:the|its|this|that|any) (?:[\\w-]+ )?(?:report|news|results?|data|earnings|numbers|print|guidance|headlines?)|past|beyond|closer|away(?! from\\b)|ahead(?! (?:with|on)\\b)|fast|slowly|quickly|(?:the )?markets?)\\b|\\w+ (?:wide|deep|deeper|big|small)\\b(?! \\w)|cut deeper\\b|leave [^,;]{1,40} behind\\b|challenge [^,;]{1,40} for\\b|drop (?:behind|into|to (?:${RANK}|last))\\b|settle (?:into|for (?!(?:(?:about|around|roughly|nearly|up to|more than|at least|a total of|a combined) )?[$\\d]))|return to (?:form|normal|growth|favou?r|health|life|profitability|the black|its (?:best|old|former|peak))\\b)`);

const A_JOB = any(WORDS.job);
/** What no plain name of a unit or a job holds: "a leaner company", "a growing business". */
const COMPARED = any(WORDS.judgment, 'leaner, smaller, larger, bigger, healthier, faster, slower, richer, poorer, tougher, happier, shrinking, growing, struggling, troubled, failing, sinking, ailing, winning, losing');
const IS_COMPARED = rx(`\\b${COMPARED}\\b`);
/**
 * What someone does in a job, by the verb and what may stand behind it: "will step down in June", "will succeed her", "will
 * become its finance chief", "will leave at the end of the year". Never "will leave it weaker", "will lead it out of trouble",
 * "will run a leaner company", "will run it better" or "will become the chief who saves it".
 */
const IN_A_JOB = [
  [/^(?:step (?:down|aside)|retire|resign|depart)\b/i, /^(?! \w+(?:ing|er)\b)/],
  [/^(?:leave|join|rejoin)\b/i, rx(`^(?:[.,;!?]|$| (?:${OWN}|(?:its|the|${CO}'s|the company's) (?:[\\w-]+ )?(?:board|job|post|role)|in|on|at|after|by|for|when|once|as|this|next|later|early|from)(?![\\w']| [^,;]*\\b(?:weaker|stronger|short|behind|exposed|worse|better)\\b))`)],
  [/^(?:succeed|replace)\b/i, cased(`^ (?:him|her|them|(?:its|the|${CO}'s|the company's) (?:[\\w-]+ ){0,3}${A_JOB}\\b|(?!${CO}\\b)\\p{Lu}[\\p{L}.-]+(?![\\p{L}'-]))`)],
  [/^(?:take over|start|begin|return)\b/i, /^(?:[.,;!?]|$| (?:as|from|in|on|at|after|when|once|next|this|later|the (?:job|role|post)|work)\b)/i],
  [/^(?:stay on|serve)\b/i, /^$/],
  [/^(?:become|be|stay on|stay|remain|serve|continue)\b/i, rx(`^ (?:(?!${COMPARED}\\b)[\\w'-]+ ){0,5}?${A_JOB}\\b(?![^,;]*\\bwhos?e?\\b)(?! that\\b)|^ (?:until|through|in the (?:job|role|post))\\b`)],
  [/^(?:lead|run|oversee|head|manage)\b/i, rx(`^ (?:${OWN}|(?:its|the|${CO}'s|an?|both) (?:(?!${COMPARED}\\b)[\\w&'.-]+ ){0,6}?(?:units?|division|business|businesses|team|operations|company|search|group|arm|office|plants?))(?=[.,;!?]|$| (?:as|at|in|from|on|until|after|before|when|once|while|and|for|of|with|during|starting|beginning|alongside|together|there|following|this|next)\\b)(?![^,;]*\\b(?:to|into|out|back|through|towards?|past|up|down|${COMPARED})\\b)`)],
];
const GIVES_A_JOB = rx(`^(?:replace|name|appoint|hire|elect|promote) (?:its|an?|the|${CO}'s) (?:[\\w-]+ ){0,3}${A_JOB}\\b`);
/** Someone who holds a job, by the job: "its finance chief", "the new chief executive". */
const A_JOB_HOLDER = rx(`(?:^|\\b(?:and|but|that|said|says) )(?:its|the|a|their)(?: (?:new|next|current|outgoing|interim|longtime|acting))? (?:[\\w-]+ ){0,2}${A_JOB}$`);
const A_FULL_NAME = cased('(?:^|[\\s"\'(])(\\p{Lu}[\\p{L}\'.-]*(?: \\p{Lu}[\\p{L}\'.-]*){0,3}),?$');
const JOB_CHANGE = rx(`\\b${any(WORDS.jobChange)}\\b`);
const HAS_A_JOB = rx(`\\b(?:${A_JOB}|(?:its|the|${CO}'s|company's) board)\\b`);
const A_CROWD = rx(`^${any(WORDS.crowd, WORDS.people)}$`);
/** Is this someone who holds a job or gets one: by the job, or a name the item sets beside a job? "Who" is whoever stands before it. */
function isInAJob(lead, { sentence, sentences }) {
  const one = /(?:^|\s)who$/i.test(lead) ? sentence.slice(0, Math.max(0, sentence.search(/,? who\b/i))) : lead;
  if (AN_OFFICER.test(one) || A_JOB_HOLDER.test(one)) return true;
  const whole = one.match(A_FULL_NAME)?.[1] ?? CO;
  const name = whole.split(' ').at(-1);
  return name !== CO && !A_CROWD.test(whole) && sentences.some((s, i) => JOB_CHANGE.test(s.text) && s.text.includes(name) && HAS_A_JOB.test(`${sentences[i - 1]?.text ?? ''} ${s.text}`));
}
/** Where people work, or what is being built: as the one that "will employ 400 people" or "will have 200 rooms". */
const A_SITE = '(?:hospitals?|clinics?|schools?|airports?|ports?|yards?|terminals?|plants?|stores?|sites?|factor(?:y|ies)|warehouses?|offices?|lines?|mills?|mines?|hubs?|cent(?:er|re)s?|facilit(?:y|ies)|projects?|complex|campus|depots?|restaurants?|hotels?|branch(?:es)?|shops?|refiner(?:y|ies)|buildings?|expansion|each)';
/** A number in words: "twelve", "twenty-five", "three hundred", "two dozen". "One" alone is a small word too, and is left. */
const UNITS = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const IN_DOZENS = Object.freeze({ dozen: 12, hundred: 100, thousand: 1000 });
const UP_TO_99 = `(?:(?:${TENS.join('|')})(?:-(?:one|${UNITS.slice(0, 8).join('|')}))?|${UNITS.join('|')})`;
const A_NUMBER = `(?:(?:an?|one|${UP_TO_99}) (?:${Object.keys(IN_DOZENS).join('|')})|${UP_TO_99})`;
/** Such a number as an item prints it in figures: "2000" and "2,000". */
const inFigures = (words) => {
  const [small, times] = words.toLowerCase().split(' ');
  const [ten, unit = ''] = small.split('-');
  const value = (TENS.includes(ten) ? (TENS.indexOf(ten) + 2) * 10 + (unit === 'one' ? 1 : UNITS.indexOf(unit) + 2) * Number(unit !== '') : Math.max(1, UNITS.indexOf(ten) + 2)) * (IN_DOZENS[times] ?? 1);
  return [String(value), value.toLocaleString('en-US')];
};
const EACH_NUMBER = each(`\\b${A_NUMBER}\\b`);
const holdsNumber = (item, words) => rx(`\\b${words}\\b`).test(item) || inFigures(words).some((n) => rx(`(?<![\\d.,])${n}(?!\\d|[.,]\\d)`).test(item));
/** How many of a thing a passive starts on: "In all, twelve of its depots". The number is asked on its own (addsATime). */
const HOW_MANY = rx(`^ ?(?:(?:in (?:all|total)|altogether|overall),? )?(?:(?:a (?:combined |grand )?total of|some|about|around|roughly|nearly|almost|approximately|the) )*(?:${A_NUMBER}|\\d[\\d,.]*)(?: of (?=(?:its|the|their|those|these)\\b))? (?=[a-z])`);
const SAID_IT_OF = rx(`^.*\\b${any(WORDS.say)}(?: that)?,? (?=\\S)`);
const IS_A_NUMBER = rx(`^(?:${UP_TO_99}|${Object.keys(IN_DOZENS).join('|')})$`);
const uncounted = (lead) => lead.replace(SAID_IT_OF, '').replace(HOW_MANY, '');
const A_COUNT = `(?:[\\d,.]+|one|${A_NUMBER})`;
const ABOUT = '(?:about |up to |nearly |roughly |more than |at least |as many as |around |some |an? )?';
/** Whoever uses a thing: what is done with it is done for them, whether the item names them or not. */
const A_USER = /^(?:owners?|buyers?|customers?|consumers?|users?|drivers?|patients?|passengers|members|people)\b/i;
/**
 * What is set by a deal, a recall or a grant, and is no forecast: "holders will receive 0.4 share for each", "dealers will replace
 * the board at no cost", "will get $90 million in tax breaks". The item has to print it, and what hangs on it.
 */
const TERMS = Object.freeze({
  'what is done for the users of a thing': each(`\\b(?:dealers|technicians|mechanics|service centers|repair shops) (?:will|can|would) (?:also |then )?(?:inspect|check|fix|repair|replace|update|correct|install|reprogram|tighten|adjust|remove|refund)\\b(?! (?:${CO}|it|them|the company|its (?!(?:own )?(?:part|door|valve|board)))\\b)(?=[^.;]*\\b(?:recall\\w*|free|no (?:extra )?(?:cost|charge)|without charge)\\b)`
    + `|\\b(?:owners?|buyers?|customers?|consumers?|users?|drivers?|patients?|passengers|members|people)(?: (?:of|with|whose|who|affected|hit|in|at|on) [^,;]{1,50}?)? (?:will|can|may) (?:also |then )?(?:(?:get|receive|be (?:given|offered|sent)|ask for|choose|claim|request) (?:${A_COUNT} (?:years?|months?) of )?(?:(?:an?|their|the|either|new|free|full|partial|cash|store|gift|written|repair|safety|credit) ){0,3}(?:refunds?|repairs?|replacements?|credits?|vouchers?|letters?|notices?|money back|kits?|parts?|monitoring|loaners?|free (?:delivery|shipping|returns|parking|rides?|meals?|access|upgrades?|service|installation))|be (?:notified|told|contacted)|no longer (?:pay (?:(?:an?|the|any|extra|for) ){0,2}(?:[\\w-]+ ){0,2}?(?:fees?|charges?|shipping|delivery|repairs?|bags?|returns?|parking)|be charged|owe)|keep (?:their|the) (?:[\\w-]+ ){0,3}(?:points|miles|coverage|accounts?|benefits|polic(?:y|ies)|cards?|seats?|numbers?|plans?|doctors?))\\b`),
  'what a deal gives its holders': each(`\\b(?:shareholders?|stockholders?|holders|investors|owners) (?:will|would|are to) (?:also |each )?(?:receive|get|own|hold|be paid)(?= (?:about |roughly |nearly |up to |a total of |a combined )?(?:(?:an? )?\\$?\\d|an? (?:[\\w-]+ )?(?:dividend|payout|distribution)\\b|(?:one|two|three|four|five|six|seven|eight|nine|ten|half (?=an?\\b|of the (?:combined|merged|new)\\b)|an? (?:share|third|quarter|half|majority|stake)|cash|shares|stock)\\b))(?! [^,;]*\\b(?:more|less|fewer|higher|lower|nothing|${any(WORDS.judgment)})\\b)`),
  'money that is due': each('\\b(?:will|would) (?:also |then )?(?:get|receive|be paid|collect) (?:about |up to |roughly |nearly |more than |at least |a )?\\$\\d[\\d.,]*(?: (?:million|billion|trillion))?(?= (?:a (?:share|year|month)|per share|for (?:its|the|each|every)|from (?:the (?:sale|deal|state|settlement|government)|its)|in (?:cash|stock|tax (?:breaks|credits)|grants?|aid|subsidies|damages|insurance|compensation|fees|rent|royalties))\\b)'),
  'who votes, and on what': each('\\b(?:shareholders?|stockholders?|holders|investors|members|workers|unions?|lenders|creditors|employees|staff|crews?|pilots|attendants|conductors|drivers|engineers|machinists|mechanics|electricians|welders|miners|dockworkers|longshoremen|teamsters|nurses|doctors|teachers|actors|writers|farmers|residents|voters|delegates|directors|trustees)(?: (?:at|in|of) [^,;]{1,60}?)? (?:will|are (?:due |set |scheduled )?to|would) (?:also |then )?vote (?:on|at|next|this|by(?! an?\\b)|in(?! (?:line|step|support|protest|unison|force|droves)\\b))\\b(?![^,;]*\\b(?:feet|wallets?|down|against|for|favou?r|no|yes)\\b)'),
  'who loses a job': each('\\b(?:workers|employees|people|staff|jobs|positions|roles) (?:will|would) (?:also )?(?:lose their jobs|be (?:cut|eliminated|laid off|let go|furloughed|affected))\\b'),
  'what a new rate costs a home': each('\\b(?:homes?|households?|customers?|famil(?:y|ies)|residents?|bills?|users?) (?:will|would) (?:also )?(?:pay|rise by|go up by|increase by) (?:about |up to |roughly |nearly |an average of )?\\$\\d[\\d.,]*(?: more)?(?: an?| per| each| every)? (?:month|year)\\b'),
  'what a deal lets it do until then': each('\\b(?:may|can) (?:still |also )?(?:look for|seek|solicit|consider|shop for|talk to|weigh|accept) (?:(?:an?|the|other|better|rival|higher|competing|another) )+(?:offers?|bids?|buyers?|bidders?|suitors?|deals?)\\b'),
  'how many a site will employ': each(`\\b(?:that|which|and|${A_SITE}) (?:will|would|(?:is|are) expected to) (?:also |then |each |eventually )?(?:employ ${ABOUT}[\\d,]+\\b|(?:create|bring|add) ${ABOUT}(?:additional |extra |another )?[\\d,]+ (?:(?!sales\\b)[\\w-]+ ){0,3}(?:jobs|positions)\\b)`),
  'how big a site or a thing will be': each(`\\b(?:that|which|${A_SITE}|ships?|jets?|planes?|trains?|trucks?|cars?|batter(?:y|ies)|towers?|lines?|launch|rockets?|missions?|flights?) (?:will|would) (?:also |each )?(?:have|hold|house|cover|span|seat|carry|store) ${ABOUT}${A_COUNT} (?:[\\w-]+ ){0,2}(?:satellites?|megawatts?|gigawatts?|megawatt-hours|square (?:feet|miles|meters)|acres|rooms|beds|seats|stores|floors|stories|homes|apartments|passengers|guests|travell?ers|patients|students|people|workers|employees|staff|gallons|barrels|tons|miles|kilometers|chargers|tables|lanes|cars|trucks|pallets|servers)\\b`),
  'how long something takes': each(`\\b(?:that|which|it|work|clean-?up|construction|project|repairs?|review|process|move|change|switch|transition|trial|study|inspections?|investigation|recall|closing|upgrade|rebuilding|closure|shutdown) (?:will|would) (?:also )?(?:take|last|run for) ${ABOUT}${A_COUNT} (?:more )?(?:hours?|days?|weeks?|months?|years?)\\b`),
  'until when a contract runs': each('\\b(?:contracts?|leases?|agreements?|patents?|licen[sc]es?|loans?|bonds?|notes|permits?|polic(?:y|ies)|offer)(?: (?:with|for|on|to|of|in) [^,;]{1,40}?)? (?:will|would) (?:also )?(?:end|expire|run out|mature|lapse|fall due|come due|run (?:until|through))\\b'),
  'what lenders get': each('\\b(?:lenders|creditors|bondholders|noteholders) (?:will|would) (?:also |then )?(?:take over|take control of|own|receive|get|swap|exchange|forgive)\\b(?![^.;]* and (?!(?:forgive|cancel|swap|exchange|own|hold|get|receive|write off)\\b))'),
  'where shares trade': each('\\b(?:shares|stock) (?:will|would|(?:is|are) (?:set |due )?to) (?:also |then )?(?:start|begin|stop|cease) trading (?=(?:on|in|under) (?!(?:line|step|pain|fear|hope)\\b))'),
  'what those who work there get': each('(?:\\b(?:workers|employees|staff|members|drivers|pilots|nurses|managers|engineers)(?: (?:at|in) [^,;]{1,60}?)?|^who(?: [^,;]{1,60}?)?) (?:will|would|can) (?:also |each |then |still )?(?:receive|get|keep|be (?:paid|offered|given)) (?:(?!(?:fewer|less|smaller|lower|worse|nothing|little|no)\\b)[\\w$.,%\'-]+ ){0,5}?(?:severance|pay|bonus(?:es)?|benefits|notice|raises?|wages?|salar(?:y|ies)|packages?|buyouts?|insurance|transfers?|jobs|training)\\b'),
});
/** What is arranged: "will be called Halden Mills", "will be based in Tulsa", "will be added to the index". Never "will be sold off", "will be run down". */
const IS_ARRANGED = rx(`^${WILL_ACT}${BETWEEN} be (${any(WORDS.arranged)})\\b(?! (?:off|down|out|back|up|into|worse|better|less|more|lower|higher|hostage|accountable|short|at a)\\b)`);
/** The item tells that the company itself is bought: "agreed to buy THECO for $62 a share", "the company will be taken private". */
const IS_BOUGHT = rx(`\\b(?:buy|buying|buys|bought|acquire|acquiring|acquires|acquired|purchase|purchased|take|taking|taken) (?:${COMPANY})\\b(?!')|\\b${COMPANY}\\b(?!')[^.;]{0,40}\\bbe(?:ing)? (?:bought|acquired|sold|taken (?:over|private))\\b|\\b(?:purchase|takeover|buyout|acquisition) of ${COMPANY}\\b(?!')`);
const A_CAPITAL = cased('^ (?:as )?(?:the )?["\']?\\p{Lu}');
/** What is not arranged but befalls: a figure of the business, the stock, a crowd. */
const NOT_ARRANGED = rx(`\\b(?:${any(WORDS.figure, WORDS.crowd)}|price)$`);
/** "Take a $420 million charge" is read as "take a charge of $420 million". */
const A_CHARGE = each('\\b(take|book|record)(s|ing)? (?:an?|its) ((?:(?:[$\\d][\\w.,]*|million|billion|one-time|pre-?tax|after-tax|non-?cash|accounting|impairment|restructuring|(?:first|second|third|fourth)-quarter) ?)+) (charge|write-?down)\\b');

/** What closes, opens, starts, moves or comes out "by itself": it is the company that does it. The words of its act, where they are others. */
const WHAT_IS_DONE = Object.freeze({ 'come out': ['release'], 'go on sale': ['sell', 'release'], debut: ['launch'], arrive: ['deliver', 'release'] });
/** What may stand behind it there, and another company's thing: "Halden's plant will close". */
const SAYS_WHEN_OR_WHERE = rx(`^(?:[.,;:!?"')]|$| (?:in|on|by|at|for|from|to|until|within|after|before|once|when|as|because|under|with|and|during|over|(?:early|late|later|next|this|today|tomorrow|again|permanently|temporarily|for good)\\b))`);
const ANOTHERS = cased(`\\p{Lu}[\\p{L}\\p{N}&'._-]*(?<!${CO})'s `);
const EACH_ANOTHERS = cased(`\\p{Lu}[\\p{L}\\p{N}&'._-]*(?<!${CO})'s (?=\\p{L})`, 'g');
/** "Will buy back its shares": a small word elsewhere, and here what the act is done to. */
const ITS_SHARES = /^ (?:the|its)(?: own)? (?:shares|stock|bonds|notes)\b/i;
const A_JUDGMENT = rx(`\\b${any(WORDS.judgment)}\\b`);
/** What an act is done to, up to what says where, when or why: the item has to print its last word ("a new future" is no plant). */
const UP_TO_WHERE = rx(`^(?: (?!(?:in|on|at|for|from|to|by|with|after|before|during|until|as|and|or|but|that|which|who|where|when|while|if|because|over|under|into|through|within|without|against|between|near|outside|inside|across|around|along|alongside|beyond|behind|beside|among|amid|despite|per|via|onto|throughout|toward|towards|including|since|once|together|again|abroad|overseas|online|there|here|everywhere|nationwide|worldwide|twice|(?:next|this) ${any(WORDS.period)}|early|late|later|instead|rather|not|nor|unlike|except|excluding|sparing|perhaps|possibly|maybe|[a-z]+ly)\\b)[^\\s,;:!?]+)+`);
const isNoFigure = (same) => !/^[\d.%]+$/.test(same[0]) && !IS_A_NUMBER.test(same[0]);
const headsOf = (object) => (object.replace(/^ (?:work|construction) (?:on|of)(?= )/i, '').match(UP_TO_WHERE)?.[0] ?? '').split(/ of /i).map((text) => thingsOf(text).filter(isNoFigure).at(-1)).filter(Boolean);
const printsWhatItIsDoneTo = (object, { item }) => {
  const [judged] = object.match(UP_TO_WHERE)?.[0].match(IS_COMPARED) ?? [];
  if (judged !== undefined && !rx(`\\b${escaped(judged)}\\b`).test(item)) return false; // "the best pump in its class"
  const heads = headsOf(object);
  return heads.length === 0 || heads.some((same) => cased(`(?<![\\p{L}\\p{N}])(?:${same.map((w) => escaped(w)).join('|')})`, 'i').test(item));
};
/** The verbs whose object is the thing itself, and no price, place or person beside it: every kind that stands before the payments, and these. */
const DONE_TO_A_THING = wordsOf(...WORDS.acts.slice(0, WORDS.acts.findIndex((kind) => listOf(kind).includes('repay'))), 'recall, repair, replace, fix, move, relocate, demolish, tear down, raze, knock down, vacate, occupy, stockpile, outsource, source, paint, retool, redevelop, refit, park');
/** Where the item goes on to something its act is not done to: "will buy cement | from other suppliers", "will cut 200 jobs | and add a fee". */
const NOT_ITS_OBJECT = /(?<!-)\b(?!\w+-)(?:from|to|for|with|by|through|against|under|via|after|before|because|as|when|while|until|on|at|in|into|among|since|if|unless|which|that|who|where|near|outside|inside|beside|alongside|behind|next to(?! \$?\d)|close to(?! \$?\d))\b|[;:]/i;
/** "It", "building it", "them": the thing stands in the sentence before. */
const NAMED_BEFORE = /^(?: \w+ing)? (?:(?:it|them)\b|(?:that|one|two|three|four|both|all)(?:[.,;!?]|$| (?:in|at|by|on|for|to|from|next|this|later|early)\b))/i;
/** "Two older models", where the item is about thermostats: "two older thermostats" is what the act is done to. */
const STANDS_FOR_IT = /^(?: \w+ing)? ((?:[\w'-]+ ){1,4}?)(?:models|versions|products|devices|items|ones)\b/i;
/** What a company raises, lowers and pays, by kind: a dividend is no wage. */
const OF_MONEY = ['price, prices, rate, rates, fare, fares, toll, tolls, rent, rents, premium, premiums', 'fee, fees', 'wage, wages, pay, salary, salaries', 'dividend, dividends, payout, payouts', 'stake, stakes', 'output, production', 'debt, loan, loans, notes, bonds'].map((kind) => wordsOf(kind));
const ONE_MORE_OBJECT = /(?:,|,? and|,? or|,? plus|,? as well as|,? along with|,? together with) (?=(?:an?|its|the|another|some|more|new|two|three|four|five|six|seven|eight|nine|ten|\$?\d[\w.,]*)\b)/i;
/**
 * Where an act of the item, and what it is done to, is at its end: "will close its Salem depot | , not its Lima plant", "| rather than its
 * mill", "| or its mill", "| and paint its mill", "| , and its mill is safe". What stands behind is told of something else.
 */
const ACT_ENDS = cased(`(?:(?:,| -)? | \\()(?:(?:and|but|though|although|yet) )?(?:not(?! (?:more|less|fewer) than)|nor|neither|never|no(?! (?:more|fewer|less|longer|later|sooner|other)\\b)|rather than|instead of|in (?:place|lieu) of|unlike|except|excluding|(?:other|apart|aside) (?:than|from)|sparing|but|(?<!\\b(?:more|less|fewer|higher|lower|later|earlier|sooner|rather|other) )than|perhaps|possibly|maybe|then)\\b`
  + `|,? and(?: (?:also|now|later|instead|still|even))? (?=(?!(?:all|both|half|about|nearly|some|another|roughly|around|over|more|only|just|almost|the|its|an?|their|in|at|on|to|for|from|of|by|with|near|outside|inside|as|up)\\b)[a-z][\\w'-]*(?<![^s]s) (?:its|the|an?|their|his|her|it|them|this|that|whether|how)\\b)`
  + `|,? (?:and|while|whereas|as) (?=(?:(?!(?:and|or|but|that|which|who|as|when|because|after|before|it|they|he|she|we)\\b)[\\w'&.$%-]+ ){0,7}(?:is|are|was|were|will|would|has|have|had|can|could|may|might|must|should|does|did|says?|said|stays?|remains?|costs?|owns?|belongs?|needs?|wants?|fears?|makes?|holds|keeps|gets|takes|stands?|sits?|hopes?|plans?|aims?|seeks?|intends?|expects?|considers?)\\b)`);
/** And where it is told as one of two: "its Salem depot | or its Lima plant", "| or close its Lima plant". Never "a plant in May or June", "$2 billion, or $40 a share". */
const OR_ANOTHER = cased(`,? or (?=(?:its|the|an?|their|one|another|some|all|even|perhaps|maybe|possibly|[a-z]+ing|${any(...WORDS.acts)})\\b|(?!(?:${CALENDAR})\\b)\\p{Lu})|(?<=[a-z]) or (?=\\$?\\d)`);
const ORS = /\b(?:or|either)\b/i;
/** With nothing behind it that it is done to: "the plant it will close in May". */
const NO_OBJECT_THERE = /^(?:[.,;:!?]|$| (?:is|are|was|were|in|on|at|by|for|from|to|next|this|after|before|when|as|because|with|until|once|if|and|but|permanently|temporarily|early|late|later|soon|entirely|completely|today|now)\b)/i;
/** "The site", "both units": the thing has its name before. */
const NAMED_ALREADY = /^ (?:the|that|this|those|these|both|all)(?: (?:whole|entire|two|three|four))? (?:sites?|facilit(?:y|ies)|locations?|business(?:es)?|operations?|buildings?|propert(?:y|ies)|complex|factor(?:y|ies)|products?|models?|units?|lines?|company|projects?|programs?|brands?|devices?|items?|machines?)\b(?!')/i;
const ENDS_IN_A_NAME = cased('(?:^|\\s)["\']?[\\p{Lu}\\d][^\\s]*$');
/** Is this what the item's own act is done to: "will buy cement from other suppliers" is no purchase of its suppliers? `from` is where its verb ends. */
function isDoneToIt(verb, object, ctx, start, from, verbs) {
  const { item } = ctx;
  // "its heart drug Tornavil": the last two words of it, and of "a second plant" the last one
  const heads = (object.replace(/^ (?:work|construction) (?:on|of)(?= )/i, '').match(UP_TO_WHERE)?.[0] ?? '').split(/ of /i).flatMap((text) => thingsOf(text).filter(isNoFigure).slice(ENDS_IN_A_NAME.test(text) ? -2 : -1)).filter((same) => !/^(?:it|them|one|that)$/.test(same[0]));
  if (heads.length === 0) return true;
  const isAThing = DONE_TO_A_THING.has(verb.toLowerCase());
  const behind = objectBehind(ctx, from, verbs).replace(/^ to (?:\p{Lu}[\p{L}\p{N}&'._-]* ){1,5}(?=(?:its|the|an?|one|two|three|some|all|\d+)\b)/u, ' ').replace(/^ (?:work|construction) (?:on|of)(?= )/i, '');
  // "The Salem depot will close" is told of the depot
  if (NO_OBJECT_THERE.test(behind) && A_THING.test(subjectBefore(start, ctx).trim())) return isItsSubject(object, { index: start }, ctx);
  const before = item.slice(0, start).split(SENTENCE_END);
  const holds = (text, same) => cased(`(?<![\\p{L}\\p{N}])(?:${same.map((w) => escaped(w)).join('|')})`, 'i').exec(text);
  // a payment, a price or a ruling may be told in the item's other words, or elsewhere, and is only lost where the item sets it aside: "will raise its fees, not its prices", "It will not raise its prices"
  if (!isAThing) {
    const rest = item.slice(from).split(SENTENCE_END)[0];
    const denied = [...item.matchAll(each(`(?:\\b(?:not|never|no longer|den(?:y|ies|ied)|ruled out|no plans?)\\b|n't\\b)[^.;]{0,40}\\b(?:${verbs.join('|')})\\b[^.;]*`))].map((m) => m[0]);
    if (heads.some((same) => holds(behind, same))) return true;
    const [raised, own] = [heads.flat(), keyWords(behind)].map((words) => OF_MONEY.findIndex((kind) => words.some((w) => kind.has(w.toLowerCase()))));
    return !(raised >= 0 && own >= 0 && raised !== own) && !heads.some((same) => holds(rest, same) || denied.some((told) => holds(told, same)));
  }
  return heads.some((same) => {
    if (NO_OBJECT_THERE.test(behind) && holds(before.at(-1), same)) return true; // "the plant it will close"
    if (NAMED_BEFORE.test(behind) || (NAMED_ALREADY.test(behind) && !holds(behind, same))) return holds(`${before.at(-2) ?? ''} ${before.at(-1)}`, same) !== null;
    const kind = keyWords(behind.match(STANDS_FOR_IT)?.[1] ?? '');
    if (kind.some((w) => keyWords(object).includes(w)) && holds(item.slice(0, start), same)) return true;
    return [...behind.matchAll(cased(`(?<![\\p{L}\\p{N}])(?:${same.map((w) => escaped(w)).join('|')})`, 'gi'))].some((m) => !NOT_ITS_OBJECT.test(behind.slice(0, m.index).split(ONE_MORE_OBJECT).at(-1)));
  });
}
const BY_ITSELF = rx(`^${WILL_ACT}${BETWEEN} (${any('close, shut, shut down, open, reopen, start, begin, restart, resume, end, stop, finish, launch, ship, move, relocate, shift, come out, go on sale, debut, arrive')})\\b`);
const OF_THINGS = `${any(WORDS.thing, 'card, cards, letters, notices, payments, checks, refunds, production, construction, deliveries, shipments, work, flights, operations, headquarters, listing, film, films, movie, show, series, game, games, book, album, model, models, version, phone, phones, tablet, chip, chips, robot, robots, tickets, furnace, furnaces, hospital, hospitals, school, clinic, clinics, museum, park, casino, restaurant, branch, route, routes, ferry, satellite, satellites, rocket, rockets')}`;
const A_THING = rx(`(?<![\\w'&.-])(?:(?:the|its|an?|each|both|all|${CO}'s) )?(?:(?!(?:in|on|at|by|when|after|as|and|but|that|said|says)\\b)[\\w'&.-]+ ){0,5}${OF_THINGS}(?: (?:in|at|for|of|to|with|near|outside|between) [^,;]{1,40})?$`);
const A_THING_BY_NAME = cased(`(?:(?:[Tt]he|[Ii]ts|[Aa]n?|${CO}'s) (?:[\\w'&.-]+ ){0,5}${OF_THINGS}|\\p{Lu}[\\p{L}\\p{N}&'.-]*(?: [\\p{Lu}\\d][\\p{L}\\p{N}&'.-]*){0,4})$`);
const SOME_MORE = rx('\\b(?:fewer|less|more|further|additional|another|extra|cut\\w*|reduc\\w*|lay\\w* off|laid off|layoffs)\\b');
const COMPANYS_ACT = rx(`^${WILL_ACT}${BETWEEN} (${any(...WORDS.acts)})\\b${NO_ACT}`);
const BODYS_ACT = rx(`^(?:will|(?:is|are) (?:due |set |scheduled )?to|plans? to)${BETWEEN} (${any(WORDS.bodyAct)})\\b(?! (?:against|for|in favou?r|that|down|to)\\b)(?<!\\bmeet(?! (?:in|on|to|with(?! (?:[\\w-]+ )?(?:success|failure|resistance|disaster|trouble|approval|skepticism|opposition|delays|losses)\\b)|next|again|later|this|at|for|twice|early|late|\\d)\\b|[.,;!?]|$))(?![^,;]*\\bin (?:its|the|\\w+'s|(?:the )?[\\w.-]+(?: [\\w.-]+)?'s) favou?r\\b)(?![^,;]*\\b(?:(?<!\\b(?:arguments?|objections?|challenges?|cases?|suits?|lawsuits?|claims?|charges?|complaints?|appeals?|verdicts?|judgments?|rulings?|fines?|orders?|motions?|petitions?|penalt(?:y|ies)|awards?|decisions?|trial) )against|in favou?r of|down|through|fate|future|side with|sides? with)\\b)(?![^,;]* and (?:\\w+ly |then |also )?(?:side|find|block|approve|reject|fine|back|clear|throw|dismiss|order|punish|allow|ban|let|give|force|strike|uphold|overturn)\\b)`);
const A_BODY = cased(`(?:^|\\b(?:and|but|while|as|that) )(?:[\\p{L}._'-]+ ){0,2}(?:regulators|lawmakers|commissioners|senators)$|(?:^|\\b(?:[Tt]he|[Aa]n?|[Ii]ts|\\p{Lu}[\\p{L}._'-]*) (?:[\\p{L}._'-]+ ){0,4})(?:${any(WORDS.body)}|${any(...listOf(WORDS.body).map((b) => b.replace(/\b./g, (c) => c.toUpperCase())))})(?: (?:of|on|for) (?:the )?[\\p{L}._'-]+(?: \\p{Lu}[\\p{L}._'-]*)*)?$|(?:^|\\s)(?:[Tt]he )?\\p{Lu}{2,6}$`);
const A_MAKER = rx(`\\bthe (?:[\\w.'-]+ ){0,3}${any(WORDS.maker)} ${any(WORDS.say)}\\b`);
/** A company's own forecast, moved or kept: "cut its full-year sales forecast", and set beside what was expected: "its forecast came in below estimates". */
const FORECAST_MOVED = rx(`\\b(?:(?<=\\b(?:led|prompted|caused|forced|pushed|drove|allowed|helped) ${OWN} to )(?:lower|raise|lift|trim|reduce|slash|narrow|widen|withdraw|pull|scrap|suspend|update|revise)|cut|cuts|cutting|lowered|lowers|lowering|raised|raises|raising|lifted|lifts|lifting|trimmed|trims|reduced|reduces|slashed|boosted|increased|narrowed|widened|withdrew|withdraws|withdrawn|pulled|scrapped|suspended|dropped|kept|keeps|held|maintained|reaffirmed|reiterated|repeated|confirmed|backed|left|updated|revised|changed|gave|gives|issued|issues|set|sets|published|stuck to|sticks to|sticking to|stood by|stands by|standing by|(?:did not|didn't|has not|does not|declined to|refused to) (?:give|provide|offer|issue|update|change|repeat|publish|share))(?: \\w+ly)?(?: (?:its|the|a|an|no|any|${CO}'s|the company's)(?: own)?)?(?: [\\w-]+){0,4} ${any(WORDS.outlook)}$`);
const OWN_FORECAST = rx(`\\b(?:its|${CO}'s|the company's)(?: [\\w-]+){0,4} ${any(WORDS.outlook)}$`);
const AN_OUTLOOK_WORD = rx(`^${any(WORDS.outlook)}$`);
/** "… of $16 billion for the year came in below estimates" (set aside), "… is below the one it gave in July". */
const BESIDE_ANOTHER = /^(?: of \$?\d[\d.,]*%?(?: (?:million|billion|trillion))?(?: a share)?)?(?: for [\w' -]{1,30}?)?(?:(?: \w+){0,3} setaside\b| (?:is|was|came in|stands|stood) (?:above|below|higher than|lower than|up from|down from|unchanged from|in line with|the same as) (?:the one|its|that|what|last|an? (?:earlier|previous|prior)|the (?:earlier|previous|prior|last)|\$?\d))/i;
/** "is making", "has been making": what the company is at, and what follows it. */
const IS_AT_IT = each(`(?:(?<!\\b(?:of|at|for|from|with|to|by|about|on|in|like|than|against|near|and|or) )\\b${COMPANY}|${PRONOUN}) ${FACT_ADVERBS}(?:is|has been) ${FACT_ADVERBS}(\\w+ing)\\b([^,;]*)`);
const ACTS_BY_ING = [...new Set(WORDS.acts.flatMap((kind) => listOf(kind)))].map((v) => [v, rx(`^${ingOf(v)}$`)]);
const ACTS = wordsOf(...WORDS.acts);
const actOfIng = (ing) => ACTS_BY_ING.find(([, form]) => form.test(ing))?.[0];
/** "is cutting its sales forecast", "is spending more on data centers": plain, though a "will" with the same words behind it is asked about more. */
const OWN_OUTLOOK_MOVES = rx(`^ (?:(?:its|the|a|an) )?(?:[\\w-]+ ){0,4}${any(WORDS.outlook)}\\b|^ (?:more|less) (?:on|for) `);
const IS_DOING = each('\\b(?:is|are) (?:(?:also|now|still|already) )*(\\w+ing)\\b|\\b(?:(?:(?:has|have|had) )?(?:decided|agreed|voted|pledged|promised) to|setaside) (\\w+)\\b');
const ITS_BOARD = rx(`(?:^|\\b(?:and|but|that|said|says|while) )(?:its|the|${CO}'s|the company's) board(?: of directors)?$`);
const FOR_THE_COMPANY = rx(`^ (?:for|on|of) ${COMPANY}\\b`);
const NAMES_THE_COMPANY = rx(`\\b${COMPANY}\\b`);
const SOMEONE_ELSE = rx(`\\b(?:${any(WORDS.crowd)}|analyst|broker|brokerage)\\b`);

/** Words for the same thing: an item's "eliminate 900 positions" prints "cut 900 jobs". */
const SAME_THING = ['jet, jets, plane, planes, aircraft', 'flights, flying', 'loan, loans, debt, notes, bonds, borrowings', 'jobs, positions, roles, workers, staff, employees, people, workforce, headcount, personnel, salespeople', 'plant, factory, site, facility, mill', 'store, shop, location, outlet', 'unit, business, division, arm, brand, company, firm, maker',
  'ruling, ruled, verdict, decision, judgment, order', 'suit, lawsuit, case, claims, complaint', 'chief, ceo, cfo, coo, head, president', 'executive, officer, ceo, cfo, coo, president', 'finance, financial, cfo', 'pay, wages, salary, salaries', 'output, production', 'europe, eu, european', 'u.s, u.s., us, america, american'].map((l) => [...new Set(listOf(l).flatMap((w) => (/[a-z]{2}(?<!s)s$/.test(w) ? [w, w.slice(0, -1)] : [w])))]);
/** The one form that "cutting", "cuts" and "cut" share. */
const IRREGULAR = Object.freeze({ sold: 'sell', bought: 'buy', built: 'build', rebuilt: 'rebuild', withdrawn: 'withdraw', withdrew: 'withdraw', spun: 'spin', torn: 'tear', tore: 'tear', lent: 'lend', overseen: 'oversee', flown: 'fly', dug: 'dig', repaid: 'repay', left: 'leave', paid: 'pay', made: 'make', sent: 'send', took: 'take', taken: 'take', brought: 'bring', gave: 'give', given: 'give', ran: 'run', fell: 'fall', fallen: 'fall', rose: 'rise', risen: 'rise', shrank: 'shrink', shrunk: 'shrink', grew: 'grow', grown: 'grow', lost: 'lose', kept: 'keep', began: 'begin', begun: 'begin', laid: 'lay', spent: 'spend', won: 'win', sank: 'sink', sunk: 'sink', slid: 'slide', held: 'hold' });
const stemOf = (word) => {
  const w = word.toLowerCase().replace(/(?:'s|[.'_-])+$/, '');
  return (IRREGULAR[w] ?? w).replace(/(?<=\w{2})ie[ds]$/, 'y').replace(/(?<=[aeiouy]\w{0,3})(?:ing|(?<!e)ed)$|(?<=\w{3})es$|(?<=\w{2}[^s])s$/, '').replace(/([^aeioul])\1$|(?<=\w{2}[aeiou])(l)l$/, '$1$2').replace(/(?<=\w{2})e$/, '');
};
const stemsOf = (...lists) => new Set(listOf(...lists).filter((w) => !w.includes(' ')).map(stemOf));
/** "300 workers will be hired", "the mill is to be torn down": an act of the closed list, told of what it is done to. */
const IS_DONE_TO_IT = rx(`^${WILL_ACT}${BETWEEN} be ([a-z-]+)( (?:off|down|out|back|up|over))?\\b`);
const ACT_BY_STEM = new Map(listOf(...WORDS.acts).filter((verb) => /^[a-z-]+(?: (?:off|down|out|back|up|over))?$/.test(verb)).reverse().map((verb) => { const [first, small] = verb.split(' '); return [[stemOf(first), small].filter(Boolean).join(' '), verb]; }));
/** A piece that is only a thing: "the Salem depot", "two plants in Ohio". */
const STARTS_ON_A_THING = rx(`^(?:and )?(?:the|its|an?|both|some|all|one|${A_NUMBER}|\\d[\\d,.]*) (?:[\\w'&.-]+ ){0,6}[\\w'-]+$`);
const A_THING_BEHIND = rx(`^and (?:(?:the|its) |(?:[\\w'-]+ ){1,2}${any(WORDS.thing)} )`);
const TELLS_A_VERB = rx(`\\b(?:${any(WORDS.modal, WORDS.past, WORDS.either, WORDS.say, WORDS.expect)}|is|are|was|were|has|have|had|does|do|did|to|\\w+(?<!e)ed)\\b`);
/** "The Salem depot and the Lima plant", "two depots and a mill": each of them has to be the item's, so it is asked as the company's own act. */
const TWO_THINGS = rx(` and (?:the|its|an?|one|${A_NUMBER}|\\$?\\d[\\d,.]*) |(?<=\\b${any(WORDS.thing)}) and (?=(?:[\\w'-]+ ){1,2}${any(WORDS.thing)}(?![\\w-]))`);
/** "The Lima and Salem plants", "its parking and baggage fees": two things under one noun. */
const UNDER_ONE_NOUN = rx(`^((?:(?:the|its|their|all|some) )*)((?:[\\w'-]+, )*)([\\w'-]+),? and ((?!(?:the|its|an?|one|${A_NUMBER}|\\d[\\d,.]*) )[\\w'-]+) ([a-z-]*[a-rt-z]s)$`);
const IS_A_THING = rx(`^${any(WORDS.thing)}$`);
/** The things a phrase tells of, each to be asked by itself. What the item joins in the same words is one. */
function thingsTold(phrase, item) {
  const both = phrase.trim().replace(/^both /i, '');
  const m = both.match(UNDER_ONE_NOUN);
  if (!m) return TWO_THINGS.test(both) ? both.split(/,? and |, /) : [phrase];
  const [, article, listed, first, second, noun] = m;
  if (rx(`(?<![\\w'-])${escaped(`${first} and ${second} ${noun}`)}(?![\\w'-])`).test(item)) return [phrase];
  // "its pump and valve units": a pump is a thing of its own, a parking is not
  return [...listOf(listed.replace(/, $/, '')).filter(Boolean), first, second].map((w) => `${article}${w}${w !== second && (IS_A_THING.test(w) || /[a-rt-z]s$/i.test(w)) ? '' : ` ${noun}`}`);
}
/** What such an act is done to: things, people and papers, and no figure of the business, no "it" and no crowd that acts of itself. */
const DONE_TO = rx(`^(?:[\\w'&.-]+ ){0,9}(?!(?:${any(WORDS.figure, 'price, it, they, them, this, that, these, those, he, she, we, you, one, some, many, most, others, everyone, everybody, nobody, nothing, everything, all, both')})\\b)[a-z][\\w'-]*(?: (?:in|at|for|of|to|with|near|outside|between|on) [^,;]{1,40})?$`);
const actDone = (told) => { const m = told.match(IS_DONE_TO_IT); const verb = m && /(?:ed|t|n|d|g|m)$/.test(m[1]) && ACT_BY_STEM.get(`${stemOf(m[1])}${m[2]?.toLowerCase() ?? ''}`); return verb ? [m[0], verb] : null; };
/** Words that share a kind: acts of one kind, words for the same thing, a way up, a way down. */
const KINDS = [...WORDS.acts.map((l) => stemsOf(l)), ...SAME_THING.map((l) => stemsOf(l.join(', '))), stemsOf('join, add, include'), stemsOf('base, headquarter, headquarters'), stemsOf('call, name, rename, know'), stemsOf('cleanup, clean-up, clean'),
  stemsOf('fall, drop, slide, sink, slip, tumble, plunge, decline, dip, shrink, weaken, soften, lower, narrow, slow, worsen'), stemsOf('rise, climb, jump, grow, increase, widen, recover, rebound, improve, gain, strengthen')];
/** An act as its stem, with its small word: "tears down", "torn down" and "tear down" are one. */
const SMALL_WORD = '(?: (?:off|down|out|back|up|over|go)\\b)?';
const stemOfAct = (verb) => { const [first, ...small] = verb.split(' '); return [stemOf(first), ...small].join(' ').toLowerCase(); };
const actsOf = (...lists) => new Set(listOf(...lists).map(stemOfAct));
/** A word as its stem and its kinds, so that two words can be held against each other. */
const kindsOf = (word) => { const stem = stemOf(word); return [stem, ...KINDS.flatMap((kind, i) => (kind.has(stem) ? [i] : []))]; };
/** Those of whom a set thing is told, by their other words: "shareholders" for "holders", "the project" for "the work". It prints nothing by itself. */
const SAME_ONE = ['holders, shareholders, stockholders, investors', 'owners, customers, consumers, users, drivers, buyers, patients, passengers', 'lenders, creditors, bondholders, noteholders, banks', 'homes, households, customers, families, residents, bills, users',
  'work, job, project, construction, building, build, repairs, cleanup, clean, rebuilding, upgrade, expansion, fix', 'contract, agreement, deal, lease, pact, accord, license, permit', 'expire, end, mature, lapse', 'get, receive, give, offer, collect, refund'].map((l) => stemsOf(l));
const onesOf = (word) => [...kindsOf(word), ...SAME_ONE.flatMap((ones, i) => (ones.has(stemOf(word)) ? [`one ${i}`] : []))];
/** The words of a text that name something: no small word, no adverb. */
const SAYS_LITTLE = new Set([...[...SMALL_WORDS].filter((w) => !/^(?:cuts?|shares|stock|looks?)$/.test(w)), ...wordsOf('they, them, their, he, she, him, his, her, each, we, our, you, your, there, here, be, been, being, own, all, some, any, more, less, much, many, other, others, new, very, just, per, such, out, back, away, again, setaside, of, about, between, during, within, against, through, near, around, across, among, amid, once, both, instead, combined, merged', WORDS.period, 'day, days')]);
const keyWords = (text) => (text.replace(/_/g, '.').match(/[\p{L}\p{N}][\p{L}\p{N}&'._-]*/gu) ?? []).map((w) => w.toLowerCase().replace(/(?:'s|[.'_-])+$/, '')).filter((w) => w !== '' && !SAYS_LITTLE.has(w) && !/(?<!supp|rep|app|fami|assemb|ita|ju|f)ly$/.test(w));
/** Where a sentence of the item ends: never behind "Inc.", "Mr." or an initial. */
const SENTENCE_END = cased(`(?<!\\b(?:${LEGAL_WORD}|Bros|Mr|Mrs|Ms|Dr|St|No|vs|\\p{Lu}))[.;!?]+["')]*(?: |$)`);
/** The same, and the halves of a word with a hyphen: "a 220-bed hospital" prints its 220 beds, and "fifth-wheel trailers" the fifth wheel; "at no cost" is "for free", and what "runs until June" expires then. */
const wordsAndCounts = (text) => [...keyWords(text), ...(/\b(?:free|no (?:extra |added )?(?:cost|charge)|without charge)\b/i.test(text) ? ['free', 'cost', 'charge'] : []), ...(/\bruns? (?:out|until|through)\b/i.test(text) ? ['expire'] : []), ...keyWords((text.match(/[\p{L}\d.,]+(?:-\p{L}+)+/gu) ?? []).join(' ').replace(/-/g, ' '))];
const IN_THE_PAST = wordsOf(WORDS.past);
/** The sentences of an item, each as the kinds of its words, and of those not told in the past. */
const sentencesOf = (item) => item.split(SENTENCE_END).filter(Boolean).map((text) => {
  const words = wordsAndCounts(text);
  return { text, holds: new Set(words.flatMap(kindsOf)), ahead: new Set(words.filter((w) => !/(?<!e)ed$/.test(w) && !IN_THE_PAST.has(w)).flatMap(kindsOf)) };
});
const standsIn = (word) => ({ holds }) => kindsOf(word).some((k) => holds.has(k));
const standsAhead = (word) => ({ ahead }) => kindsOf(word).some((k) => ahead.has(k));

const COMES_OF_IT = stemsOf(WORDS.comesOfIt);
const A_MOVE_OF_IT = stemsOf(WORDS.move);

/** Verbs that only handle what a business has: "use the cash", "report its sales". */
const HANDLES_IT = stemsOf('use, pay, repay, return, spend, invest, raise, borrow, report, publish, give, hold, share, pass');
const NO_OBJECT = /^\S+(?:$|[.,;!?]| (?:by|in|to|again|further|on|for|\d|after|as|with|under|over|from|back|hard|behind|short|apart|away|off|out)\b)/i;
const A_RESULT = rx(`\\b(?:${RESULTS}|(?:cash|money|savings|returns|millions|billions|bottom line|standing|fortunes)\\b)`);
/** "Leaving dealers short", "making it stronger", "driving buyers away", "pushing up costs": the state something is left in, or where it is sent. */
const LEFT_SO = /^(?:(?:leav|putt?|mak|giv|sett?)(?:e|es|s|ing)? (?:it|THECO|the company|dealers|holders|investors|buyers|customers) (?:weaker|stronger|exposed|behind|ahead|short|smaller|leaner|vulnerable|better|worse|room|up|back|an edge|a (?:boost|lift|chance|shot))|(?:push|send|driv)(?:e|ing)? (?:(?:up|down|its|the|more) )*(?:shares|stock|sales|orders|profits?|prices|costs|margins|revenue|demand|earnings|it|dealers|buyers|customers|investors))\b/i;
/** A tail that has someone or something of its own: "its customers leave", "dealers walk away", "the depot too". Never "which makes crackers". */
const OF_ITS_OWN = /^(?!which\b)(?:(?:and|then|but|or|so) )*(?:(?:its|the|their|an?|some|many|most|other|all)\b|\w+(?<![su])s\b)/i;
/**
 * Does the item print this too, in its own words or in others of their kind: one of its sentences holds the last thing it names
 * and half of all it names (more than half when it has a subject of its own: "its customers leave")? What the clause before it
 * names already proves nothing: "will close its plant" does not print "and drop its valve line". An aim or a result has to stand
 * there as one still to come (`ahead`): "a tax gain lifted profit" prints no "to lift profit".
 */
function printsToo(tail, sentences, before, ahead) {
  const words = [...new Set(keyWords(tail.replace(LEADS_ON, '').split(/[,;]/)[0].replace(/ (?:for free|free of charge|at no (?:extra )?(?:cost|charge)|without charge)\b/i, '')))];
  const named = new Set(keyWords(before).flatMap(kindsOf));
  const last = words.findLast((w) => !kindsOf(w).some((k) => named.has(k)));
  if (last === undefined) return true;
  const enough = words.length + (OF_ITS_OWN.test(tail) ? 1 : 0);
  // one word alone has to be the same one: "and leave" is not printed by "stop using"
  return sentences.some((s) => (words.length === 1 ? s.holds.has(stemOf(last)) : standsIn(last)(s)) && (!ahead || standsAhead(words[0])(s)) && words.filter((w) => standsIn(w)(s)).length * 2 >= enough);
}
const LEADS_ON = /^(?:(?:and|then|but|or|to|also|so|which|who|thus|thereby|still|even|further|never|not|(?!(?:supp|app|rep)ly\b)[a-z]+ly)\b,? ?)+/i;
/** A verb that can only tell what is so or was so; and one that may be no verb at all: "battered dealers", "lost ground". */
const IS_SO = rx(`^(?:is|are|was|were|has|have|had|does|did|says?|said|${any(WORDS.modal)})\\b`);
const WAS_DONE = rx(`^(?!(?:shed|shred|wed|embed)\\b)(?:[a-z]+(?<!e)ed(?! [\\w'-]+(?<![su'])s (?!(?:in|at|to|of|for|on|by|from|with|that|and|after|before|last|this|there|during|across|under|over|as|because|it)\\b)[a-z])|agreed|${any(WORDS.past)})\\b(?! [\\w'-]+ ${sOf(WORDS.goesOn, WORDS.move, WORDS.result, WORDS.comesOfIt)}\\b)`);
/** Whoever a tail is told of starts so: "its", "the", "300", a name, a plural, "demand". A bare verb is nobody: "boost its battered margins". */
const TELLS_OF = cased(`^(?:(?:its|the|their|an?|some|many|most|more|other|all|both|no|one|another|each|every|several|few|two|three|four|five|about|nearly|this|that|these|those|it|they|there|nobody|demand|output|production|profit|revenue|growth|income|management|trade|traffic|work|staff)\\b|\\d|\\p{Lu}|[a-z][\\w'-]*(?<![su])s\\b)`);
const ARTICLE = /^(?:its|the|their|an?|no|every|his|her|any|what)$/i;
const DETERMINER = /^(?:its|the|their|an?|no|every|his|her|any|what|some|many|most|more|other|all|both|one|another|each|several|few|this|that|these|those)$/i;
const PREPOSITION = /^(?:in|at|of|from|for|near|across|around|on|by|with|to|outside|inside|under|over|behind)$/i;
/** What stands beside a verb and says nothing of whose it is: "dealers there", "rivals already", "farms quickly". */
const AN_ADVERB = /^(?:there|here|also|already|now|still|since|then|just|later|too|soon|again|once|not|[a-z]+ly)$/i;
/** A plural is a whole name, and its verb comes next, unless one of these goes on with it: "the bakery workers union", "Orrin Mills Inc". */
const BEHIND_A_PLURAL = cased('^(?:union|group|board|council|agency|unit|arm|team|court|committee|association|chief|maker|department|division|office|business|firm|company|giant|seller|retailer|supplier|site|plant|deal|talks|staff|leaders?|officials?|members?|\\p{Lu}.*)$');
/** And what is no part of a name: the verb of what comes ("stays squeezed", "emerges strengthened"), or the start of something else. */
const NO_NAME = rx(`^(?:who|whose|whom|which|that|what|it|they|than|as|where|when|while|if|because|${sOf(WORDS.goesOn, WORDS.move, WORDS.result, WORDS.comesOfIt)})$`);
/**
 * Told in the past, as someone's word or as what is so today: a fact of its own beside the act, and no part of what is still to
 * come. It is the tail's own verb that says so, at its start ("and has told dealers") or behind the one it is told of ("the
 * union has sued"), and no other word of it: "boost its battered margins", "its margins stay squeezed", "rivals gain lost
 * ground" and "hand rivals the orders it had" are told as to come.
 */
function toldAsDone(tail) {
  const told = tail.replace(LEADS_ON, '');
  if (IS_SO.test(told) || WAS_DONE.test(told)) return true;
  if (!TELLS_OF.test(told)) return false;
  const words = told.split(' ');
  for (let i = 1; i < Math.min(words.length, 7); i += 1) {
    const [word, rest] = [words[i], words.slice(i).join(' ')];
    const before = words.slice(0, i).findLast((w) => !AN_ADVERB.test(w)) ?? '';
    const opened = ARTICLE.test(before) || PREPOSITION.test(before); // "its battered", "in battered": no verb stands here
    if (IS_SO.test(rest) || (!opened && WAS_DONE.test(rest))) return true;
    if (opened || PREPOSITION.test(word) || AN_ADVERB.test(word)) continue;
    if (NO_NAME.test(word) || DETERMINER.test(word) || (/(?<![su'])s$/.test(before) && !BEHIND_A_PLURAL.test(word))) return false;
  }
  return false;
}
/**
 * WHAT HANGS ON A CLAUSE THAT IS EXCUSED, with no "will" of its own: "… and save millions", "… and customers flee", "…, freeing
 * cash". It passes when the item prints it too, and a result of the business passes only inside a company's own word besides.
 * `before` is that clause.
 */
function hangsLoose(tail, before, { sentences }, said) {
  const told = tail.replace(LEADS_ON, '');
  const verb = stemOf(told.match(/^[\w'-]+/)?.[0] ?? '');
  const isAResult = COMES_OF_IT.has(verb) || (A_MOVE_OF_IT.has(verb) && NO_OBJECT.test(told)) || (A_RESULT.test(told.split(/[,;]/)[0]) && !HANDLES_IT.has(verb)) || LEFT_SO.test(told);
  return (isAResult && !said) || !printsToo(tail, sentences, before, isAResult);
}
/** The same of an aim, "to save $40 million a year": printed, it is a fact. */
const aimsLoose = (tail, before, { sentences }) => {
  const told = tail.replace(LEADS_ON, '');
  return (COMES_OF_IT.has(stemOf(told.match(/^[\w'-]+/)?.[0] ?? '')) && !/^help\b/i.test(told) || A_RESULT.test(told.split(/[,;]| (?:and|by|in|at|for) /)[0]) && !HANDLES_IT.has(stemOf(told.split(' ')[0]))) && !printsToo(tail, sentences, before, true);
};
/** "… and margins benefit", "; profit suffers": a result of the business as the one that does something, now and not in the past. A cause or a condition is none: "as orders fall", "if orders fall". */
const A_RESULT_NOW = rx(`^(?:(?:and|but|so) )?(?!(?:as|while|if|unless|until|when|where|after|before|because|since|although|though|on|in|by|for|with|at|from|to|of) )(?:(?:its|the|their|${CO}'s) )?(?:[\\w-]+ )?${RESULTS} (?!.*\\b(?:\\w+ed|${any(WORDS.past, WORDS.either)})\\b)`);
/** "… as orders collapse", "… while sales sink": a result of the business that goes on beside what is still to come. */
const GOES_ON_BESIDE = rx(`^(?:as|while|when|once|after|before|because|since|until|with|amid) (?:(?:its|the|their|${CO}'s|the company's) )?(?:[\\w-]+ )?${RESULTS} (?:(?:still|also|now|only|[a-z]+ly) )*(?:${any(WORDS.move, WORDS.result, WORDS.comesOfIt)}|${sOf(WORDS.move, WORDS.result, WORDS.comesOfIt)})\\b`);
/** Where a second verb, an aim or a result stands behind the verb of an act and what it is done to. */
const HANGS_ON = cased(` (?:and|then|but|or) (?=\\S)| to (?=[a-z])| (?<!\\b(?:its|the|an?|their|his|her|some|all|both|two|three|four|five|six|\\d[\\d,]*) )(?=${ingOf(WORDS.comesOfIt)}\\b)| (?:that|which) (?=${sOf(WORDS.comesOfIt)}\\b)| (?=at an? (?:[\\w-]+ )?(?:premium|discount|loss|profit|bargain)\\b)`, 'g');
const JOINS_ON = /^(?:and|then|but|or) /;
/** What hangs on an act inside its own part of the sentence. */
function tailsLoose(verb, object, ctx, said) {
  const cuts = [...object.matchAll(HANGS_ON)].map((m) => m.index);
  return cuts.some((at, i) => {
    const before = `${verb}${object.slice(0, at)}`;
    const upTo = (next) => object.slice(at, next).trim();
    if (/^ to /.test(object.slice(at))) return aimsLoose(upTo(cuts[i + 1]), before, ctx);
    // a second act goes on to the next "and": "and send builders to rivals"
    const tail = upTo(JOINS_ON.test(object.slice(at + 1)) ? cuts.slice(i + 1).find((next) => JOINS_ON.test(object.slice(next + 1))) : cuts[i + 1]);
    return !toldAsDone(tail) && hangsLoose(tail, before, ctx, said);
  });
}
/** A later part that only goes on: ", freeing cash", ", and lose customers"; never ", including two in Ohio". */
const GOES_ON_WITH_IT = /^(?:(?:and|thus|thereby|further|also|even|then|but|[a-z]+ly) )*(?!(?:including|excluding|according|following|starting|beginning|citing|pending|regarding|concerning|barring|saying|warning|cautioning|noting|explaining|blaming|reflecting|depending|considering|nothing|everything|something|anything|morning|evening|spring|during|adding (?:that|it))\b)\w+ing\b/i;

/** The words that name what an act is done to, each with the words for the same thing; small words and what stands after a comma name nothing. */
const thingsOf = (object) => (object.replace(/_/g, '.').split(/[,;]/)[0].match(/[\p{L}\p{N}][\p{L}\p{N}&'._-]*/gu) ?? []).map((w) => w.toLowerCase().replace(/[.']+$|'s$/g, ''))
  .filter((w) => !SMALL_WORDS.has(w) && !A_TIME.has(w) && w !== ASIDE.trim()).map((w) => w.replace(/(?<=\w{3})s$/, ''))
  .map((w) => SAME_THING.find((l) => l.some((x) => x.replace(/s$/, '') === w)) ?? [w]);
/** What only says when, or that it is a new one: "next year" is no thing an act is done to. */
const A_TIME = wordsOf(WORDS.period, 'new, next, last, this, coming, day, days, today, january, february, march, april, june, july, august, september, october, november, december, monday, tuesday, wednesday, thursday, friday, saturday, sunday');
/** Where a clause of the item starts. "That", "whether" and "if" start none: what stands before them governs. */
const NEW_CLAUSE = new RegExp(`[,:] | (?:and|but|so|because|since|as(?! ${AS_A_JOB})|while|after|before|when|although|though|yet|which|who) `);
/** What an item sets beside a name between two commas: "X, a supplier of Y, will close", "X, which buys from Y, said". */
const SET_BESIDE = cased(`, (?!(?:and|but|so|or|yet|then|it|he|she|they|we)\\b|[Tt]he company\\b|${CO}|\\p{Lu})([^,;:]{1,90}),(?= |$)`, 'g');
/** What turns an act around: "will not close", "denied a report that it plans to close", "put off its plans to", "voted down a plan to". */
const TURNED = /\b(?:not|never|no longer|nor|neither|den(?:y|ies|ied)|rul(?:e|es|ed) out|(?:refus|declin|fail)(?:e|es|ed)? to|yet to|unable to|no (?:\w+ )?(?:plans?|intention|intent|desire|wish|need|reason)(?= (?:to|of|for)\b)|no interest in|no decision|instead of|rather than|short of|far from|in no (?:hurry|rush|position)|(?:(?:reject|dismiss|scrap|abandon|cancel|shelv|drop|halt|revers|withdr|block|paus|delay|postpon|suspend|veto|kill|nix|oppos|fight|fought|freez|froz|defer|resist|stopp)\w*|(?:call|put|laugh|brush|back|hold|held|fought)\w* (?:off|aside|on hold)|(?:walk|back|pull|turn|vot|scal)\w* (?:back|away|out|down|against)(?: from| of| on)?|threw out|rethink\w*|rethought|reconsider\w*|pull(?:s|ed|ing)?|g[ia]v(?:e|es|ing) up(?: on)?|ditch\w*|bl(?:ew|ow\w*) up) (?:[\w'-]+ ){0,3}(?:plans?|ideas?|proposals?|bids?|talks?|deals?|offers?|efforts?|moves?|decisions?|agreements?|reports?|rumou?rs?|claims?|suggestions?|speculation|stor(?:y|ies)|closing|closure))\b|n't\b/i;
/** What makes it no plan but a guess, a rumor or an old plan: "is unlikely to", "whether it will", "dealers predicted that", "once planned to". */
const DOUBTED = /(?<!\b(?:confirm\w*|in (?:an?|the|its)) (?:[\w-]+ )?)\b(?:reports?|claims?|talk|ideas?|notion|theory|view|belief|assumption|stor(?:y|ies)|suggestions?|chatter|gossip|word) that\b|(?<!\b(?:THECO|the company|it)(?: (?:also|has|had))? )\b(?:warn|claim|alleg|insist|argu|suggest)(?:s|ed|es|e|ing)?\b|\bunder pressure\b|\b(?:whether|if|unless|unlikely|likely|reluctant|hesitant|unwilling|unclear|uncertain|too (?:early|soon)|may|might|could|reportedly|allegedly|supposedly|apparently|perhaps|maybe|possibly|probably|presumably|(?:predict|forecast|fear|speculat|suspect|guess|doubt|believ|think|assum|rumou?r|imagin|hint|wonder|threaten)\w*|bets?|thought|(?:is|are|was|were|be|been) (?:\w+ )?(?:expected|said|reported|believed|tipped|seen|projected)|(?:[a-z]+(?:ers|ors)|analysts|economists|critics|experts|many|some|others|most|they|everyone) (?:\w+ )?expect(?:s|ed)?|(?:once|originally|initially|formerly|at first) (?:\w+ )?(?:planned|hoped|agreed|intended|meant|wanted|aimed|said|vowed)|had (?:\w+ )?(?:planned|hoped|intended|meant|wanted|aimed)|(?:is|are|was|were|came) close to)\b/i;
/** Right before the act's "to": it is asked for, free to or only looked at. "Needs approval to close", "is studying a plan to close". */
const ONLY_ALLOWED = /\b(?:(?:needs?|needed|needing|seeks?|seeking|sought|await(?:s|ed|ing)?|wait(?:s|ed|ing)? for|lacks?|lacked|without|requires?|requested|(?:ask|appl)(?:s|y|ed|ied|ing|ying|ies) for) (?:[\w'-]+ ){0,3}(?:permission|permits?|approval|clearance|consent|licen[cs]es?|authority|go-ahead|green light) to|(?:rights?|option|chance|freedom|free|eligible|invited|pressure|calls?|requests?|proposals?|ideas?) to|(?:stud(?:y|ies|ied|ying)|review(?:s|ed|ing)?|examin(?:e|es|ed|ing)|evaluat(?:e|es|ed|ing)|assess(?:es|ed|ing)?|debat(?:e|es|ed|ing)|draft(?:s|ed|ing)?|float(?:s|ed|ing)?|pitch(?:es|ed|ing)?|working on) (?:[\w'-]+ ){0,3}(?:plans?|options?|ways?|proposals?|ideas?) to)(?: [\w'-]+){0,4}$/i;
/** The words that hand a whole clause on, with "that" or without: "denied it will", "dealers fear X will", "said it will". */
const HANDS_ON = rx(`\\b(?:that|whether|if|unless|say|confirm(?:s|ed)?|den(?:y|ies|ied)|${any(WORDS.say)}|(?<!\\b(?:its|the|a|an|their|his|her|new|sales|profit|earnings|annual|full-year) )(?:(?:predict|forecast|fear|speculat|suspect|guess|doubt|believ|think|assum|rumou?r|imagin|hint|wonder|claim|hope|warn|alleg|insist|argu|suggest)\\w*|bets?|betting|thought|expect(?:s|ed)?|estimat(?:e|es|ed)|project(?:s|ed)|anticipat(?:e|es|ed)|confident|optimistic|sure|certain|reckons?|sees))$`);
/** An opener that ends in such a word and hands nothing on: "To ease investor fears X will", "After months of speculation X will", "As many had expected X will". Never "with orders down a dealer fears X will". */
const AN_OPENER = /^(?:(?:to|after|amid|despite|with|without|under|in|on|for|since|following|before|during|until|given|because of|\w+ing) (?:(?!(?:an?|one|the|each|every) [\w-]+ \w+$)[\w'-]+ ){0,5}(?:fears|doubts|rumou?rs|speculation|guesses|bets|hopes|claims|forecasts?|expectations)|as (?:(?:[\w-]+ ){0,2}(?:had |have |has )?(?:been )?)?\w+)$/i;
/** A guess set beside the act: "…, a rival claimed", "X, analysts predict, will". Never "…, a move analysts had expected". */
const A_GUESS_BESIDE = /^(?!(?:as|which|something|what|one) |(?:the|an?|its) (?:[\w-]+ )?(?:move|step|cut|closing|closure|decision|sale|deal|plan|change|shift|purchase|merger|recall|date|cost|price)\b)(?![^,]*\bhad\b)(?:[\w'.-]+ ){1,5}(?:predict|claim|fear|guess|speculat|suspect|believ|think|thought|bet|expect|estimat|reckon)(?:e|s|ed|es)?$/i;
/**
 * Whose word an item's "will" is. Who may tell what is set is a closed list: the company, whoever speaks for it, its papers, an
 * official body, and another company by its name. Everyone else is an outsider ("sources", "Reuters", "a town councilor", "one of
 * them"), and so is an official who is "familiar with the plans". An outsider's "will" is no settled one, unless the sentence tells
 * an outsider's word too.
 */
const TELLS_WHAT_IS_SET = rx(`\\b(?:${CO}|it|its|he|she|they|compan(?:y|ies)|${any(WORDS.maker, WORDS.body)}|(?:buyer|seller|acquirer|parent|unit|subsidiary|supplier|utility|brand|index provider)|spokes(?:man|woman|person|people|men|women)|executives?|management|officers?|chief|president|chair(?:man|woman|person)?|founder|directors?|board|filings?|statement|release|notice|letter|announcement|papers|documents|records|prospectus|proxy|website|officials?|authorit(?:y|ies)|police|regulators?|department|ministry|office|city|county|state|government|bureau|administration|prosecutors?|index|exchange)\\b`);
const AN_OUTSIDER = rx(`\\b(?:familiar with|briefed|knowledge|who knows?|knows? (?:of|about|the)|close to|seen by|obtained by|reviewed by|viewed by|leaked|unnamed|anonymous|former|ex-\\w+|lobby|activist|short[- ]seller|${any('study, survey, article, rumor, rumour, source, insider, person, people, union, worker, workers, employee, employees, analyst, analysts, economist, economists, strategist, strategists, broker, brokers, brokerage, brokerages, dealer, dealers, trader, traders, investor, investors, holder, holders, rival, rivals, competitor, competitors, expert, experts, critic, critics, observer, observers, customer, customers, suppliers, retailers, builders, farmers, residents, neighbor, neighbors, newspaper, newspapers, paper, press, media, magazine, blog, blogger, bloggers, newsletter, memo, station, channel, outlet, columnist, commentator, consultancy, consultant, consultants, consulting, tracker, nonprofit, charity, think tank, weekly, tabloid, podcast, pundit, professor, academic, academics, researcher, researchers, historian, author, forecaster, pollster, whistleblower, activists, advocates, protesters, shopper, shoppers')}|sources|insiders|persons|unions|(?<!\\b(?:annual|quarterly|earnings|company|its|own|jobs|government|\\w+'s) )reports?)\\b`);
const AN_OUTLET = cased(`(?:^|\\s)(?:Reuters|Bloomberg|CNBC|CNN|Axios|Politico|Nikkei|Barron's|Forbes|Fortune|Semafor|TechCrunch|AP|AFP|BBC|NBC|ABC|CBS|NPR|WSJ|FT|(?:[Tt]he )?(?:\\p{Lu}[\\p{L}.'-]* ){0,4}(?:Times|Journal|Post|News|Herald|Tribune|Chronicle|Gazette|Globe|Star|Register|Observer|Press|Daily|Weekly|Magazine|Review|Examiner|Dispatch|Sentinel|Courier|Telegraph|Guardian|Independent|Record|Information|Verge|Economist|Mail|World|Sun|Today|Insider|Newswires?|TV|Radio))$`);
const SAID_SO = '(?:said|says|say|told|wrote|writes?|reported|reports?|added|adds?|showed|shows?|had it|has it|put it|confirmed|learned|noted|revealed|claimed|explained|indicated|suggested|announced|disclosed|found|finds|concluded|argued|argues|heard|hears)';
/** "To ease investor fears Corvane": whoever stands before it, the company tells it. */
const ENDS_ON_THE_COMPANY = rx(`(?<!\\b(?:at|of|from|for|with|by|in|near|against|to|on|about) )\\b(?:${CO}|the company)$`);
const isAnOutsider = (who, does, item) => !ENDS_ON_THE_COMPANY.test(who) && (AN_OUTSIDER.test(who) || AN_OUTLET.test(who)
  || !(TELLS_WHAT_IS_SET.test(who) || /^the (?:[\w-]+ ){0,3}[a-z][\w-]*$/i.test(who) || (/(?:^|\s)\p{Lu}[^\s]*$/u.test(who) && !/^(?:reported|reports?|wrote|writes?|learned)$/i.test(does ?? '') && usedAsAName(who.replace(/'s$/, ''), item))));
/** Told before the act, in its own clause: "Local TV reported that THECO will", "A person familiar with the matter said holders will". */
const WHOSE_WORD_FIRST = new RegExp(`(?:^|[:;] |\\b(?:and|but) )((?!(?:and|but|that|which|who)\\b)(?:[^\\s,;:]+ ){0,11}?(?!(?:will|would|to|may|might|can|could|shall|should|not|has|have|had|also|later|then)\\b)[^\\s,;:]+)(?: (?:has|have|had|also|later|then|first|\\w+ly))* (${SAID_SO})(?= |$)(?!(?: (?:(?!that\\b|${SAID_SO}\\b)[^\\s,;:]+)){0,4}(?: that)? (?:it|its|they|he|she)(?: |$))`, 'iu');
/** Told beside it or behind it, and nothing else in that piece: "…, Reuters reported on Monday", "…, according to a union official". */
const WHOSE_WORD_BESIDE = new RegExp(`^(?:(?:according to|citing|per) (.+?)|((?!(?:and|but|which|who|that|while|as|when|where|a (?:move|step|plan|deal|decision|cut|change))\\b).+?) (${SAID_SO})(?: (?:so|it|this|that|them|him|her|us|reporters|investors|workers|employees|staff|lawmakers))?(?: (?:on|in|late|early|earlier|at|to|from|this|last|today|yesterday|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\\b.*)?)[.!?]?$`, 'iu');
const isOutsidersPiece = (piece, item) => { const m = piece.trim().match(WHOSE_WORD_BESIDE); return m !== null && (!/^(?:citing|per) /i.test(m[0]) || AN_OUTSIDER.test(m[1]) || AN_OUTLET.test(m[1])) && isAnOutsider((m[1] ?? m[2]).replace(/ (?:on|late|early) \w+$/, ''), m[3], item); };
/** "Workers were told": they heard it, and it is no word of theirs. */
const WERE_TOLD = /\b(?:workers|employees|staff|crews|managers|dealers|customers|suppliers|holders|shareholders|tenants) (?:was|were|have been|had been)$/i;
const startsOnAnOutsidersWord = (clause, item) => { const m = clause.trim().match(WHOSE_WORD_FIRST); return m !== null && !WERE_TOLD.test(m[1]) && isAnOutsider(m[1], m[2], item); };
/** The pieces behind an act that still speak of it, up to one that tells something of its own: "…, and orders fell, dealers said". */
const piecesBehind = (rest) => { const all = rest.split(/, (?!\d{3}\b)/).slice(1); const end = all.findIndex((x) => !WHOSE_WORD_BESIDE.test(x.trim()) && TELLS_ITS_OWN.test(x)); return end < 0 ? all : all.slice(0, end); };
const TELLS_ITS_OWN = /^(?:and|but|so|while|though|although) /i;
const OPENS_ON_WHOSE_WORD = /^(?:according to|citing|per) /i;
/** Does the sentence say that it is an outsider's word? */
const tellsWhoseWord = (sentence, item) => sentence.split(NEW_CLAUSE).some((c) => startsOnAnOutsidersWord(c, item)) || sentence.split(', ').some((x) => isOutsidersPiece(x, item));
/** A plan that is none yet, or a report's own words for one. The sentence has to say it too. */
const A_DRAFT = new RegExp('\\b(?:had|has) it that\\b|\\b[Ww]ord is\\b|\\b(?:[Dd]raft|[Ll]eaked|[Tt]entative|[Pp]reliminary|[Pp]rovisional) (?:plan|memo|document|proposal|report|agreement|deal|pact|accord|contract|filing|version|order|rule)s?\\b|\\b[Tt]entatively\\b|\\bunder (?:an?|the|its|that|this|one|another) (?:[\\w-]+ ){0,2}?(?:proposal|draft|bill|scenario)\\b', 'g');
const onADraft = (text, sentence) => (text.match(A_DRAFT) ?? []).some((w) => !sentence.toLowerCase().includes(w.toLowerCase()));
/** "Under it", "under that": what the sentence before is in doubt about, so is this. */
const UNDER_WHAT = /\bunder (?:it|this|that|them)\b/i;
const A_REQUEST = /\b(?:seeks?|sought|asks?|asked|propos\w+|bid|offered|drafted|wants?)\b/i;
/** What hands on a rumor before a colon: "Rumors swirled on Tuesday: the offer will end". */
const A_RUMOR = each('\\b(?:rumou?r(?:s|ed)?|speculation|chatter|gossip|buzz|theor(?:y|ies)|scenarios?|guess(?:es)?|possibilit(?:y|ies)|unconfirmed|leak(?:s|ed)?|whispers?|talk (?:of|has|is|was))\\b');
/** An opener that leaves open what comes behind it: "In one scenario, holders will get", "Pending approval by the board, the lease will". */
const OPENS_ON_A_DOUBT = /^(?:(?:under|in|with|on|by|per) (?:an?|one|the|its|that|this|another|some) (?:[\w-]+ ){0,2}?(tentative|draft|preliminary|provisional|hypothetical|possible|potential|scenarios?|worst case|best case|proposal)\b|(pending) (?:[\w-]+ ){0,4}?(?:board|directors|trustees)\b)/i;
const openedOnADoubt = (before) => before.split(': ').at(-1).trimStart().match(OPENS_ON_A_DOUBT)?.slice(1).find(Boolean);
/** What sets an act on a condition: before it, at the start of the sentence or of a clause; behind it, before anything else is told. */
const A_CONDITION = /\b(?:if(?! (?:only|not (?:sooner|earlier|more|all|before))\b)|unless|should (?:[\w'-]+ ){1,3}(?:fail|fall|drop|collapse|break|continue|rise|pass|win|lose|go|prove|happen|come|not|end|slip|weaken|worsen|persist)\b|provided (?:that|it|the|its)|assuming|as long as|depending on|(?<!\b(?:its|the|their|his|an?) )only (?:if|when|after|once|with|as an?|in (?:an?|the)))\b/i;
const OPENS_ON_A_CONDITION = /(?:^|[,;] |\b(?:and|but|so) )(?:if(?! only\b)|unless|provided|assuming|as long as|should|only (?:if|when|after|once))\b/i;
const SOMETHING_ELSE_TOLD = /;| -+ | (?:and|but) (?=(?:(?:it|they) )?(?:will|would|may|might|can|could|is|are|was|were|has|have|had|said|says|plans?|expects?)\b)|,? (?:which|who|where|whose|while|though|although)\b|, (?:and|but|so)\b/i;
/** And what takes it back behind it: "but changed course", "but later dropped the plan". */
const TAKEN_BACK = /^(?:(?! (?:and|but|so|while|because|after|before|when|since|as|which|who) )[^,;])*? (?:on (?:hold|ice)|in limbo)\b|\bbut\b[^,;]*\b(?:changed (?:course|tack|direction|its (?:mind|plans?))|(?:dropped|scrapped|shelved|abandoned|reversed|called off|withdrew|cancell?ed|delayed|postponed|put off|paused) (?:it|that|them|this|(?:the|those|its|that|these) (?:plans?|idea|move|decision|closure|closing|sale|deal|purchase))\b|backed (?:out|away|down|off)|gave (?:it )?up|decided (?:not|against)|(?:will|does|did|would|is) not(?= (?:any ?more|now|after all)\b|[.,;!?]|$)|won't(?=[.,;!?]|$)|thought better|(?:did not|never did)(?= (?:go|do|follow|act)\b|[.,;!?]|$))\b/i;
/** What makes a thing of the item no settled one, beside DOUBTED and TURNED: it may be, someone expects it, hopes or asks for it. */
const UNSETTLED = each(`\\b(?:may|might|could|(?<!\\b(?:owners|customers|drivers|users|consumers|parents|patients|people|buyers|passengers|residents) )should|should(?! (?:\\w+ly |also )?(?:stop|call|contact|return|check|bring|take|visit|unplug|avoid|not|throw|dispose|look)\\b)|would|expect\\w*|hop(?:e|es|ed|ing)|want(?:s|ed|ing)?|wish\\w*|aim(?:s|ed|ing)?|seek(?:s|ing)?|sought|ask(?:s|ed|ing)?|urg(?:e|es|ed|ing)|press(?:es|ed|ing)? for|demand(?:s|ed|ing)? (?:that|an?|the)|propos(?:e|es|ing)|proposed (?:to|that|an?)|recommend\\w*|request\\w*|weigh(?:s|ed|ing)?|consider(?:s|ed|ing)?|explor(?:e|es|ed|ing)|(?<!\\b(?:deal|agreement|plan|terms|contract|accord|pact|offer|merger|settlement) )call(?:s|ed|ing)? for|talk(?:s|ed|ing)? (?:of|about)|(?:in|hold(?:s|ing)?|held|began|beg[iu]n|start(?:s|ed)?|open(?:s|ed)?) (?:[\\w-]+ ){0,2}(?:talks|negotiations|discussions)|negotiat\\w+|discuss\\w*|(?:nears?|nearing|close to|closing in on|on the verge of) (?:(?:an?|the) )?(?:[\\w-]+ )?(?:deal|agreement|sale|buyout|takeover|merger)|offer(?:s|ed|ing)? to|bid(?:s|ding)? (?:to|for)|interested in|interest in|approached|open to|for sale|tr(?:y|ies|ied|ying) to|fail(?:s|ed)? to|courted|eyes|eyeing|eyed|pursu\\w+|mull\\w*)\\b`);
const IN_DOUBT = each(DOUBTED.source);
const A_CLAUSE_OF_ITS_OWN = rx(`\\b(?:will|won't|can|is|are|was|were|has|have|had|does|do|did|says?|plans?|agree[sd]?|\\w+(?<!e)ed|${any(WORDS.modal, WORDS.past)})\\b(?!-).* to |^(?!.* to )`);
/** A piece of a sentence that tells nothing by itself: no verb in it ("on the New York Stock Exchange"), or a bare one behind an "and" ("and call it for a free repair"). */
const HAS_A_VERB = rx(`\\b(?:${any(WORDS.modal, WORDS.past, WORDS.either, WORDS.expect, WORDS.say)}|'ll|won't|is|are|was|were|has|have|had|does|do|did|gets?|plans?|agrees?|remains?|needs?|gives?|goes|go|comes?|runs?|expires?|ends?|matures?|lasts?|\\w+(?<!e)ed|${sOf(...WORDS.acts)})\\b(?!-)`);
const A_BARE_VERB = rx(`^(?:(?:also|then|later|instead) )?(?:call|contact|return|get|keep|${any(...WORDS.acts)})\\b(?! (?:is|are|was|were|will|has|had)\\b)`);
/** "Said it would" is a plain "will"; any other "would" is none. */
const SAID_IT_WOULD = /\b(?:said|told|announced|confirmed|disclosed|added|wrote)\b[^;]*\bwould\b/i;
/** An official body's date, as most items tell it: "a decision from the FDA is expected in March" is one that is due then. */
const A_DECISIONS_DATE = each('\\b(decision|ruling|verdict|vote|hearing|judgment)\\b([^,;]{0,60}?) (is|are) expected (?=(?:in|by|on|next|this|early|late|before|within)\\b)');
/** The mark a clause carries when it rests on an outsider's word. */
const AN_OUTSIDERS_WORD = 'an outsider said';
/** A text cut at a form, each piece with its place. */
const cutAt = (text, form) => { let from = 0; const out = []; for (const m of text.matchAll(form)) { out.push({ at: from, text: text.slice(from, m.index) }); from = m.index + m[0].length; } return [...out, { at: from, text: text.slice(from) }]; };
/** The first of a list of things that all do the same: "The Lima plant | and the Salem depot will close". */
const LISTED_BEFORE = /^ *(?:both (?:the|its)?|the|its|an?|two|three|four|\d+)\b/i;
/**
 * The item clause by clause, each with its place, the kinds of its words and what makes it no settled one: "holders may get",
 * "the company expects repairs to take eight weeks", "…, an analyst predicted", "… if a judge agrees". A clause with no verb of its
 * own goes with the one before it: "and repairs to take eight weeks". "Said it would" is a plain "will".
 */
const clausesOf = (item, named = new Set()) => cutAt(item, EACH_SENTENCE).flatMap((s, k, sentences) => {
  const guessed = [...s.text.matchAll(SET_BESIDE)].filter((x) => A_GUESS_BESIDE.test(x[1])).map((x) => x[1]);
  const beside = [...s.text.matchAll(SET_BESIDE)].some((x) => isOutsidersPiece(x[1], item));
  const plain = s.text.replace(SET_BESIDE, (m) => ' '.repeat(m.length));
  let before = '';
  let from = 0;
  if (k === 0) named = new Set();
  return cutAt(plain, EACH_CLAUSE).map((c, i, all) => {
    const says = WHOSE_WORD_BESIDE.test(c.text.trim());
    const joined = before !== '' && !says && (LISTED_BEFORE.test(before) && !HAS_A_VERB.test(before) && /(?:,| and) $/.test(plain.slice(0, c.at)) || !A_CLAUSE_OF_ITS_OWN.test(` ${c.text}`) || !HAS_A_VERB.test(c.text) || A_BARE_VERB.test(c.text));
    const text = joined ? `${before} ${c.text}` : c.text;
    if (!joined && !says) from = c.at;
    if (!says) before = text;
    const said = SAID_IT_WOULD.test(plain.slice(0, c.at + c.text.length));
    const opened = openedOnADoubt(plain.slice(0, c.at));
    const led = plain.slice(0, c.at).split(': ').slice(0, -1).join(': '); // "Rumors swirled: the offer will end"
    const behind = piecesBehind(plain.slice(from));
    const opens = plain.slice(0, from).split(', ').some((x) => OPENS_ON_WHOSE_WORD.test(x.trim()) && isOutsidersPiece(x, item)); // "According to Reuters, holders will"
    const onlyIf = A_CONDITION.test(plain.slice(c.at).split(SOMETHING_ELSE_TOLD)[0]) || OPENS_ON_A_CONDITION.test(plain.slice(0, c.at).split(': ').at(-1));
    const holds = new Set(wordsAndCounts(text).flatMap(onesOf));
    named = new Set([...holds, ...(/\bthe company\b/i.test(text) ? kindsOf(CO) : []), ...(/\bdividends?\b|\b(?:an?|per|each) share\b/i.test(text) ? onesOf('holders') : []), ...(GOES_ON_WITH.test(c.text.trim()) || / (?:it|them)\b/i.test(c.text) ? named : [])]);
    return {
      at: s.at + c.at, end: s.at + c.at + c.text.length, text, holds, speaksOf: named, turned: TURNED.test(text),
      doubts: [...guessed, ...behind.filter((x) => A_GUESS_BESIDE.test(x)).map((x) => x.replace(/[.!?]$/, '')), ...(beside || opens || startsOnAnOutsidersWord(`${led} ${text}`, item) || behind.some((x) => isOutsidersPiece(x, item)) ? [AN_OUTSIDERS_WORD] : []), ...(UNDER_WHAT.test(plain.slice(0, c.at + c.text.length)) && A_REQUEST.test(sentences[k - 1]?.text ?? '') ? ['proposed'] : []), ...[...text.replace(A_DECISIONS_DATE, '$1$2 $3 due ').matchAll(IN_DOUBT), ...text.replace(A_DECISIONS_DATE, '$1$2 $3 due ').matchAll(UNSETTLED), ...text.matchAll(A_DRAFT), ...led.matchAll(A_RUMOR), ...led.matchAll(A_DRAFT)].map((m) => m[0]).filter((w) => !(said && /^would$/i.test(w))), ...(onlyIf ? ['if'] : []), ...(opened ? [opened] : [])],
    };
  });
});
/** What makes a clause of the item look ahead. A "to" does when a verb stands behind it: never "sold 220 beds to the hospital". */
const AHEAD = rx(`\\b(?:will|won't|would|shall|(?:holders|shareholders|stockholders|investors|owners|buyers|customers|passengers|workers|employees|users|patients|drivers) (?:who [\\w ]{1,40} )?(?:also |each )?(?:get|receive|collect|keep)|means (?:(?:about|some|roughly|nearly|almost|around|up to|more than|over) )?\\$?\\d|can|may|might|could|should|plans?|planned|planning|agree[sd]?|due|scheduled|slated|(?:is|are|was|were) set (?:to|for)|set (?:an?|the|its) (?:[\\w-]+ ){0,3}?(?:hearing|vote|meeting|trial|date|deadline)|(?:is|are) (?:\\w+ly )?\\w+ing|next|upcoming|coming|expect(?:s|ed)?|effective|starting|creating|payable|under (?:the|an?|its|this|that) (?:\\w+ )?(?:deal|agreement|terms|plan|settlement|contract|accord|pact|offer|merger)|(?:deal|agreement|terms|settlement|accord|pact|offer|merger)(?: of the \\w+)? (?:gives?|calls? for|pays?|values?|lets?|allows?|provides?|requires?)|by 20\\d\\d|(?:goes|comes|opens|reopens|closes|starts|begins|resumes|ends|launches|ships|arrives|debuts|moves|returns|retires|leaves|joins|takes effect) (?:[\\w-]+ ){0,3}?(?:in|on|by|at|next|this)|to (?!(?:the|an?|its|his|her|their|this|that|these|each|all|some|any|new|last|next|date|about|more|less|${any(WORDS.period, WORDS.crowd, WORDS.people)}|january|february|march|april|may|june|july|august|september|october|november|december|${CO})\\b)[a-z]{2,})\\b`);
const AHEAD_IN_A_JOB = rx('\\b(?:nam(?:ed|es|ing)|appoint\\w*|tapped|pick(?:ed|s)|chose|chosen|hir(?:ed|es|ing)|promot(?:ed|es)|elect(?:ed|s)|succe(?:ed|eds|eding|ssor)|replac\\w+|retir\\w+|resign\\w*|step(?:s|ped|ping)? (?:down|aside)|depart\\w*|leav(?:es|ing)|left|quits?|ousted|fired|tak(?:es|ing) over)\\b');
const AHEAD_IN_A_CONTRACT = rx('\\b(?:runs?|expires?|ends?|matures?|lasts|lapses?|falls due|comes due|until|through)\\b');
/** A clause with no one of its own in it goes on with who was named before: "which will employ", "creating 400 jobs", "it will". */
const GOES_ON_WITH = /^(?:it|they|he|she|both|each|these|this|that|which|who|whose|where|an? (?:ruling|decision|verdict|hearing|vote|answer|trial)|the (?:company|companies|two|pair|site|project|facility|work|job|move|change|effort|agency|court|judge|commission|regulators?|panel|jury)|will|would|can|may|to|is|are|has|have|\w+ing|\w+ed)\b/i;
const EACH_SENTENCE = new RegExp(SENTENCE_END.source, 'gu');
const EACH_CLAUSE = new RegExp(NEW_CLAUSE.source, 'g');
/** A clause tells it as settled when the sentence tells every doubt of it too. */
const asSettled = (clause, part, { sentence, item }) => clause.turned === TURNED.test(part) && clause.doubts.every((w) => (w === AN_OUTSIDERS_WORD ? tellsWhoseWord(sentence, item) : rx(`\\b${escaped(w)}\\b`).test(sentence)));
/**
 * Does the item tell this as settled: a clause that looks ahead and speaks of the same one, and that holds more of its words
 * than any other such clause? "The plant employs 400 people" does not tell that it will, nor does "The store will employ 400".
 */
function tellsAsSettled(words, part, ctx, { of = [], ahead = null, least = 1, numbers = [] } = {}) {
  const count = (c) => words.filter((w) => onesOf(w).some((k) => c.holds.has(k))).length + numbers.filter((n) => rx(`\\b${escaped(n)}\\b`).test(c.text)).length;
  const telling = ctx.clauses.filter((c) => (AHEAD.test(c.text) || ahead?.test(c.text)) && (of.length === 0 || of.some((w) => onesOf(w).some((k) => c.speaksOf.has(k)))));
  const most = Math.max(0, ...telling.map(count));
  return most >= least && telling.some((c) => count(c) === most && asSettled(c, part, ctx));
}
/** Whom a part speaks of: the words before its "will". */
const whomOf = (part, at) => keyWords(withoutAdverbs(part.slice(0, at)));
/** And at this place of the item. */
const isSettledAt = (at, part, ctx) => ctx.clauses.some((c) => at >= c.at && at <= c.end && asSettled(c, part, ctx));
/** A wish is no plan, and an expectation is none: "expects to sell 2 million phones" is printed only when the sentence tells it as one too. */
const A_WISH = /\b(?:(?:goal|aim|ambition|hope|target|objective|dream) (?:is|was|remains) to|ready to|(?:sure|certain) (?:that )?(?:it|they)|reckons?|reckoned|betting|estimat(?:es|ed|e)(?= (?:that|it|its|they)\b)|project(?:s|ed)(?= (?:that|it|to|its)\b)|anticipat(?:es|ed|e|ing)(?= (?:that|it|its|to|they)\b)|(?:confident|optimistic)(?= (?:that|it|in|of|about|they)\b)|on (?:course|track)|counting on|banking on|target(?:s|ed|ing)(?= (?:to|that|it)\b)|expects?|expected|expecting|wants?|wanted|hopes?|hoped|aims?|aimed|seeks?|sought|looking|considering|considers?|weigh(?:s|ing)?|exploring|explores?)\b/i;
/** What stands before a "to" that tells a plan of its own: "plans to close", "filed notice with the state to close", "reached a deal with Halden to sell". */
const ITS_PLAN_TO = /\b(?:(?:is|are|was|were|wants?|wanted|(?<!\b(?:is|are|was|were|be|been) )(?:expects?|expected)|hopes?|hoped|aims?|aimed|seeks?|sought|looking|going|set|due|about|ready|scheduled|on track|on course|intends?|intended|voted|elected|opted|chose|chosen|resolved|vowed|committed|begun|began|begins|started|starts|starting|continues?)(?: \w+ly| now| also| still)?|(?:plans?|planned|planning|agreed|agrees|agreement|accord|pact|terms|decided|decision|announced|moves?|moved|moving|preparing|prepares|prepared|preparations?|proposed|proposal|promised|pledged|deal|contract|approval|permission|clearance|consent|go-ahead|backing|intent|intention|notice|proc(?:ess|edure)|steps?|work|us(?:e|es|ing)(?= (?:the|its|that|those|all) )|signed|filed|commitment|will|spend|spent|spending|invest|invested|investing|won an? (?:[\w-]+ )?order)(?: [\w$'.-]+){0,4})$/i;
/** And one that tells what someone else wants of it: "asked Corvane to close", "was ordered to close". */
const TOLD_TO = /\b(?:(?:ask|urg|press|call|orders|ordered|demand|tell|told|push|forc|requir|allow|invit|advis|warn|pressur)\w*(?: [\w'.-]+){0,3}|let(?:s|ting)?(?: [\w'.-]+){1,3}|(?:want|expect)\w*(?: [\w'.-]+){1,3})$/i;
/** The one of whom an act is told, right before a "will": a name, "the pump maker", "it". */
const A_SUBJECT = cased(`(?:(?:(?:[Tt]he|[Ii]ts) )?(?:\\p{Lu}|\\d+\\p{Lu})[\\p{L}\\p{N}&'._-]*(?: (?:(?:&|of|de) )?(?:\\p{Lu}|\\d)[\\p{L}\\p{N}&'._-]*)*(?: (?:[\\w-]+ ){0,2}[\\w-]+(?<='s (?:[\\w-]+ ){0,2}[\\w-]+))?|[Tt]he (?:[\\w-]+ ){0,2}[\\w-]+|[Ii]t|[Tt]hey)$`);
const A_NAME = cased(`(?<![\\p{L}\\p{N}&'-])(?:${CO}|[Tt]he company|\\p{Lu}[\\p{L}\\p{N}&'._-]*(?: (?:(?:&|of) )?[\\p{Lu}\\d][\\p{L}\\p{N}&'._-]*)*)`, 'g');
/** A name here is not the one who acts: "under pressure from Orrin, the food maker will". "At Orrin the food maker will" and "in a filing by Orrin" tell of Orrin. */
const BEHIND_A_PREPOSITION = /(?:(?<!\b(?:filing|statement|release|letter|memo|note|notice|report|post|announcement|call)(?: to [\w' -]{1,30})? )\b(?:from|by)|\b(?:with|to|of|for|against|in|on|near|than|like|over|under|between|via|through|about|despite|amid))(?: the)? $/i;
/**
 * The words of an item's clause that stand over the act: from the one who does it on ("X scrapped a plan to"), and what hands
 * the whole clause on ("dealers predicted X will"). An opener stands beside it, and over nothing.
 */
function overIt(clause, isTo) {
  const does = isTo ? [...clause.matchAll(DOES)].find((m) => !SMALL_WORDS.has(m[1].toLowerCase()))?.index : undefined;
  const names = [...clause.matchAll(A_NAME)].filter((m) => !SMALL_WORDS.has(m[0].toLowerCase()));
  const at = isTo ? does ?? names.at(-1)?.index ?? 0 : clause.trimEnd().search(A_SUBJECT);
  const before = (at < 0 ? clause : clause.slice(0, at)).trim();
  return `${HANDS_ON.test(before) && !AN_OPENER.test(before) ? overIt(before, true) : ''} ${at < 0 ? clause : clause.slice(at)}`;
}
/** A place by another of its forms: "a German plant" is one in Germany. */
const SAME_PLACE = ['france, french', 'spain, spanish', 'netherlands, dutch', 'britain, british, uk, u.k, england, english', 'denmark, danish', 'switzerland, swiss', 'ireland, irish', 'poland, polish', 'finland, finnish', 'us, u.s, america, american, states', 'eu, e.u, europe, european'].map((l) => wordsOf(l));
const isSameName = (a, b) => a === b || (a.length > 3 && b.length > 3 && a.slice(0, 4) === b.slice(0, 4)) || SAME_PLACE.some((l) => l.has(a) && l.has(b));
const A_DAY_OR_US = rx(`^(?:${CO}|${CALENDAR}|the|company|christmas|easter|thanksgiving)$`);
/** The names in a text, each as its words, small. The company and the calendar are none. */
const namesIn = (text) => (text.replace(/(?<=\p{Lu})_/gu, '.').match(A_NAME) ?? []).map((name) => name.split(/ (?:(?:&|of) )?/).map((w) => w.replace(/(?:'s|[.'_-])+$/, '')).filter((w) => /^[\p{Lu}\d]/u.test(w) && !A_DAY_OR_US.test(w)).map((w) => w.toLowerCase())).filter((name) => name.length > 0);
const isNamed = (names, name) => names.some((other) => name.some((w) => other.some((o) => isSameName(w, o))));
/** What an act is done to and where, and with whom: "its Dunmore plant in Ohio" and "to Halden". */
const PARTIES = / (?=(?:to|from|with|by|for|through|against|under)\b)/i;
const partiesIn = (texts) => texts.flatMap((text) => namesIn(text.match(/^\w+ (?:(?!(?:in|at|of|on|and|near|over|into)\b)[a-z][\w'-]* ){0,4}(?=\p{Lu}).*/u)?.[0] ?? ''));
const kindsBefore = (text) => thingsOf(text.match(UP_TO_WHERE)?.[0] ?? '').filter(isNoFigure).slice(0, -1).filter((same) => !/^(?:million|billion|trillion|new|old|own|big|large|small|main|entire|whole|remaining|existing|current|other|more|additional)$/.test(same[0]));
/** A place, as an item names it: "in Dunmore", "off the coast of Namibia". */
const IN_A_PLACE = cased(`\\b(?:[Ii]n|[Aa]t|[Nn]ear|[Oo]ff|[Oo]utside|[Aa]cross) (?:(?:the|its) (?:(?:coast|city|state|town|port|north|south|east|west|northern|southern|eastern|western) (?:of )?)?)?(?!(?:${CO}|${CALENDAR})\\b)(\\p{Lu}[\\p{L}'-]+)|(\\p{Lu}[\\p{L}'-]+) (?:[a-z][\\w-]* )?(?:plants?|mills?|factor(?:y|ies)|sites?|stores?|offices?|mines?|warehouses?|depots?|hubs?|refiner(?:y|ies)|facilit(?:y|ies)|campus|terminals?|yards?|farms?|airport|port)\\b`, 'g');
const holdsWord = (text, same) => cased(`(?<![\\p{L}\\p{N}])(?:${same.map((w) => escaped(w)).join('|')})`, 'i').test(text);
/** A name the item does not hold at all: "its Texas plant", where nothing is said of Texas. */
const addsAName = (object, { item }) => namesIn(object.split(/[,;:]/)[0]).some((name) => !isNamed(namesIn(item), name) && !name.some((w) => holdsWord(item, [w])));
/** "Will sell its towers | and drop cable TV": what the sentence's own next act is done to. */
const ITS_NEXT_ACT = rx(`,? (?:and|or) (?:(?:also|then|later) )?(?=(?:${any(...WORDS.acts)})\\b)`);
/** The names told as a place: "At its Lima site", "in Lima". */
const placesIn = (text) => [...text.matchAll(IN_A_PLACE)].filter((m) => m[1] !== undefined).map((m) => [m[1].toLowerCase()]);
const STANDS_IN = /, (?:which|that) (?:is|was|sits|stands|lies)(?: located| based)? (?:in|at|near|outside) [^,;]*/i;
/** What has a place it goes to: "flights to Rome" are Rome flights. */
const GOES_THERE = /\b(?:flights?|routes?|services?|trains?|trips?|tours?|sailings?|cruises?|links?|ferr(?:y|ies)|bus(?:es)?)\b/i;
/** Another sentence that names a place, and not as where the thing is: "Work will move to Lima", "It will not touch its Lima plant". */
const TELLS_NO_PLACE = rx(`\\b(?:not|no|never|may|might|could|stays?|remain\\w*|keep\\w*|spared?|safe|unaffected|(?:want|ask|told|tell|urg|press|fear)\\w* (?:that )?(?:it|the company|${CO})|once|den(?:y|ies|ied)|wrong|false|ruled out|(?:mov|shift|transfer|send|sent|go(?:es|ing)?|return|ship)\\w* (?:[\\w'-]+ ){0,3}to)\\b`);
/** "Halden will recall its Vega pumps": another company's sentence. */
const ANOTHER_ACTS = cased(`^(?!(?:${CO}|The|Its|It|They|This|That|These|Those|An?|In|On|At|By|Work|Workers|Production|Both|Each|All)\\b)\\p{Lu}[\\p{L}\\p{N}&'._-]*(?: [\\p{Lu}&][\\p{L}\\p{N}&'._-]*)* (?:will|would|plans?|said|says|has|had|is|was|agreed|owns?|makes?|closed|bought|opened)\\b`);
/** A part of a company goes by its name: a "glass unit" is not the item's "parts unit", though the item tells of no glass. A "chicken plant" may be its "poultry plant". */
const A_PART_OF_IT = /\b(?:units?|business(?:es)?|divisions?|arms?|brands?|segments?|operations?)[._]?$/i;
/** Where what is told of the thing itself ends: "its hose unit | to save its valve unit", "| a year after a fire". */
const A_SIDE_THOUGHT = / (?:before|after|until|since|because|as(?! well)|when|if|unless|now that|ahead of|following|despite|amid|once|while|that|which|who|where)\b/i;
const AN_ADJUNCT = / (?:with|next|near|to|along|from|under|over|through|against|by)\b/i;
/** Two that are never the same one: "its old plant" is not its new plant, and "its first store" is not its second. */
const NEVER_THE_SAME = ['old older oldest aging existing legacy original current / new newer newest future planned modern young', 'former previous / current present new', 'small smaller smallest smallish / big bigger biggest large larger largest main / second-biggest second-largest', 'first / second / third / fourth / fifth / last / main / spare',
  'north northern / south southern / east eastern / west western / central', 'upper / lower / middle', 'front / rear back', 'left / right', 'domestic / foreign overseas international', 'public / private', 'union unionized / non-union nonunion', 'hourly / salaried', 'full-time / part-time', 'temporary seasonal / permanent', 'short shorter / long longer', 'high higher / low lower',
  'light lighter / heavy heavier', 'gas gasoline gas-powered diesel / electric', 'indoor / outdoor', 'wholesale / retail', 'premium luxury / budget low-cost discount', 'closed idle idled empty vacant / open active working busy', 'profitable / unprofitable money-losing', 'urban / rural', 'coastal / inland', 'early / late', 'male / female', 'top / bottom', 'primary / secondary', 'local / national regional', 'hot / cold', 'fast / slow', 'wet / dry', 'simple / complex', 'major / minor', 'one-time / regular', "men's / women's", 'red / blue / green / white / black / yellow']
  .map((line) => line.split(' / ').map((side) => side.split(' ')));
const thingAndItsWords = (text) => text.split(/[.,;:]| (?:in|on|at|for|from|to|by|with|of|and|or|but|not|next|near|rather|instead|which|that|who)\b/i).find((piece) => piece.trim() !== '')?.trim().toLowerCase().split(/\s+/) ?? [];
const describedBy = (text) => thingAndItsWords(text).slice(0, -1);
const isTheOtherOne = (told, own) => NEVER_THE_SAME.some((sides) => { const [a, b] = [told, own].map((words) => sides.filter((side) => side.some((w) => words.includes(w)))); return a.length > 0 && b.length > 0 && !a.some((side) => b.includes(side)); });
/**
 * Does the item's own act name another one, or another kind: "will close its Gainesville plant", where it closes the Dalton one,
 * "its beer line", where it drops the seltzer line, "to Orrin", where it sells to Halden? `its` is what stands behind the item's verb.
 */
function isAnotherOne(whole, { item, sentences }, its, start) {
  const object = whole.replace(/^(\s*)(\p{Lu}\p{Ll}[\p{L}'-]*)/u, (m, gap, first) => (SMALL_WORDS.has(first.toLowerCase()) || cased(`(?<!\\p{L})${escaped(first.toLowerCase())}(?!\\p{L})`).test(item) ? gap + first.toLowerCase() : m)); // a capital at the start makes no name
  const [[told, ...toldTo], [own, ...ownTo]] = [object.split(/[,;:]/)[0].split(ITS_NEXT_ACT)[0], its.split(A_SIDE_THOUGHT)[0]].map((text) => text.split(PARTIES));
  if ([[namesIn(told), namesIn(own)], [partiesIn(toldTo), partiesIn(ownTo)]].some(([there, here]) => there.length > 0 && here.length > 0 && !there.some((name) => isNamed(here, name)))) return true;
  // "will end its pump line in Salem", where the act names no place for it: its own sentence has to, or another one that tells of the same thing.
  // "Its older pumps" are no Vega pumps because some sentence tells of those
  const before = item.slice(0, start).split(SENTENCE_END);
  const itsKind = kindsBefore(own);
  const isThatKind = (text) => itsKind.length === 0 || itsKind.some((same) => holdsWord(object, same) || holdsWord(text, same));
  const isNamedBefore = [NO_OBJECT_THERE, NAMED_ALREADY, NAMED_BEFORE].some((form) => form.test(its));
  const inItsSentence = [...(GOES_THERE.test(own) ? namesIn(ownTo.join(' ')) : []), ...(isThatKind('') ? (isNamedBefore ? namesIn : placesIn)(before.at(-1)) : []), ...placesIn(`${its.split(A_SIDE_THOUGHT)[0]} ${sentences[before.length - 1]?.text.match(STANDS_IN)?.[0] ?? ''}`)];
  const things = [...thingsOf(told), ...thingsOf(own)].filter(isNoFigure);
  const tellsOfIt = ({ text }, name) => !TELLS_NO_PLACE.test(text) && !ANOTHER_ACTS.test(text) && isThatKind(text)
    && (/^(?:it|they|the|this|that|these|each|both|work|production)\b/i.test(text) || things.some((same) => !name.includes(same[0]) && holdsWord(text, same)));
  const itsPlaces = new Set([...item.matchAll(IN_A_PLACE)].map((m) => (m[1] ?? m[2]).toLowerCase()));
  const names = namesIn(told);
  const isTheOnlyPlace = names.length === 1 && itsPlaces.size === 1 && [...told.matchAll(IN_A_PLACE)].some((m) => itsPlaces.has((m[1] ?? m[2]).toLowerCase()));
  if (names.length > 0 && namesIn(own).length === 0 && !isTheOnlyPlace
    && !names.every((name) => isNamed(inItsSentence, name) || sentences.some((s, i) => i !== before.length - 1 && isNamed(namesIn(s.text), name) && tellsOfIt(s, name)))) return true;
  const [there, here] = [told, own].map((text) => kindsBefore(text).filter((same) => !namesIn(text).flat().includes(same[0])));
  const beside = its.split(A_SIDE_THOUGHT)[0].split(AN_ADJUNCT)[0];
  // "its green valves", of "its blue pumps and its green valves": what goes by the same noun
  const pieces = its.split(ONE_MORE_OBJECT);
  const sameNoun = pieces.filter((piece) => thingAndItsWords(piece).at(-1) === thingAndItsWords(object).at(-1));
  if ((sameNoun.length > 0 ? sameNoun : pieces.slice(0, 1)).every((piece) => isTheOtherOne(describedBy(object), describedBy(piece)))) return true;
  // "its older pumps", where the item recalls its Vega pumps and tells of older ones beside them
  if (here.length === 0 && names.length === 0 && namesIn(own).length > 0 && there.some((same) => !holdsWord(beside, same) && holdsWord(item, same))) return true;
  return here.length > 0 && there.some((same) => !holdsWord(beside, same) && (A_PART_OF_IT.test(told.match(UP_TO_WHERE)?.[0] ?? '') || holdsWord(item, same))) && !here.some((same) => holdsWord(object, same));
}
/** What stands behind the item's verb, up to its next act or clause: "its Dalton plant in August", of "…, cutting 650 jobs". A comma in a place or a list ends nothing: "in Lima, Ohio", "its Vega, Orion and Lyra brands". */
const AN_ACT_BEGINS = `(?:${any(...WORDS.acts)})(?= (?:its|the|their|an?|some|all|both|about|nearly|more|new|up to|\\$?\\d|\\p{Lu}))`;
const THE_NEXT_ONE = cased(`[;:]|, (?=(?:and |but |while |also |thus |thereby )*(?:(?!including\\b)\\p{Ll}\\w*ing\\b|${AN_ACT_BEGINS})|(?:which|who|whose|where|when|while|as|after|before|because|since|although|though|if|unless|so|yet)\\b|[^,;:]*\\b${any(WORDS.say)}\\b)|,? (?:and|but) (?=(?:its|the|an?|some|all|both|other) [^,;:]*\\b(?:will|would|is|are|was|were|has|have|had|can|may)\\b|(?:(?:also|then|later|instead) )?(?:will|would|to|it|they|\\p{Ll}\\w*ing|move|shift|cut|open|close|sell|buy|build|hire|lay|pay|use|raise|return|start|stop|end|add|keep|take|make|${AN_ACT_BEGINS})\\b)`);
/** What the item's act is done to, up to where it goes on to something else. A list behind a colon is part of it: "three sites: its Lima plant and two depots". */
const objectBehind = ({ item, sentence }, from, verbs) => [ACT_ENDS, ...(ORS.test(sentence) ? [] : [OR_ANOTHER]), THE_NEXT_ONE].reduce((told, end) => told.split(end)[0], item.slice(from).split(SENTENCE_END)[0]
  .replace(/^ not (?=(?:its|the|an?|\$?\d|\p{Lu}))[^,;]*?,? but (?=(?:its|the|an?|\$?\d|\p{Lu}))/u, ' ').replace(/: (?=(?:its|the|an?|one|two|\d+)\b)/i, ', ').replace(/(?<=s)(?:: | - | \()(?:in )?(?=\p{Lu}[\p{L}'-]*(?:,| and ))/u, ' in ').replace(rx(`^,? or (?:${verbs.join('|')})\\b`), '').replace(/^, [^,;:]{1,90},(?= )/, ''));
const behindIt = (item, from) => item.slice(from).split(SENTENCE_END)[0].replace(/^, [^,;:]{1,90},(?= )/, '').split(THE_NEXT_ONE)[0];
/** A stop for a time, by its verb or by its words, and the verbs of an end: "will idle its plant for two weeks" prints no "will close its plant". */
const FOR_A_TIME = /\b(?:idl(?:e|es|ing)|mothball\w*|paus(?:e|es|ing)|suspend\w*|temporar\w+|for (?:about |up to |at least |roughly |nearly |around )?(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|several|a few|some|\d+)[ -](?:more )?(?:hours?|days?|weeks?|months?)|until (?:further notice|demand|repairs))\b/i;
const FOR_GOOD = wordsOf('close, shut, shut down, shutter, stop, end, discontinue, phase out, withdraw, cancel, exit, leave, scrap, retire, remove, terminate, wind down, abandon, pull out of, drop, eliminate');
const A_PAUSE = wordsOf('idle, mothball, pause, suspend');
/** What is told of the act itself: up to its first comma that is no place's or list's, and a time set apart: "…, for two weeks". "Its Lima plant, temporarily idled since June" tells of the plant. */
const A_COMMA_BEHIND_IT = cased(', (?!\\d{3}\\b|\\p{Lu}[\\p{L}\'-]*(?:,| and | or )|[\\p{L}-]+ (?:and|or) )');
const A_TIME_SET_APART = /^(?:(?:but|and) )?(?:only )?(?:temporarily|for (?:about |up to |at least |roughly |nearly |around )?(?:an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|several|a few|some|\d+)[ -](?:more )?(?:hours?|days?|weeks?|months?)(?: or (?:so|more|longer))?|until (?:further notice|demand|repairs)\b[^,;]*)[.!?]?$/i;
const ofTheAct = (told) => { const [act, ...beside] = told.split(A_COMMA_BEHIND_IT); return [act, ...beside.filter((x) => A_TIME_SET_APART.test(x.trim()))].join(', '); };
const isStoppedOtherwise = (verb, told, sentence) => (FOR_GOOD.has(verb.toLowerCase()) && FOR_A_TIME.test(told) && !FOR_A_TIME.test(sentence)) || (A_PAUSE.has(verb.toLowerCase()) && !FOR_A_TIME.test(told) && !/\b(?:halt|stop)/i.test(told));
const isAPlace = (name, item) => [...item.matchAll(IN_A_PLACE)].some((m) => (m[1] ?? m[2]) === name);
const IS_TO = '(?:(?:is|are|was|were) (?:set |due |about |ready |scheduled |going |preparing |planning )?to|decided to|would)(?! (?:be|become|succeed|serve|retire|resign|step|join|stay on|start as|return as|take over as|lead the|run the)\\b)';
const BUSY_WITH = '(?:is|are|has been|have been) (?:also |now |still )?(?:cutting|closing|opening|building|buying|selling|raising|hiring|laying|expanding|shutting|moving|launching|adding|making|losing|shedding|restructuring|planning|slashing|trimming|spending|investing|seeking|shrinking|growing|struggling|retooling|reorganizing|overhauling)';
/** Behind a name that stands nowhere else, what only a company does: "Orrin will build a plant", and no "Vega will launch in May", which is a pump's. */
const ACTS_AS_ONE = rx(`^ (?:${BUSY_WITH}\\b|${IS_TO}\\b|will (?:also )?${any(...WORDS.acts)} (?!(?:in|on|by|at|for|from|to|with|next|this|later|early|soon|and|as|after|before|when)\\b)[\\w$])`);
/** Right behind its name, what a company says or does on its own account. "Boeing ordered 40 of its pumps" and "The FDA approved it" tell of the plan's company. */
const A_COMPANY_DOES = rx(`^(?:,? ${LEGAL_WORD}\\b[._]?)?(?:, [^,;]{2,60},)? (?:(?:also|now|still|then|later|recently|already) )?(?:(?:${IS_TO}|said|says|told|announced|agreed|makes|posted|reported(?! (?:the|that|on|it)\\b)|intends|wants|expects|(?:plans|planned|decided|will|(?:has|have) (?:agreed|said|told|announced|decided|planned)(?: to)?|is (?:set|planning|preparing) to)(?: to)?(?! (?:become|succeed|serve|retire|resign|step|join|stay on|start as|return as|take over as|lead the|run the)\\b))\\b|(?:${BUSY_WITH}|bought|acquired|opened|closed|raised|cut|hired|laid off|builds|built|owns|operates|runs|lost|won|sells|employs|competes|supplies|produces)\\b(?![^;]*\\bits?\\b))`);
/** Someone the item gives a job to, by the last name: "Chief Executive Ana Ruiz", "Ana Ruiz, its plant manager". */
const isAPerson = (name, item) => { const last = escaped(name.split(' ').at(-1)); return cased(`(?:${A_TITLE}|[Mm]anager|[Dd]irector|[Aa]nalyst|[Ll]awyer|[Aa]ttorney|[Mm]ayor|[Gg]overnor|[Ss]enator|[Jj]udge|[Ss]ecretary|Mr[._]|Ms[._]|Mrs[._]|Dr[._]) (?:[\\p{L}._'-]+ ){0,2}${last}(?!\\p{L})|(?<!\\p{L})${last}, (?:[\\p{L}'-]+ ){1,6}(?:${A_TITLE}|manager|director|analyst|lawyer|attorney)(?!\\p{L})`).test(item); };
const NOT_BEHIND = '(?!(?:with|to|from|for|of|by|at|in|on|and|or|than|between|against|the|its|an?|another|one)\\b)';
/** Others an item tells of by what they are: "a rival", "its biggest customer", "another pump maker". "The pump maker" may be the company. */
const OTHERS = `(?:(?:an?|another|one(?: of (?:its|the|their))?|two|three|some|several|many|most|its|their|(?:the )?other) (?:${NOT_BEHIND}[\\w'-]+ ){0,3}?${any('maker, makers, company, companies, retailer, retailers, builder, builders, firm, firms, bank, banks, lender, lenders, broker, brokers, fund, funds, chain, chains, carrier, carriers, airline, airlines, operator, operators, rival, rivals, competitor, competitors, peer, peers, dealer, dealers, supplier, suppliers, customer, customers, buyer, buyers, seller, sellers, landlord, landlords, partner, partners')}`
  + `|the (?:${NOT_BEHIND}[\\w'-]+ ){0,2}?${any('rival, competitor, peer, dealer, supplier, customer, buyer, seller, landlord, partner')})`;
const ONE_OF_THEM = each(`(?<![\\w'-])${OTHERS}(?![\\w'-])`);
/** Does a piece of the item tell what another company says or does on its own account, and not name this one? */
const isToldOfOthers = (told, ctx) => !namesThisOne(told, ctx) && ([...told.matchAll(ONE_OF_THEM)].some((x) => !BEHIND_A_PREPOSITION.test(told.slice(0, x.index)) && A_COMPANY_DOES.test(told.slice(x.index + x[0].length))) || tellsWhatOneDoes(told, ctx));
const namesThisOne = (told, ctx) => NAMES_THE_COMPANY.test(told) || (told.match(A_NAME) ?? []).some((name) => ctx.isOwn(name.replace(/'s$/, '')));
/** "Halden's Lima plant", "a rival's Lima plant", "the Lima plant of a rival", "at Halden, the Lima plant". And "its Lima plant", where "its" is another company's. */
const ANOTHERS_NAME = `(?!(?:${CO}|${CALENDAR})\\b)\\p{Lu}[\\p{L}\\p{N}&._-]*(?: (?!${CO}\\b)\\p{Lu}[\\p{L}\\p{N}&._-]*)*`;
const THEIR_OWN = [cased(`(?<![\\p{L}\\p{N}])${ANOTHERS_NAME}(?:'s|(?<=s)') `), rx(`(?<![\\w'-])${OTHERS}(?:'s|') `), cased(` of (?:${OTHERS}|${ANOTHERS_NAME}) *$`)];
const AT_THEIRS = cased(`^ *[Aa]t (?:${OTHERS}|${ANOTHERS_NAME}), `);
function isAnothersThing(at, ctx) {
  const own = subjectBefore(at, ctx);
  const before = ctx.item.slice(0, at).split(SENTENCE_END);
  const head = before.at(-1);
  if (AT_THEIRS.test(head) || THEIR_OWN.some((form) => form.test(own))) return true;
  if (!/^ *(?:(?:both|all|one|two|three|some) (?:of )?)?its\b/i.test(own)) return false;
  const lead = head.slice(0, head.toLowerCase().lastIndexOf('its ')).trimEnd();
  if (namesThisOne(lead, ctx)) return false;
  return isToldOfOthers(lead, ctx) || isAnothersSentence(before.slice(0, -1), ctx);
}
/** "Halden makes valves. It will close a plant.": the last sentence before the "It" that tells of any company tells of another one, and does not name this one. */
function isAnothersSentence(before, ctx) {
  for (const told of before.toReversed()) {
    if (namesThisOne(told, ctx)) return false;
    if (isToldOfOthers(told, ctx)) return true; // "Work will begin in May" tells of nobody
  }
  return false;
}
/** "Halden is cutting costs": a word with a capital that starts a sentence, and is none of those a sentence of business news starts on ("Demand is falling"). */
const STARTS_A_SENTENCE = rx(`^(?:${OF_THINGS}|${any(WORDS.figure, WORDS.people, WORDS.crowd)}|\\w+ing|\\w+tion|\\w+ment)$`);
const isNoWord = (name, item) => /^\p{Lu}[\p{L}&]+$/u.test(name) && !SMALL_WORDS.has(name.toLowerCase()) && !A_KIND_OF_PEOPLE.test(name) && !STARTS_A_SENTENCE.test(name) && !cased(`(?<!\\p{L})${escaped(name.toLowerCase())}(?!\\p{L})`).test(item);
const tellsWhatOneDoes = (told, ctx) => [...told.matchAll(A_NAME)].some((x) => { const before = told.slice(0, x.index); return !BEHIND_A_PREPOSITION.test(before) && !SMALL_WORDS.has(x[0].toLowerCase()) && A_COMPANY_DOES.test(told.slice(x.index + x[0].length)) && (usedAsAName(x[0], ctx.item) || (isNoWord(x[0], ctx.item) && ACTS_AS_ONE.test(told.slice(x.index + x[0].length)))) && !isAPlace(x[0], ctx.item) && !A_BODY.test(before + x[0]) && !isAPerson(x[0], ctx.item); });
/** "The Vega pump", "its Lima plant": a thing with a name, and no one who does anything. */
const isAThingsName = (name, text) => cased(`\\b(?:[Tt]he|[Ii]ts|[Aa]n?) (?:[a-z]+ )?${escaped(name)} ${any(WORDS.thing)}\\b(?!'| (?:the|its|an?|some|all|more|\\d))`).test(text);
const A_THING_ALONE = rx(`^${any(WORDS.thing)}$`);
const doesSomething = (name, item) => [...item.matchAll(DOES)].some((m) => m[1] === name && !A_THING_ALONE.test(m[0].slice(name.length + 1)));
/** Two or more places or parties to choose from: "in Ohio or Texas", "to Halden, Orrin or a fund", "in Ohio or in Texas". What is done stands, only where or with whom is open. */
const A_CAPITAL_NAME = '\\p{Lu}[\\p{L}\\p{N}&\'._-]*(?: (?:(?:&|of) )?\\p{Lu}[\\p{L}\\p{N}&\'._-]*)*';
const OPEN_PLACE = cased(`(?<= (?:in|at|near|on|to|from|with|by|for|through|across|outside|of|between|via|around) (?:either )?(?:the )?)(${A_CAPITAL_NAME}(?:, (?:the )?${A_CAPITAL_NAME})*),? or (?:(?:in|at|near|on|to|from|with|by|for|through|across|outside|via|around) )?(?:the )?(${A_CAPITAL_NAME})`, 'g');
/** "Will close stores or depots": two things without a word before them, and no "in", "for" or "with" on the way. */
const TWO_BARE_THINGS = rx(`^(?:(?!\\b(?:in|at|near|on|to|from|with|by|for|through|across|outside|of|between|via|around|as|when|while|if|that|which|who)\\b)[^,;:])*? or (?!(?:more|less|fewer|so|both|better|years|months|weeks|days|hours|${A_NUMBER})\\b)(?:[a-z-]+ )?[a-z]+s\\b`);
/** "To cut costs or raise cash": two aims of one act. */
const TWO_AIMS = / to (?!(?:its|the|an?|one|two|three)\b)[a-z]+ [^,;]*? or [a-z]+ (?!(?:its|the|an?)\b)[^,;]*/g;
/** Is the act told as one of two: "will close its depot or its mill", "will either close it or sell it"? "Will repair or replace the pumps" is one act by two verbs. */
const tellsOneOfTwo = (m, verbs, { item, sentence }, object) => {
  if (ORS.test(sentence)) return false;
  const lead = m[0].match(/^\S+ (.*?),? or (?:(?:also|then|later|instead) )?\S+(?: \S+)?$/)?.[1];
  const behind = item.slice(m.index + m[0].length).split(SENTENCE_END)[0].replace(rx(`^ or (?:${verbs.join('|')})\\b`), '').split(ACT_ENDS)[0].split(THE_NEXT_ONE)[0];
  if (lead !== undefined && !rx(`^(?:${verbs.join('|')})$`).test(lead)) return true;
  // "a plant in Ohio or Texas": the sentence may tell the plant, and neither place
  return [...behind.matchAll(OPEN_PLACE)].some(([both]) => namesIn(object).some((name) => isNamed(namesIn(both), name))) || OR_ANOTHER.test(behind.replace(OPEN_PLACE, 'there').replace(TWO_AIMS, '')) || TWO_BARE_THINGS.test(behind);
};
/**
 * Does the item print this act as one still to come: a verb of its kind, by the same company, and near it a word of what it is
 * done to? A past "cut 300 jobs", a "may cut" and a "will not cut" print no "will cut", and "will close its plant" prints no
 * "will close the gap". `form` is how the sentence tells it ("will not close"), `doer` who does it.
 */
function itemPrints(verb, ctx, { object = '', form = '', doer = null } = {}) {
  const { item, sentence } = ctx;
  // "will pay $6 billion for a rival" is printed by "agreed to buy a rival for $6 billion"
  const kinds = WORDS.acts.filter((kind) => listOf(kind).includes(verb.toLowerCase()));
  const verbs = listOf(verb, ...kinds, ...(/^pay$/i.test(verb) && /\bfor\b/i.test(object) ? ['buy, acquire, purchase'] : []));
  const things = thingsOf(object);
  const near = (m) => item.slice(Math.max(0, m.index - 160), m.index + m[0].length + 200);
  // "will spin off its parts unit and sell its valve unit": the next act of its kind goes with the same "will"
  const andNext = rx(`^(?:(?!\\b${any(WORDS.say)}\\b)(?:[^.;:]|(?<=\\b[a-z])\\.|(?<=\\d)\\.(?=\\d))){1,260}?(?:,|,? and|,? or)(?: (?:also|then|later|instead))? (?:${verbs.join('|')})\\b`);
  const withTheNext = (m) => { const all = [m]; for (let n; (n = item.slice(m.index + all.at(-1)[0].length).match(andNext));) all.push({ 0: `${all.at(-1)[0]}${n[0]}`, index: m.index }); return all; };
  const asPlanned = (m) => {
    const whole = item.slice(0, m.index).split(SENTENCE_END).at(-1);
    const head = whole.replace(SET_BESIDE, '');
    const rest = item.slice(m.index + m[0].length).split(SENTENCE_END)[0];
    const isTo = /^to\b/i.test(m[0]);
    const clause = head.split(NEW_CLAUSE).at(-1);
    const over = overIt(clause, isTo) + m[0];
    if (TURNED.test(over) !== TURNED.test(form) || DOUBTED.test(over) || ONLY_ALLOWED.test(over) || TAKEN_BACK.test(rest)) return false;
    const beside = [...[...whole.matchAll(SET_BESIDE)].map((x) => x[1]), ...piecesBehind(rest)];
    if (beside.some((x) => A_GUESS_BESIDE.test(x))) return false;
    const led = head.split(': ').slice(0, -1).join(': ');
    if ((led.match(A_RUMOR) ?? []).some((w) => !sentence.toLowerCase().includes(w.toLowerCase())) || onADraft(`${led} ${clause} ${rest.split(', ')[0]}`, sentence)) return false;
    if ((startsOnAnOutsidersWord(`${led} ${clause}`, item) || head.split(', ').some((x) => OPENS_ON_WHOSE_WORD.test(x.trim()) && isOutsidersPiece(x, item)) || beside.some((x) => isOutsidersPiece(x, item))) && !tellsWhoseWord(sentence, item)) return false;
    if (UNDER_WHAT.test(whole) && A_REQUEST.test(item.slice(0, m.index).split(SENTENCE_END).at(-2) ?? '') && !A_REQUEST.test(sentence)) return false;
    if (/\bleav(?:e|ing)$/i.test(m[0]) && /\b(?:alone|as (?:it|they) (?:is|are)|untouched|intact|unchanged|in place|open|running)\b/i.test(rest)) return false;
    const opened = openedOnADoubt(head);
    if (opened !== undefined && !sentence.toLowerCase().includes(opened.toLowerCase())) return false;
    if (A_WISH.test(over) && !A_WISH.test(form)) return false;
    if (/^would\b/i.test(m[0]) && !SAID_IT_WOULD.test(`${head}${m[0]}`) && !/\bwould\b/i.test(sentence)) return false;
    if ((OPENS_ON_A_CONDITION.test(head.split(': ').at(-1)) || A_CONDITION.test(rest.split(SOMETHING_ELSE_TOLD)[0])) && !A_CONDITION.test(sentence)) return false;
    const before = head.trimEnd();
    const [its, told] = [ITS_PLAN_TO, TOLD_TO].map((lead) => before.search(lead));
    // the nearer of the two; with neither, a name right before it: the headline "Halden to Build Plant"
    if (isTo && !(its > told || (its < 0 && told < 0 && /(?:^|[\s"'(])\p{Lu}[\p{L}\p{N}&'._-]*$/u.test(before)))) return false;
    if (doer === null) return true;
    // another company's plan is not this one's, and neither is a rival's or the town's
    const who = (isTo && its >= 0 ? before.slice(0, its).replace(/\b(?:is|are|was|were) $/, '') : before).trimEnd();
    if ((doer.who === 'own' || doer.who === 'short') && NOT_THE_COMPANY.test(who)) return false;
    const s = subjectOf(who, ctx);
    const by = s.who === 'it' || s.who === 'and' ? whoseIt([clause, head], ctx) : s;
    const isOwn = (one) => one.who === 'own' || one.who === 'short' || (one.name ?? '').split(' ').includes(CO);
    // nobody right before it: whoever the sentence names up to here ("Y's board backed a plan to close"), when that is no one but others
    // "X and Halden agreed to develop a chip": the other one's act as well
    if (!isOwn(doer) && doer.name !== undefined && TOGETHER.test(isTo && its >= 0 ? before.slice(0, its).trimEnd() : before)) return before.includes(doer.name);
    if (by.who === null && /^["'\s]*(?:it|they)\b/i.test(head) && isAnothersSentence(item.slice(0, m.index).split(SENTENCE_END).slice(0, -1), ctx)) return !isOwn(doer);
    if (by.who === null && isOwn(doer) && isAnothersThing(m.index, ctx)) return false;
    if (by.who === null) {
      // "It will pay Halden $40 million and will build a plant": behind an "and" it is whoever does the first, and no one it is done to
      const lead = s.who === 'and' || s.who === 'it' ? head.split(ITS_FIRST_VERB)[0] : head;
      const names = [...lead.matchAll(A_NAME)].filter((x) => !BEHIND_A_PREPOSITION.test(lead.slice(0, x.index))).map((x) => x[0].replace(/'s$/, '').replace(/^(?:The|Its|An?) (?=\p{Lu})/u, '')).filter((n) => !SMALL_WORDS.has(n.toLowerCase()) && usedAsAName(n, item) && !OF_THE_CROWD.test(n) && !A_KIND_OF_PEOPLE.test(n) && !isAPerson(n, item) && !(isAThingsName(n, lead) && !doesSomething(n, item)));
      return !isOwn(doer) || names.length === 0 || names.some((n) => n.split(' ').includes(CO) || /^the company$/i.test(n) || ctx.isOwn(n));
    }
    return isOwn(by) ? isOwn(doer) : !isOwn(doer) && (doer.name === undefined || by.name.includes(doer.name) || doer.name.includes(by.name));
  };
  const A_PLAN = '\\b(?:plan|plans|planned|planning|proposed|announced|agreed|is|are|considering|considers)\\b';
  // "will hold output flat and return cash" prints a "will return" too
  // "wants to raise its rates" is printed by "asked the state to let it raise its rates"
  const asked = A_WISH.test(form) ? `\\b(?:let|allow|permit)(?:s|ting|ing)? (?:it|${COMPANY}) (?:to )?(?:${verbs.join('|')})\\b|` : '';
  return [...item.matchAll(each(`${asked}\\b(?:will|'ll|won't|would|to|shall)\\b(?:${BETWEEN}|(?:(?!\\b${any(WORDS.say)}\\b)(?:[^.;:]|(?<=\\b[a-z])\\.|(?<=\\d)\\.(?=\\d))){1,260}?(?:,|,? and|,? or)(?: (?:also|then|later|instead))?) (?:${verbs.join('|')})\\b|\\b(?:will|'ll|would|to)\\b${BETWEEN} (?:start|begin|resume|restart) ${ingOf(...verbs)}\\b|\\b(?:will|'ll|to|shall)\\b (?:(?!\\b${any(WORDS.say)}\\b)(?:[^.;:]|(?<=\\d)\\.(?=\\d))){1,140}?, (?:(?:and|also|while|thus|thereby) )*${ingOf(...verbs)}\\b|${A_PLAN}(?:(?!${A_PLAN}| to (?:${verbs.join('|')})\\b)[^.;]){0,40}\\b${ingOf(...verbs)}\\b`))].flatMap(withTheNext).filter(asPlanned)
    .some((m) => (things.length === 0 || things.some((same) => cased(`(?<![\\p{L}\\p{N}])(?:${same.map((w) => escaped(w)).join('|')})`, 'i').test(near(m)))) && isDoneToIt(verb, object, ctx, m.index, m.index + m[0].length, verbs)
      && !isAnotherOne(object, ctx, objectBehind(ctx, m.index + m[0].length, verbs), m.index) && !tellsOneOfTwo(m, verbs, ctx, object) && !isStoppedOtherwise(verb, `${m[0].split(' ').slice(-2).join(' ').replace(/^.*[,;] /, '')} ${ofTheAct(behindIt(item, m.index + m[0].length))}`, sentence));
}
/** Where the first act of a list has its verb: whoever stands before it does them all. */
const ITS_FIRST_VERB = rx(` (?<!\\b(?:the|an?|its|their|this|that|new) )(?:${any(WORDS.modal, WORDS.past, WORDS.either)}|is|are|was|were|has|have|had|plans?|agreed|\\w+(?<!e)ed)\\b`);
/** Someone else, with no name, right before the act or right before the "it" that does it: "a rival will", "the town plans to", "dealers said they will". Never "the deal with a rival will". */
const NOT_THE_COMPANY = rx(`(?<!\\b(?:with|to|from|for|of|by|at|in|on|and|or|than|between|against) )(?<![\\w'-])(?:(?:an?|another|one|its|the other) (?:${NOT_BEHIND}[\\w'-]+ ){0,3}?${any('rival, competitor, peer, dealer, supplier, customer, retailer, builder, maker, company, firm, bank, lender, buyer, seller, holder, investor, broker, analyst, fund, chain, carrier, airline, union, landlord, partner')}`
  + `|the (?:${NOT_BEHIND}[\\w'-]+ ){0,2}?${any('union, town, city, county, state, government, rival, competitor, supplier, customer, landlord, buyer, seller, dealer, partner')}`
  + `|(?:(?:the|its|some|many|most|several|two|three|other) )?(?:${NOT_BEHIND}[\\w'-]+ ){0,2}?${any('dealers, analysts, brokers, traders, investors, holders, shareholders, builders, retailers, suppliers, customers, shoppers, consumers, workers, unions, banks, funds, owners, buyers, sellers, rivals, competitors, peers, farms, farmers, households, families, homeowners, makers')})`
  + `(?:$| (?:(?:also|has|have|had|later|now|each|all) )*(?:${SAID_SO}|plans?|agreed)(?: that)? (?:it|they)$)`);
const TOGETHER = cased(`(?:^|[\\s"'(])(?:${CO}|[Tt]he company) and (?:the )?\\p{Lu}[\\p{L}\\p{N}&'._ -]*$`);
/** An act the item tells in other words: of the thing it is done to ("goes on sale", "payable"), or as a thing ("a $4 billion buyback"). By kind of act. */
const TOLD_OTHERWISE = [
  ['sell, launch, introduce, release, roll out, bring out, offer, ship, deliver, unveil, put', '\\b(?:go|goes|going|be|put) on sale\\b|\\b(?:will|to) (?:be (?:sold|available|released|launched|offered)|debut|arrive|ship(?! (?:its|the|an?|some|more|all|about|nearly|over|up to|at least|new|\\$?\\d|(?!(?:as|this)\\b)\\w+s\\b))|hit (?:stores|shelves))\\b|\\bavailable (?:in|from|on|at|starting|by|next)\\b'],
  ['pay', '\\b(?:holders|shareholders|stockholders|investors|owners) (?:will |are to )?(?:also |each )?(?:receive|get|be paid|collect)\\b[^.;]{0,40}\\bdividend\\b|\\bdividend\\b(?=[^;]{0,80}\\bpayable\\b)|\\b(?:declared|approved|announced|raised|increased|lifted|boosted|kept|held|set)\\b[^.;]{0,40}\\bdividend\\b'],
  ['buy back, repurchase, return', '\\b(?:buybacks?|(?:share|stock) repurchases?|repurchase (?:plan|program))\\b'],
  ['send, submit, provide, hand over', '\\b(?:letters?|notices?|checks|payments) (?:will )?(?:goe?s? out|be (?:sent|mailed))\\b'],
  ['close, shut, shut down, shutter, idle, mothball', '\\b(?:planned|coming|announced) (?:closure|closing|shutdown)\\b|\\b(?:closure|closing|shutdown) (?:is (?:set|due|planned)|will|comes|takes)\\b'],
  ['cut, lay off, eliminate, dismiss, reduce, trim', '\\b(?:planned|announced|coming) (?:layoffs|job cuts|cuts)\\b|\\b(?:layoffs|job cuts|cuts) (?:are (?:set|due|planned)|will|start|begin|come)\\b'],
  ['cut, reduce, trim, lower, slow', '\\b(?:will|to|plans to) (?:slow|cut|reduce|trim|lower)\\b[^.;]{0,40}\\b(?:production|output|spending|hiring|construction)\\b'],
  ['split', '\\b\\d+-for-\\d+\\b'],
  ['launch, introduce, release, roll out, bring out, open, reopen, start, begin, resume, ship, deliver, sell', '\\b(?:launches|ships|arrives|debuts|opens|reopens|starts|begins|resumes) (?:[\\w-]+ ){0,3}?(?:in|on|by|at|next|this)\\b'],
  ['close, shut, shut down, shutter, end, stop', '\\b(?:closes|shuts|ends|stops) (?:[\\w-]+ ){0,3}?(?:in|on|by|at|next|this)\\b'],
  ['join', `\\b(?:joins (?:[\\w&-]+ ){1,4}?(?:in|on|next|this)|(?:will|to) add ${CO} to|adds ${CO} to)\\b`],
  ['launch, introduce, release, roll out, bring out, open, start, deliver, ship, build', '\\b(?:delay|postpone|push|move|put)(?:s|ed|d|ing)?\\b(?: (?:back|off))?[^.;]{0,50}\\b(?:to|until|till) (?:(?:early|late|the|next) )?(?:\\d{4}|spring|summer|fall|autumn|winter|January|February|March|April|May|June|July|August|September|October|November|December|(?:first|second|third|fourth) (?:quarter|half))\\b'],
  ['give, offer, provide, refund, pay', '\\b(?:can|may|will) (?:choose|get|receive|ask for|claim)\\b[^.;]{0,25}\\b(?:refunds?|credits?|replacements?|repairs?|vouchers?)\\b'],
  ['spin off, separate', '\\bspin-?offs?\\b'],
  ['join, replace', '\\b(?:will|to) be added to\\b'],
  ['launch, start, open, introduce, release, deliver, ship, build, finish, complete', '\\b(?:next|first|second|planned|coming) (?:[\\w-]+ ){0,2}(?:launch|opening|delivery|deliveries|shipment)\\b[^.;]{0,30}\\b(?:is|are|will|in|due)\\b|\\b(?:is|are) due (?:in|by|on|next|this|early|late)\\b'],
  ['start, begin, resume, restart, stop, halt, end, finish, complete', '\\b(?:construction|work|production|drilling|testing|shipments|deliveries|sales|service|flights|operations|building|mining|trials?|tests?|talks|hiring|clean-?up|repairs) (?:(?:will|(?:is|are) (?:due|set|scheduled|expected|planned) to) )?(?:start|begin|resume|restart|end|finish|stop)s?\\b(?! (?:with|in the red|weak|strong)\\b)'],
];
/** And told of the thing it is done to: "existing policies will be renewed" prints "will renew existing policies". Whose act it is stands in no other name behind it. */
const TOLD_OF_THE_THING = each(`\\b(?:will|(?:is|are) (?:due |set |scheduled )?to) (?:also |then |later |\\w+ly )?be (?:\\w+ly )?(\\w+${SMALL_WORD})(?![\\w-])`);
const EVERY_ACT = actsOf(...WORDS.acts);
/** Those by one of these verbs. "Will be opened up" is an "open": only a small word that makes another act of it counts. */
const passivesOf = (verbs, { item }) => { const kinds = actsOf(...verbs); return [...item.matchAll(TOLD_OF_THE_THING)].filter((m) => kinds.has(EVERY_ACT.has(stemOfAct(m[1])) ? stemOfAct(m[1]) : stemOf(m[1].split(' ')[0]))); };
const BY_ANOTHER = cased(`^ by (?:${OTHERS}|${any('dealers, suppliers, customers, retailers, rivals, lenders, banks, regulators, unions')}\\b|(?!(?:${CO}|${CALENDAR})\\b)\\p{Lu})`);
/** What stands beside a thing and is not it: ", not the Lima plant,", "next to the Lima plant", "larger than the Lima plant"; and what is told of another time, or for another's sake. */
const BESIDE_IT = cased(`(?:,| -| \\()? (?:(?:and|but|though) )?(?:not|nor|rather than|instead of|in place of|unlike|except|excluding|other than|apart from|near|next to|close to|across from|which|who|(?<!\\b(?:more|less|fewer) )than|(?:before|after|while|whereas|until|since|because|now that|ahead of)|to (?:make room for|protect|save|spare|help))\\b[^,;)]*[,)]?`, 'g');
const LAST_VERB = rx(`^.*(?<!\\b(?:its|the|an?|their|this|that|these|those|each|every|some|all|both|no|any|\\d[\\d,.]*) )\\b(?:${any(WORDS.say, WORDS.past, WORDS.either, WORDS.modal)}|is|are|was|were|has|have|had|that|\\w+(?<!e)ed),? `);
/** "The site", "it", "both": named in the sentence before. */
const A_WORD_FOR_IT = /^ *(?:it|they|both|all|(?:the )?(?:first|last|rest|others?|new ones?|ones?)(?: (?:ones?|of (?:it|them|these|those|the \w+)))?|(?:the|both|all|that|this|these|those) (?:site|unit|business|company|plant|two|pair|building|property|facility|product|model|work|project|deal|move|pumps?|stores?|jobs?)s?|which|that)? *$/i;
/** "Under the plan, | the Lima plant will be closed", "In May, | …". */
const OPENS_BEFORE_IT = /^ *(?:(?:under|in|at|on|by|after|before|as|with|for|from|since|because|when|while|although|though|despite|starting|beginning|once|if|to|instead|also|then|later|next|separately|meanwhile)\b[^,;]*,|(?:and|but|so)) (?=(?:the|its|an?|both|all|each|two|three|four|\p{Lu}|\d)\b)/iu;
const FIRST_VERB = rx(` (?:${any(WORDS.say, WORDS.past, WORDS.either, WORDS.modal)}|is|are|was|were|has|have|had|\\w+(?<!e)ed) `);
const SHARES_ITS_SUBJECT = /(?:,| and| but| so| then)+ *$/i;
/** What stands right before a verb of the item: the thing or the things it is told of. */
function subjectBefore(at, { item }) {
  const lead = ` ${item.slice(0, at).split(SENTENCE_END).at(-1)}`.replace(/,? (?:which|that|who) $/, '').replace(/ (?:is|are|was|were)(?: \w+)? $/, '').replace(OPENS_BEFORE_IT, ' ');
  const beside = lead.replace(BESIDE_IT, '');
  // "The plant is old and | will be closed" goes on with the plant; "… is slow, and the hose unit": only a list has more than its last one
  return (SHARES_ITS_SUBJECT.test(beside) ? beside.split(FIRST_VERB)[0] : beside.replace(LAST_VERB, ' ')).trimEnd().split(/(?<=[\p{L}\d]),? (?:and|but|so) (?=(?:the|its|an?|both|\p{Lu}|\d))/u).filter((one, i, all) => i === all.length - 1 || /^ *(?:the|its|an?|both|\p{Lu}|\d)/u.test(one)).join(' and ');
}
/** Is a passive of the item, or what a thing does by itself, told of this thing: "the Salem depot, not the Lima plant, will be closed" is not told of the plant? */
function isItsSubject(thing, m, ctx) {
  const heads = headsOf(` ${thing.trim()}`);
  if (heads.length === 0) return true;
  const own = subjectBefore(m.index, ctx);
  if (/\b(?:or|either)\b/i.test(own) && !ORS.test(ctx.sentence)) return false;
  if (A_WORD_FOR_IT.test(own) && !heads.some((one) => holdsWord(own, one))) return heads.some((one) => holdsWord(ctx.item.slice(0, m.index).split(SENTENCE_END).slice(-2).join(' '), one));
  return heads.some((one) => holdsWord(own, one)) && !isAnotherOne(` ${thing.trim()}`, ctx, ` ${own.trim()}`, m.index);
}
/** "The Lima plant will be closed", where the item tells by that verb of something else only: "will close its Salem depot and keep the Lima plant". With no such verb it tells it in other words. */
function isToldOfAnother(thing, participle, part, ctx) {
  const stem = stemOf(participle);
  const verb = listOf(...WORDS.acts).find((v) => /^[a-z]+$/.test(v) && stemOf(v) === stem);
  if (verb === undefined) return false;
  const verbs = listOf(verb, ...WORDS.acts.filter((kind) => listOf(kind).includes(verb)));
  const passives = passivesOf(verbs, ctx);
  if (passives.length === 0 && !rx(`\\b(?:will|would|shall|to)\\b[^.;]{0,160}\\b(?:${verbs.join('|')})\\b`).test(ctx.item)) return false;
  return !passives.some((m) => isSettledAt(m.index, part, ctx) && isItsSubject(thing, m, ctx)) && !itemPrints(verb, ctx, { object: ` ${thing.trim()}` });
}
/** Does the item tell the act that way, near a word of what it is done to, and as no other company's? One it finished, stopped or dropped is none to come. */
function itemTellsOtherwise(verb, object, ctx) {
  const things = thingsOf(object);
  const told = [...TOLD_OTHERWISE.filter(([kind]) => listOf(kind).includes(verb.toLowerCase())).flatMap(([, form]) => [...ctx.item.matchAll(each(form))]).map((m) => [m, /\bbe \w+$|\bon sale$|\b(?:debut|arrive|ship)$/i.test(m[0])]),
    ...passivesOf([verb, ...WORDS.acts.filter((kind) => listOf(kind).includes(verb.toLowerCase()))], ctx).map((m) => [m, true])];
  return told.some(([m, isPassive]) => {
    const head = ctx.item.slice(0, m.index).split(SENTENCE_END).at(-1);
    const by = whoseIt([head.split(NEW_CLAUSE).at(-1), head], ctx);
    if (!isSettledAt(m.index, '', ctx) || /\b(?:complet|finish|end|suspend|halt|paus|dropp|stopp|scrapp|cancel)\w*(?: [\w$.,'-]+){0,5} ?$/i.test(head) || (by.who === 'other' && !by.name.split(' ').includes(CO) && usedAsAName(by.name.replace(/'s$/, ''), ctx.item) && !(isPassive && isAThingsName(by.name, head)))) return false;
    const before = ctx.item.slice(0, m.index).split(SENTENCE_END);
    const near = `${GOES_ON_WITH.test(head) ? before.at(-2) ?? '' : ''} ${head}${m[0]}${m[0].endsWith('.') ? '' : ctx.item.slice(m.index + m[0].length).split(SENTENCE_END)[0]}`;
    if (isAnothersThing(m.index, ctx) || BY_ANOTHER.test(ctx.item.slice(m.index + m[0].length))) return false;
    if (isPassive) return isItsSubject(object, m, ctx);
    return things.length === 0 || things.some((same) => holdsWord(near.replace(BESIDE_IT, ''), same));
  });
}
/** Courts, agencies and lawmakers: one of them is not another. */
const KINDS_OF_BODY = ['court, courts, judge, judges, justice, justices, jury, tribunal, magistrate, arbitrator', 'agency, agencies, regulator, regulators, commission, commissioners, department, ministry, bureau, authority, watchdog, fda, ftc, sec, fcc, epa', 'senate, congress, lawmakers, senators, parliament, legislature, voters'].map((kind) => wordsOf(kind));
/** What an official body's act is about, without the word that leads to it. */
const aboutOf = (behind) => behind.replace(/^ (?:on|over|about|with|to (?:decide|rule|vote) on)(?= )/i, '');
/** Is this what the body's act in the item is about: "will rule on the pump in May, before the valve" sets no date for the valve? */
function isAboutIt(m, verbs, behind, ctx, { form, body, part }) {
  if (TURNED.test(m[0]) !== TURNED.test(form) || !isSettledAt(m.index, part, ctx)) return false;
  const lead = ctx.item.slice(0, m.index).split(SENTENCE_END).at(-1).split(NEW_CLAUSE).at(-1);
  const [theirs, its] = [body, lead].map((text) => KINDS_OF_BODY.findIndex((kind) => keyWords(text).some((w) => kind.has(w))));
  if (theirs >= 0 && its >= 0 && theirs !== its) return false; // "a judge will rule on the valve" sets no date for the agency
  const heads = headsOf(aboutOf(behind));
  const own = aboutOf(objectBehind(ctx, m.index + m[0].length, verbs).split(A_SIDE_THOUGHT)[0]).replace(BESIDE_IT, '');
  const itsOwn = headsOf(own);
  if (heads.length === 0 || itsOwn.length === 0 || heads.some((one) => holdsWord(own, one))) return heads.length === 0 || itsOwn.length === 0 || !isAnotherOne(aboutOf(behind), ctx, own, m.index);
  // "will rule on the matter": what that is stands before it
  return itsOwn.every((one) => /^(?:it|them|case|cases|matter|matters|issue|issues|deal|plan|dispute|question|request|application|appeal|suit|lawsuit|petition|proposal|filing|motion|merger|purchase|takeover|sale)$/.test(one[0])) && heads.some((one) => holdsWord(ctx.item.slice(0, m.index), one));
}
const itemPrintsTheBodys = (verb, ctx, behind, { form, body, part }) => (/^(?:rule|decide)$/i.test(verb) ? ['rule', 'decide'] : [verb]).some((does) => itemPrints(does, ctx, { form })
    && [...ctx.item.matchAll(each(`\\b(?:will|would|shall|to)\\b${BETWEEN} ${does}\\b`))].some((m) => isAboutIt(m, [does], behind, ctx, { form, body, part })))
  || [...ctx.item.matchAll(each(`(?<!\\b(?:will|to|would|not|also|then) )\\b${listOf(WORDS.bodyActNoun)[listOf(WORDS.bodyAct).indexOf(verb.toLowerCase())]}s?\\b[^.;]{0,40}\\b(?:due|set|scheduled|planned|expected|in|on|by|for|next)\\b`))].some((m) => {
    // "a decision on the pump is due in May" sets no date for the valve
    const its = headsOf(aboutOf(ctx.item.slice(m.index).split(SENTENCE_END)[0].replace(/^\w+/, '').split(LAST_VERB)[0]));
    const heads = headsOf(aboutOf(behind));
    return heads.length === 0 || its.length === 0 || its.some((one) => heads.some((other) => one.some((w) => other.includes(w)))) || heads.some((one) => holdsWord(ctx.item.slice(0, m.index), one));
  });

// ------------------------------------------------------------------------ plain company news, given back as its item prints it

/**
 * PLAIN WAYS TO TELL COMPANY NEWS that are refused for a word in them ("forecast", "due", "will", "valued"). Each is a closed form of
 * the WHOLE sentence, and ONE WHOLE SENTENCE of the item has to tell the same, closed as well: whatever else stands in it, before or
 * behind ("a rival's …", "…, according to UBS", "… but only if tariffs stay"), is another thing told, and nothing is given back. A
 * sentence that is none of these, or that no sentence of its item tells so, is read like every other one.
 *   beside its own forecast   "X said washer orders rose 9%, above its own 4% to 6% forecast"
 *   its forecast was moved    "the full-year sales forecast was raised to $17 billion": the passive hides whose it is, so the item tells it
 *   moved, and a second fact  "X raised its full-year sales forecast, and washer orders rose"
 *   what a deal is worth      "X signed a three-year contract, valued at more than $400 million, with a home builder"
 *   final results are due     "preliminary sales rose 7%, with final results due later this month"
 *   another one's own plan    "Lowe's said it will cut its orders from X": the one who speaks is the one who acts
 */
const ITS_OWN = `(?:its|${CO}'s|the company's)(?: own)?`;
const OUTLOOK = any(WORDS.outlook);
/** An amount as news tells it: "9%", "$17 billion". */
const MUCH = '\\$?\\d+(?:[.,]\\d+)*%?(?: (?:million|billion|trillion))?';
/** "X said", "the item reports that": nobody else may tell it. */
const AS_NEWS = `^(?:(?:${OWN}|(?:the|this) (?:news )?${any(WORDS.paper)}) (?:also )?${SAYS} (?:that )?)?`;
/**
 * Which way a result went, and what a company does with its own forecast, as the past and the passive tell it. The first of each kind
 * is the plain verb and may stand for the item's other ones: "rose" for "jumped", never "jumped" for "rose".
 */
const WENT = Object.freeze(['rose, grew, climbed, jumped, gained, increased', 'fell, dropped, slipped, declined']);
const BY_SO_MUCH = ` (?:by )?(?<much>${MUCH})`;
const aResult = (much) => `(?<what>(?:[\\w'&.-]+ ){1,5}?)(?<went>${any(...WENT)})${much}`;
const SOME_RESULT = aResult(`(?:${BY_SO_MUCH})?`);
const MOVES_IT = Object.freeze(['raised, lifted, boosted, increased', 'cut, lowered, trimmed, reduced, slashed', 'kept, held, maintained, reaffirmed, reiterated, repeated, confirmed, backed']);
/** The verbs by which the item may tell what this one tells. */
const verbsFor = (kinds, verb) => { const kind = kinds.find((words) => listOf(words).includes(verb.toLowerCase())); return kind.startsWith(verb.toLowerCase()) ? any(kind) : verb; };
const TO_SO_MUCH = `(?: (?:to|from|by|at) ${MUCH}){0,2}`;
/** When something is due: "later this month", "in May", "by the end of the year". Never "due to be better". */
const A_TIME_TOLD = `(?:(?:in|on|by|from|over|through|starting|beginning|early|late|later|next|this|last|the|end|of|mid|first|second|third|fourth|fiscal|coming|two|three)[ -])*(?:${CALENDAR}|year|quarter|half|months?|weeks?|days|spring|summer|fall|autumn|winter|20\\d\\d)(?: \\d{1,2})?`;
const BESIDE_ITS_FORECAST = rx(`${AS_NEWS}${aResult(BY_SO_MUCH)}, (?<side>above|below) ${ITS_OWN} (?<range>${MUCH} to ${MUCH}) ${OUTLOOK}[.!]?$`);
const IT_WAS_MOVED = rx(`${AS_NEWS}(?:${SOME_RESULT},? and (?:that )?)?(?:the|${ITS_OWN}) (?<which>(?:[\\w-]+ ){0,4}?)${OUTLOOK} (?:was|were|has been|have been) (?<how>${any(...MOVES_IT)})(?<toWhat>${TO_SO_MUCH})[.!]?$`);
const MOVED_AND_MORE = rx(`^${OWN} (?:has )?(?<how>${any(...MOVES_IT)}) ${ITS_OWN} (?<which>(?:[\\w-]+ ){0,4}?)${OUTLOOK}(?<toWhat>${TO_SO_MUCH}), and ${SOME_RESULT}[.!]?$`);
const FINALS_ARE_DUE = rx(`${AS_NEWS}${SOME_RESULT}, with final results (?:due (?<when>${A_TIME_TOLD})|still to come)[.!]?$`);
/** The deal itself, signed by the company, with the other party on either side of the amount. */
const A_DEAL_SIGNED = rx(`^${OWN} (?:has )?signed an? (?<kind>(?:[\\w-]+ ){0,4}?)(?<thing>contract|deal)(?:,? with (?<party>[^,;]+?))?,? valued at more than (?<worth>${MUCH})(?:,? with (?<orParty>[^,;]+?))?[.!]?$`);

/** A name with no "the", no "'s" and no mark behind it. Days, months, the plan's company and "U.S." are none. */
const plainName = (name) => name.replace(/_/g, '.').split(' ').map((w) => w.replace(/(?:'s|[.'-])+$/, '')).filter((w) => !SMALL_WORDS.has(w.toLowerCase()) && !A_DAY_OR_US.test(w) && !/^(?:U\.?[SK]|EU)$/.test(w)).join(' ');
/** A word with a capital only because a sentence of the item starts on it: this sentence has it in small letters, or starts on it too. */
const isPlainHere = (name, sentence) => sentence.startsWith(name) || cased(`(?<!\\p{L})${escaped(name.toLowerCase())}(?!\\p{L})`).test(sentence);
/** The others a text of the item names beside the plan's company. A place ("in Canada") and whom it deals with ("with Halden") do nothing there. */
const othersIn = (text, ctx) => [...text.matchAll(A_NAME)].filter((m) => m[0].endsWith("'s") || !/\b(?:in|with) (?:the )?$/i.test(text.slice(0, m.index))).map((m) => plainName(m[0]))
  .filter((name) => name !== '' && !ctx.isOwn(name) && (usedAsAName(name, ctx.item) || isNoWord(name, ctx.item)) && !isPlainHere(name, ctx.sentence));
/** Someone else, by a name or by what they are ("a rival", "its biggest customer"). */
function namesAnother(told, ctx) {
  const text = told.replaceAll(`${CO}'s `, 'its ');
  return othersIn(told, ctx).length > 0 || [...text.matchAll(ONE_OF_THEM)].some((x) => !BEHIND_A_PREPOSITION.test(text.slice(0, x.index)));
}
/** The item's sentences, whole and with their marks: a semicolon ends none. The company stands in them by its name, also where the item writes it short ("Ford", "Disney"). */
const wholeSentences = ({ item, isOwn }) => cutAt(item, EACH_SENTENCE).filter(({ at }) => !/;["')]* ?$/.test(item.slice(0, at))).map(({ at }, k, all) => item.slice(at, all[k + 1]?.at).trim()
  .replace(A_NAME, (name) => { const short = name.replace(/(?:'s|[.'-])+$/, ''); return isOwn(short) ? name.replace(short, CO) : name; }));
/** "X raised", "X has signed": the sentence starts on the plan's company as the one who acts. "X's dryer unit had" and "X dealers said" tell of somebody else. */
const startsOnIt = (told) => [...told.matchAll(DOES)].some((m) => m.index === 0 && m[1] === CO && !A_THING_ALONE.test(m[0].slice(CO.length + 1)));
/**
 * Is this the plan's company's own news? Not where the sentence names another. Where it names nobody ("the company", "it", a bare
 * result), the sentence right before it has to start on the plan's company and name no other: behind "a start-up signed a deal with
 * X", "it" may be the start-up. For a sentence that opens the item, the first one that names anybody has to.
 */
function isItsOwnNews(all, k, ctx) {
  if (namesAnother(all[k], ctx)) return false;
  if (all[k].includes(CO) && !/^(?:it|the company)\b/i.test(all[k])) return true;
  const by = k > 0 ? all[k - 1] : all.find((told) => told.includes(CO) || namesAnother(told, ctx));
  return by === undefined || (startsOnIt(by) && !namesAnother(by, ctx));
}
/** Does one sentence of the item tell this from its first word to its last, as news of the plan's company? A question does not, and neither do words in quotation marks. */
function tells(form, ctx) {
  const whole = rx(`^${form}[.!]?$`);
  const all = wholeSentences(ctx);
  return all.some((told, k) => whole.test(told) && isItsOwnNews(all, k, ctx));
}
/** "On Monday", "in a filing": an item may say when and where it was told, and the fact stays the same. */
const ON_THE_DAY = `(?: (?:(?:on|late|early|last|this) )*(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day| in a (?:filing|statement|release|letter))*`;
const IT_SAID = `${OWN} (?:said|says)${ON_THE_DAY} (?:that )?`;
/** This result, in the item's sentence: the same words, the same way and by as much. */
const resultIn = ({ what, went, much }) => `(?:(?:the|${ITS_OWN}) )?${escaped(what.trim().replace(rx(`^(?:the|${ITS_OWN}) `), ''))} ${verbsFor(WENT, went)}${much === undefined ? `(?: (?:by )?${MUCH})?` : ` (?:by )?${escaped(much)}`}`;
/** "…, above the 4% to 6% the company had forecast". "It had forecast" and "its own forecast" are the company's only behind "X said". */
const besideForecast = (result, side, range) => `(?:(?:${IT_SAID})?${result}, ${side} the ${range} ${OWN} (?:had )?forecast|${IT_SAID}${result}, ${side} (?:the ${range} it (?:had )?forecast|${ITS_OWN} ${range} ${OUTLOOK}))`;
/** That the company moved its own forecast: this one and no part of it ("its dryer sales forecast"), and to the same amount where the sentence tells one. Only the item need say from what. A bank that "raised X's forecast" moved its own view of it. */
const aMove = (how, which, toWhat) => `(?:${OWN}|it)(?: said${ON_THE_DAY}(?: that)? it)?${ON_THE_DAY} (?:has )?${how} its(?: own)? ${which}${OUTLOOK}${toWhat}`;
const tellsTheMove = ({ how, which, toWhat }, ctx) => tells(`${aMove(verbsFor(MOVES_IT, how), escaped(which), toWhat === '' ? TO_SO_MUCH : `(?: from ${MUCH})?${escaped(toWhat)}(?: from ${MUCH})?`)}(?:, and (?:[\\w'&.-]+ ){1,5}?${any(...WENT)}(?: (?:by )?${MUCH})?)?`, ctx);
const tellsTheResult = (told, ctx) => tells(`(?:(?:(?:${IT_SAID})?|${aMove(any(...MOVES_IT), '(?:[\\w-]+ ){0,4}?', TO_SO_MUCH)}, and )${resultIn(told)}|${besideForecast(resultIn(told), '(?:above|below)', `${MUCH} to ${MUCH}`)})`, ctx);
/** That the item signs the same deal: the same company, party and worth, and the same kind. "Supply" may be left out of it, and no other word: "a draft contract" is none yet. */
function printsTheDeal(ctx) {
  const dealIn = (text) => text.toLowerCase().match(A_DEAL_SIGNED)?.groups;
  const termsOf = ({ thing, worth, party, orParty }) => [thing, worth, party, orParty].filter(Boolean).join(', ');
  const told = dealIn(ctx.sentence.replace(/_/g, '.'));
  const all = wholeSentences(ctx);
  return told !== undefined && all.some((text, k) => {
    const its = dealIn(text);
    return its !== undefined && termsOf(its) === termsOf(told) && [its.kind, its.kind.replace(/\bsupply /, '')].includes(told.kind) && isItsOwnNews(all, k, ctx);
  });
}

/**
 * What another company does with its own orders, its own spending and its own shelves. Of the plan's company "its orders" and "spend
 * more" are a result and an amount, and "carry" stands on the list of acts for freight only: put there for goods in stores it would
 * pass without the item. Goods carry a name ("LG washers"): a store that will "carry the cost of tariffs" puts nothing on a shelf.
 */
const ANOTHERS_PLAN = cased(`^(?<name>[\\p{Lu}\\d].*?) (?:(?:said|says) (?:that )?it )?(?<form>will|plans to) (?<verb>${any(...WORDS.acts)}(?= its orders (?:from|with) ${CO}(?![\\p{L}'-]))|spend(?= (?:more|less) on )|carry(?= \\p{Lu}[\\p{L}\\p{N}'&.-]* (?:[\\p{L}\\p{N}'&.-]+ ){0,4}in (?:[\\p{L}\\p{N}-]+ ){0,4}stores?\\b))(?<object> [^,;:()]+?)[.!]?$`);
const GOES_ON_TO_MORE = cased('\\b(?:and|or|but|as|if|unless|because|since|when|while|until|after|before|so|which|who|whose|that|where|than|though|although|despite|amid)\\b| to (?!(?:the )?\\p{Lu})| - ');
const piecesOf = (object) => object.trim().replace(/[.!]+$/, '').toLowerCase().split(/(?<!\b(?:starting|beginning|early|late|later)) (?=(?:from|with|in|on|by|at|for|to|of|over|under|into|through|next|this|last|early|late|later|starting|beginning)\b)/);
/** What a sentence may leave out of it: by how much, and when. Never where, for whom, of what or on what condition. */
const HOW_MUCH_OR_WHEN = rx(`^(?:by ${AN_AMOUNT}%?(?: (?:million|billion))?|${A_TIME_TOLD})$`);
/** And how the item's sentence goes from the name to the act: with no more than that it said so itself ("Lowe's also said on Monday that it will"). "Had said" is a plan of before. */
const ON_ITS_OWN_WORD = `(?:,? ${LEGAL_WORD}[.]?)*(?: (?:also|now|has))*(?: (?:said|says|announced|confirmed)${ON_THE_DAY}(?: that)? it (?:will|plans to|would)| (?:will|plans to))`;
function printsTheirPlan({ name, form, verb, object }, ctx) {
  const who = subjectOf(name, ctx, form);
  if (who.who !== 'other' || who.name !== name.replace(/^The /, '').replace(A_LEGAL_ENDING, '') || !usedAsAName(who.name, ctx.item.replace(SET_BESIDE, '')) || GOES_ON_TO_MORE.test(object)) return false;
  const whole = cased(`^(?:The )?${escaped(who.name)}${ON_ITS_OWN_WORD} ${escaped(verb)}(?<rest> .+)$`);
  const mine = piecesOf(object);
  return wholeSentences(ctx).some((told) => {
    const its = piecesOf(told.match(whole)?.groups.rest ?? '');
    return mine.every((x) => its.includes(x)) && its.every((x) => mine.includes(x) || HOW_MUCH_OR_WHEN.test(x));
  }) && itemPrints(verb, ctx, { object, form: `${form} ${verb}`, doer: who });
}

const NEWS_AS_PRINTED = Object.freeze([
  [BESIDE_ITS_FORECAST, (told, ctx) => tells(besideForecast(resultIn(told), told.side, escaped(told.range)), ctx)],
  [IT_WAS_MOVED, (told, ctx) => tellsTheMove(told, ctx) && (told.what === undefined || tellsTheResult(told, ctx))],
  [MOVED_AND_MORE, (told, ctx) => tellsTheMove(told, ctx) && tellsTheResult(told, ctx)],
  [FINALS_ARE_DUE, (told, ctx) => tells(`(?:${IT_SAID})?${resultIn(told)}, (?:and final results are|with final results) ${told.when === undefined ? `(?:due ${A_TIME_TOLD}|still to come)` : `due ${escaped(told.when)}`}`, ctx)],
  [ANOTHERS_PLAN, printsTheirPlan],
]);
/** Is this sentence, whole, one of those, and does its item print it? (In one of the two readings a full stop inside a name is a "_".) */
const isNewsAsPrinted = (text, ctx) => { const sentence = text.replace(/_/g, '.'); return NEWS_AS_PRINTED.some(([form, isPrinted]) => { const told = sentence.match(form)?.groups; return told !== undefined && isPrinted(told, { ...ctx, sentence }); }); };

/**
 * WHAT EXCUSES A FORM OF THE FUTURE in one part of a sentence, and nothing else does. One question for each place:
 *   own outlook     the sentence says who said it, right before or right after a verb of saying or expecting; that is the
 *                   plan's company (by its short name too, unless what it says names the company in full: "Morgan
 *                   Stanley" is not "Morgan Stanley Direct Lending Fund"), "the company", or
 *                   another name of the item's that speaks of itself ("its") and does not name the plan's company; no
 *                   one else says or expects anything in that part; and the item holds a word of the outlook lists too
 *   own act         a company will close, open, build, buy… (WORDS.acts), and the item prints an act of that kind as one
 *                   to come, by the same company. After "said it will" the act needs nothing of the item. What hangs on it
 *                   ("… and save millions", "… to lift profit") is asked for on its own: hangsLoose
 *   set act         an official body will rule, decide, vote, hear or meet, and the item prints it
 *   own forecast    a company moved or kept its own
 * And what is set, forecasts no figure of the business, and stands in the item too:
 *   in a job        someone will leave, start, become, lead or be replaced in a job the item names (isInAJob)
 *   planned         a plan told as a thing: "plans a stock split in June"
 *   arranged        an act told by what it is done to: "will be based in Tulsa", "will be added to the index"
 *   of a thing      the company's own act, told of the thing it is done to: "The Iowa plant will close in May" (ofAThing)
 *   set term        what a deal, a recall, a layoff or a grant gives or costs someone, by a closed list of its own (TERMS)
 * These five, and an official body's act, pass only as the item tells them:
 *   as settled      no may, could, would, "expects", "if", no denial and no analyst's word stands over them in the item, unless
 *                   the sentence tells the same doubt (tellsAsSettled). "Said it would" is a plain "will"
 *   nothing added   no word of the sentence's own (addsAWord), no amount and no other company's name (isSet)
 * And they, like a company's own act, are told of the item's own time and number, and in no judged manner (addsATime).
 */
function excusesOf(part, { speakers, start, attributed, covered }, ctx) {
  const foreign = speakers.some((s) => s.who === null);
  const own = speakers.filter((s) => s.who !== null && s.who !== 'officer');
  const ofItself = (who, content) => who === 'own' || (who === 'short' && !content.includes(CO)) || (who === 'other' && /\bits\b/i.test(content) && !NAMES_THE_COMPANY.test(content));
  const outlook = ({ at, end }, aside) => {
    if (foreign || !ctx.itemHasOutlook) return false;
    if (attributed?.who === null) return false;
    if (attributed && own.length === 0) return ofItself(attributed.who, part);
    // "if orders fall" goes with the word before it; "as profit will collapse" only when the item looks ahead to it too
    if (own.length === 0) return covered && GOES_WITH.test(part) && (aside || printsAhead(part.slice(0, at), part.slice(end), ctx));
    return own.some((s) => {
      if (s.at > at || !ofItself(s.who, part.slice(s.at))) return false;
      // "said orders fell and will miss", "plans to close and will struggle": whose word the second half is, is not said
      const between = part.slice(s.at, at);
      if (!s.says && /^\S+ .*\S that (?:\w+ )?$/i.test(between)) return false;
      const and = between.match(/^\S+(?: that)?(.*) (?:and|but) (?!that\b)(.*)$/i);
      if (and === null) return true;
      const [, told, rest] = and;
      if (placesOf(told, FUTURE).length > 0) return rest === '' ? s.says : printsAhead(rest, part.slice(end), ctx);
      const verb = told.search(HOLDS_A_VERB);
      if (rest !== '') return verb < 0; // "said farms and dealers will cut orders"
      // "said the breach cost $38 million and will cost another $15 million": only when the item looks ahead to that too
      return s.says && verb > 0 && keyWords(told.slice(0, verb)).some((word) => printsAhead(word, part.slice(end), ctx));
    });
  };
  /** Where the words of a place start: "is set to close" starts at its "is". */
  const startOf = (at) => part.slice(0, at).replace(/\b(?:is|are|was|were) $/i, '').length;
  const act = ({ at: found }) => {
    const at = startOf(found);
    const m = part.slice(at).match(COMPANYS_ACT);
    if (!m) return false;
    const verb = m[1];
    const object = part.slice(at + m[0].length).split(/,? and (?:(?:also|then|later) )?(?:will|would|shall|'ll) /)[0];
    // "leave Russia", "leave the pump trade", "leave in May": anything else is left in some state
    if (NO_REAL_ACT.test(`${verb}${object}`) || forecastsSales(`${verb}${object}`, ctx) || (/^leave$/i.test(verb) && !/^(?:[.,;!?]|$| (?:\p{Lu}|the |its |in |by |on ))/u.test(object))) return false;
    const lead = part.slice(0, at).trimEnd();
    const s = subjectOf(lead, ctx);
    const said = speakers.findLast((x) => x.at < at && x.says);
    if (tailsLoose(verb, object, ctx, Boolean(said?.who) || Boolean(attributed?.who))) return false;
    if (s.who === 'it' && said && (said.who !== null || A_MAKER.test(part))) return true;
    // where the sentence does not say who "it" is, and for "the retailer will", the item does: it has to print the act, and as the company's.
    // So does "the FDA turned the pump down, and it will send more data": an official body acts by its own list
    const it = start?.who && !(start.who === 'other' && A_BODY.test(start.name ?? '')) ? start : { who: 'own' };
    const doer = s.who === 'it' ? it : s.who === 'and' ? own.at(-1) ?? (start?.thing ? null : start) : BY_ITS_TRADE.test(withoutAdverbs(lead)) || ITS_BOARD.test(withoutAdverbs(lead)) ? { who: 'own' } : s;
    if (!doer?.who || (doer.who === 'other' && doer.name !== undefined && !usedAsAName(doer.name, ctx.item))) return false;
    const form = part.slice(at, at + m[0].length);
    // "will employ fewer people" is not printed by "will employ 900 people"
    if (/^ (?:fewer|less|more)\b/i.test(object) && !SOME_MORE.test(ctx.item)) return false;
    // "will write off the year": a time is what it is done to. "Will build a new future in Georgia": the item has to print the thing itself
    if ((/^ (?:the|an?|its|another) /i.test(object) && !object.includes(ASIDE.trim()) && thingsOf(object).length === 0 && !ITS_SHARES.test(object)) || !printsWhatItIsDoneTo(object, ctx)) return false;
    // "will start selling a pump" and "will start to sell" are printed by "will sell" and by "goes on sale" too; "will start to dominate" is no act
    const [, begins, begun] = (/^(?:start|begin|resume|restart)$/i.test(verb) && object.match(/^ (to )?(\w+)\b/)) || [];
    const second = begins !== undefined || /ing$/i.test(begun ?? '');
    const does = !second ? verb : begins ? (ACTS.has(begun.toLowerCase()) ? begun : undefined) : actOfIng(begun);
    if (begins && does === undefined) return false;
    if (addsAName(object, ctx)) return false;
    if (itemPrints(verb, ctx, { object, form, doer })) return true;
    if (does === undefined || TURNED.test(form) || !(doer.who === 'own' || doer.who === 'short')) return false;
    const told = `${does}${second ? object.slice(object.indexOf(begun) + begun.length) : object}`;
    if (second && (!COMPANYS_ACT.test(`will ${told}`) || NO_REAL_ACT.test(told))) return false;
    return (second && itemPrints(does, ctx, { object, form, doer })) || itemTellsOtherwise(does, object, ctx);
  };
  // "is opening 620 stores next year", and "decided to open 620 stores next year", are asked as "will open 620 stores next year"
  const underWay = ({ at }) => {
    const m = [...part.slice(0, at).matchAll(IS_DOING)].at(-1);
    const does = m && (m[2] ?? actOfIng(m[1]));
    return Boolean(does) && excusesOf(`${part.slice(0, m.index)}will ${does}${part.slice(m.index + m[0].length)}`, { speakers, start, attributed, covered }, ctx)({ at: m.index, end: m.index + 4 });
  };
  const setAct = ({ at: found }) => {
    const at = startOf(found);
    const m = part.slice(at).match(BODYS_ACT);
    const lead = part.slice(0, at).trimEnd();
    // "The agency accepted the filing and will decide in June": whoever did the first
    const body = / and$/i.test(lead) ? lead.slice(0, Math.max(0, lead.search(HOLDS_A_VERB))).trimEnd() : lead;
    if (m === null || !A_BODY.test(body) || !itemPrintsTheBodys(m[1], ctx, part.slice(at + m[0].length), { form: m[0], body, part })) return false;
    const behind = part.slice(at + m[0].length);
    const on = headsOf(behind.replace(/^ (?:on|over|about|whether|if)\b/i, '')).flat();
    return !addsAWord(behind, ctx) && !tailsLoose(m[1], behind, ctx, false) && tellsAsSettled(keyWords(part), part, ctx, { of: on });
  };
  // a change of people, when the item tells of one too
  const inAJob = ({ at: found }) => {
    const at = startOf(found);
    const m = part.slice(at).match(STARTS_ON_WILL);
    const does = m && part.slice(at + m[0].length);
    if (m === null || !ctx.sentences.some((s) => JOB_CHANGE.test(s.text) && HAS_A_JOB.test(s.text))) return false;
    // "… and recover", "… and take the growth with her"
    if (tailsLoose(does.split(' ')[0], does.slice(does.search(/ |$/)), ctx, false)) return false;
    // "will replace its finance chief" is the company's
    if (!tellsAsSettled(keyWords(part), part, ctx, { of: whomOf(part, at), ahead: AHEAD_IN_A_JOB })) return false;
    if (GIVES_A_JOB.test(does)) return ['own', 'it', 'and', 'short'].includes(subjectOf(part.slice(0, at), ctx).who) || isInAJob(withoutAdverbs(part.slice(0, at)), ctx);
    return IN_A_JOB.some(([verb, behind]) => verb.test(does) && behind.test(does.replace(verb, '')) && !addsAWord(does.replace(verb, ''), ctx)) && isInAJob(withoutAdverbs(part.slice(0, at)), ctx);
  };
  // "plans a stock split in June", "plans 300 more layoffs": a plan as a thing, when the item prints it as one to come
  const planned = ({ at, end }) => /^plan(?:s|ning)?\b(?! to\b)/i.test(part.slice(at)) && own.some((s) => s.at === at && ofItself(s.who, part.slice(at)))
    && printsToo(part.slice(end).trim(), ctx.sentences, '', true) && tellsAsSettled(keyWords(part.slice(end)), part, ctx);
  // what will be done with a thing, when the item tells of it too: by the same verb, and of the same thing
  const arranged = ({ at: found }) => {
    const at = startOf(found);
    const m = part.slice(at).match(IS_ARRANGED);
    const lead = uncounted(withoutAdverbs(part.slice(0, at)));
    if (!m || NOT_ARRANGED.test(lead) || thingsTold(lead, ctx.asWritten).length > 1 || !printsWhatItIsDoneTo(` ${lead}`, ctx)) return false;
    const behind = part.slice(at + m[0].length);
    if (A_JUDGMENT.test(behind) || tailsLoose(m[1], behind, ctx, false) || !tellsAsSettled(keyWords(part), part, ctx, { of: whomOf(part, at) })) return false;
    // "will be called a winner"; and a company the item sells is not one it buys
    if (/^(?:called|named|renamed|known)$/i.test(m[1]) && !A_CAPITAL.test(behind)) return false;
    const named = keyWords(behind).slice(0, 4);
    if (/^(?:bought|acquired|taken|sold|replaced|succeeded)\b/i.test(m[1]) && subjectOf(part.slice(0, at), ctx).who !== null) {
      return IS_BOUGHT.test(ctx.item) && /^ (?:by|for|in)\b/i.test(behind) && ctx.sentences.some((s) => named.some((word) => standsIn(word)(s)));
    }
    if (isToldOfAnother(lead.replace(LAST_VERB, ''), m[1].split(' ')[0], part, ctx)) return false;
    const of = named.length > 0 ? named : keyWords(lead).slice(-1);
    return !addsAWord(behind, ctx) && ctx.sentences.some((s) => LOOKS_AHEAD.test(s.text) && standsIn(m[1].split(' ')[0])(s) && of.some((word) => standsIn(word)(s)));
  };
  // "the Iowa plant will close in May" is asked as "X will close the Iowa plant in May": the company's own act, told of the thing it is done to
  const ofAThing = ({ at: found }) => {
    const at = startOf(found);
    const alone = foreign ? null : part.slice(at).match(BY_ITSELF);
    const m = alone ?? (foreign || subjectOf(part.slice(0, at).replace(/ (?:with|of|for|from|to|by|at|in|on|near) .*$/, ''), ctx).who !== null ? null : actDone(part.slice(at)));
    const lead = m && uncounted(withoutAdverbs(part.slice(0, at)));
    const thing = m && (alone && thingsTold(lead, ctx.asWritten).length === 1 ? lead.match(/^(?:come out|go on sale|debut|arrive)$/i.test(m[1]) ? A_THING_BY_NAME : A_THING) : lead.trim().match(DONE_TO))?.[0];
    const behind = m && part.slice(at + m[0].length);
    // "will close the gap", "will close weaker": only when, where, why or with whom may stand behind it
    if (!thing || ANOTHERS.test(thing) || !SAYS_WHEN_OR_WHERE.test(behind) || (/^(?:start|begin|resume|restart|stop)$/i.test(m[1]) && /^ to /i.test(behind)) || addsAWord(`${thing}${behind}`, ctx)) return false;
    // "Deep Harbor will come out": a name, and the item has to use it as one ("Relief will come out in May")
    if (alone && !A_THING.test(thing) && !usedAsAName(thing, ctx.item)) return false;
    return (!alone || tellsAsSettled(keyWords(part), part, ctx, { of: whomOf(part, at) })) && (WHAT_IS_DONE[m[1].toLowerCase()] ?? [m[1]]).some((does) => thingsTold(thing, ctx.asWritten).every((one) => excusesOf(`${CO} will ${does} ${one.replace(/^(?:The|Its|An?|Both|Each|All|Some|More) /, (w) => w.toLowerCase())}${behind}`, { speakers: [], start: null, attributed: null, covered: false }, ctx)({ at: CO.length + 1, end: CO.length + 5 })));
  };
  const setTerm = ({ at, end }) => Object.values(TERMS).some((form) => [...part.matchAll(form)].some((m) => {
    if (at < m.index || end > m.index + m[0].length || / and (?:will|would|shall) /i.test(m[0])) return false;
    const behind = part.slice(m.index + m[0].length);
    const words = keyWords(`${m[0]}${behind.split(/[,;]/)[0]}`);
    const numbers = m[0].match(each(`(?<!\\S)${A_COUNT}(?!\\S)`)) ?? [];
    return !addsAWord(`${m[0].replace(/^.*?\b(?:will|would|can|may|to)\b/i, '').replace(TERM_VERBS, '')}${behind}`, ctx) && tellsAsSettled(words, part, ctx, { of: A_USER.test(m[0]) ? [] : whomOf(part, startOf(at)), ahead: AHEAD_IN_A_CONTRACT, least: 2, numbers }) && !tailsLoose(m[0], behind, ctx, false);
  }));
  const forecastMoved = ({ end }) => (FORECAST_MOVED.test(part.slice(0, end)) || OWN_FORECAST.test(part.slice(0, end)) && BESIDE_ANOTHER.test(part.slice(end)))
    && !SOMEONE_ELSE.test(part.slice(0, end)) && !FOR_THE_COMPANY.test(part.slice(end));
  /** "Said it will buy fewer parts": what a company says of its own act needs nothing of the item. */
  const saidSo = ({ at }) => speakers.some((x) => x.at < at && x.says && x.who !== null) || A_MAKER.test(part);
  // what is told as set is told of the item's own time; and what is no act of the company's, of its own amounts too
  const isDone = (place, aside) => act(place) || (aside && underWay(place)) || setAct(place);
  const isSet = (place) => (inAJob(place) || planned(place) || arranged(place) || ofAThing(place) || setTerm(place)) && !(part.match(EACH_ANOTHERS) ?? []).some((whose) => !ctx.item.includes(whose.trim()));
  return (place, aside = false) => outlook(place, aside) || ((isDone(place, aside) || isSet(place)) && !addsATime(clauseAt(part, place), ctx) && !addsAnAmount(clauseAt(part, place), ctx, isDone(place, aside) && saidSo(place))) || forecastMoved(place);
}

/** Does the sentence add a word of its own to what the item tells: "a leaner company", "in a cheaper city"? A word for the same thing counts as printed, and a time does. */
const addsAWord = (text, { sentences }) => keyWords(text).some((w) => !A_TIME.has(w) && !/^(?:end|start|plan|deal|terms|basis|ones?|least)$/.test(w) && !sentences.some(standsIn(w)))
  || (text.match(ADDS) ?? []).some((w) => !sentences.some((s) => rx(`\\b${w}\\b`).test(s.text)));

/** The verbs of a set term, which an item tells in many ways: "get" and "receive", "employ 400" and "400 jobs". Its numbers are asked by TIMES. */
const TERM_VERBS = each('\\b(?:get|receive|own|hold|be paid|be given|be offered|be sent|be entitled|collect|vote|employ|create|bring|add|have|house|cover|span|seat|carry|store|take|last|run|end|expire|mature|lapse|start|begin|stop|cease|keep|pay|lose|inspect|check|fix|repair|replace|update|correct|install|reprogram|tighten|adjust|remove|refund|give|offer|choose|claim|request|ask for|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\\b');

/** A month and a stretch of time, each with the ways an item prints it: "Dec." is December. */
const TIMES = [
  ...['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m) => [cased(`\\b${m}\\b`), cased(`\\b(?:${m}|${m.slice(0, 3)}|${m.slice(0, 4)})\\b`)]),
  ...['week', 'month', 'season', 'decade', 'spring', 'summer', 'autumn', 'winter', 'half', 'twice'].map((t) => [rx(`\\b${t}s?\\b`), rx(`\\b${t}s?\\b`)]),
  [rx('\\bquarters?\\b'), rx('\\b(?:quarters?|quarterly|Q[1-4])\\b')], [rx('\\byears?\\b'), rx('\\b(?:years?|annual|annually|yearly|fiscal|20\\d\\d)\\b')],
];
const AMOUNTS = each('\\b(?:more|less|fewer|further|another|again|additional|extra|never|every|all|most|many|only|soon|always|best|worst|at least|at most|up to(?! \\$)|at (?:long )?last|(?:tens|dozens|scores|hundreds|thousands|millions|billions)(?= (?:of|more)\\b)|half|(?<=\\b(?:a|one)[ -])(?:third|quarter|fifth|tenth)(?= of\\b)|(?<=\\btwo[ -])thirds|(?<=\\bthree[ -])quarters|one in (?:every )?(?:two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|\\d+))\\b');
/** The clause a form of the future stands in: from the "and" or the comma before it to the next one, or to an "and" that starts a fact of its own. */
function clauseAt(part, { at }) {
  const joints = [...part.matchAll(/[,;] ?| (?=(?:and|but|then|or) )/g)];
  const from = joints.findLast((m) => m.index < at);
  const to = joints.find((m) => m.index > at && (m[0] !== ' ' || toldAsDone(part.slice(m.index).trim())));
  return part.slice(from ? from.index : 0, to?.index);
}
/** How something is done, in a judge's words: the item has to print them. */
const MANNER = each('\\b(?:in (?:triumph|disgrace|style|vain|panic|haste|a hurry|a panic|desperation|defeat|retreat|earnest)|under (?:pressure|duress|fire)|at (?:long )?last|and more|for good measure|with ease|without a fight|at all costs|at any (?:cost|price)|out of (?:desperation|weakness|fear|necessity|strength)|from a position of \\w+|on the cheap|soon enough|for (?:years|decades|months|weeks|good|ever|life|now)|in (?:no time|years|decades|months|weeks|days)|within (?:years|months|weeks|days|hours)|overnight|at once|right away|with no trouble|(?!(?:early|only|daily|weekly|monthly|quarterly|yearly|hourly|nearly|roughly|family|supply|assembly|july|italy)\\b)[a-z]{2,}ly)\\b');
/** "As early as May" is no plain "in May". */
const AT_THE_EARLIEST = /\bas (?:early|soon) as (?:[\w-]+ ){0,2}[\w-]+/i;
/** Does the item not hold a time, a number or a judged manner this clause tells: "in June" for "in May", "eight months" for "eight weeks", "under pressure"? */
const addsATime = (clause, { item, mayForJune }) => (mayForJune && /\bJune\b/.test(clause)) || (clause.match(MANNER) ?? []).some((how) => !rx(`\\b${how}\\b`).test(item))
  || TIMES.some(([told, printed]) => told.test(clause) && !printed.test(AT_THE_EARLIEST.test(clause) ? item : item.replace(AT_THE_EARLIEST, ''))) || (clause.match(EACH_NUMBER) ?? []).some((n) => !holdsNumber(item, n));
/** Both are read as "June" (viewOf), so these two are held against each other in the words as written. */
const tellsMayForJune = (text, itemText) => ['May', 'June'].some((m) => cased(`\\b${m}\\b`).test(text) && !cased(`\\b${m}\\b`).test(itemText));
const addsAnAmount = (clause, { item }, said = false) => (clause.match(AMOUNTS) ?? []).some((w) => !(said && /^(?:more|less|fewer)$/i.test(w)) && !rx(`\\b${w}\\b`).test(item));
/** Small words that add something of their own, so the item has to print them as well. */
const ADDS = each('\\b(?:more|less|fewer|further|another|again|additional|extra|never|every|all|only|still|even|soon|finally|ever|long|always|best|worst|out|up|off|down|back|over)\\b');
/** Does the item look ahead to this too: the same subject, and a verb of its kind, in a sentence that tells what will come? `before` ends at the form of the future, `after` starts behind it. */
const LOOKS_AHEAD = rx(`\\b${any(WORDS.modal, WORDS.expect, WORDS.outlook, 'to')}\\b`);
function printsAhead(before, after, { sentences }) {
  const subject = keyWords(before).at(-1);
  const verb = keyWords(after).find((w) => !/^(?:keep|continue|start|begin|stay|remain|become)$/.test(w));
  return sentences.some((s) => LOOKS_AHEAD.test(s.text) && (subject === undefined || standsIn(subject)(s)) && (verb === undefined || standsAhead(verb)(s)));
}
/** What a company said is a clause of its own when it holds a verb ("orders fell", "costs remain high"); without one it is half of a subject ("farms and dealers will", "the cut and the move will"). */
const HOLDS_A_VERB = rx(`(?<!\\b(?:the|a|an|its|this|that|any|further|another|more|deep|new|big|price|job|pay|tax|rate|cost|staff) )\\b(?:\\w+ed|${any(WORDS.past, WORDS.either)}|is|has|does|remains?|stays?|keeps?|continues?|persists?|lingers?|${sOf(WORDS.move, WORDS.result)})\\b`);
const APPOSITION = cased(`(${CO}|[Tt]he company|${A_TITLE}|\\p{Lu}[\\p{L}\\p{N}&'._-]*), ([^,]{1,80}), (?=(?:(?:also|now|then|later|still|again|already|no longer|[a-z]+ly) )?(?:${SAYS}|${any(WORDS.expect)}|will|has|had|is|was|[a-z]+ed|${any(WORDS.past, WORDS.either)})\\b)`, 'g');
const ENDS_IN_SAYING = rx(`\\b${any(WORDS.say)}$`);
/** A part that only says when or why: who does something in it is not whom the next "it" stands for. */
const A_SIDE_CLAUSE = /^(?:because|since|as|if|unless|until|when|after|before|where|while|although|though|which|who|that)\b/i;
const BY_WHOM = rx(`^(?:(.+) ${any(WORDS.say)}|(?:said|says) (.+?))[.!?]?$`);
/**
 * "Will close its depot and sell its mill" and "will close and sell its depot" tell two acts, and "will close its depot and its
 * mill" one act of two things: the item has to print each, so each gets its own "will". Two things the item joins under one
 * noun in the same words ("its oil and gas fields") stay one.
 */
const A_WILL_DO = rx(`\\b(will|'ll|would|shall)(${BETWEEN}) (${any(...WORDS.acts)})\\b`);
const ALONG_WITH = '(?:and|as well as|along with|together with|plus)';
/** What an act can have behind it: an article, a figure, many of a thing ("open charging depots"), or what has no number ("raise pay"). "Repair shop" and "test in May" are no acts. */
const NO_THING = '(?!(?:in|at|for|of|to|with|from|by|on|into|near|as|over|under|between|against|through|and|or|but|that|which|it|them|is|are|was|were|has|have|had|will|would|said|says)\\b)';
const NO_NUMBER = 'pay|wages|production|output|work|hiring|spending|service|staff|overtime|travel|capacity|construction|maintenance|advertising|research|equipment|software|land|power|flying|debt|cash';
const DOES_WHAT = `(?:(?:its|the|their|an?|some|all|both|about|nearly|more|new|up to|${A_NUMBER})\\b|\\$?\\d|(?:${NO_THING}[\\w'-]+ ){0,2}?${NO_THING}(?:[a-z]+s|${NO_NUMBER})\\b)`;
/** One more of a thing, with no article of its own: "its pump and valve units", "Rome and Paris flights". */
const ONE_MORE_KIND = `(?:${NO_THING}[\\w'-]+ ){1,2}?(?!(?:${sOf(WORDS.move, WORDS.result)})\\b)[a-z-]*[a-rt-z]s(?=[.,;:!?]|$| (?:and|in|at|for|to|by|on|next|this|from|as)\\b)`;
const nextInList = (kinds) => rx(`(?:,? (?:${ALONG_WITH}|or)(?: (?:also|then|later))?|,) (?!(?:pay|spend) \\$)(${any(...WORDS.acts)})(?= ${DOES_WHAT}|,? (?:and|or) (?:(?:also|then|later) )?${any(...WORDS.acts)}\\b)|(?:,? ${ALONG_WITH}(?: (?:also|then|later))?|,) (?!(?:its|the) (?:[\\w-]+ ){1,4}since\\b|one (?:in|at|near|on|of)\\b)(?=(?:its|the|an?|${A_NUMBER})\\b|\\$?\\d|[a-z]+s(?:[.,]| and\\b|$)|${kinds}(?<=${any(WORDS.thing)},? ${ALONG_WITH} )(?:[\\w'-]+ ){1,2}${any(WORDS.thing)}(?![\\w-]))`);
const NEXT_IN_LIST = nextInList('');
const NEXT_OR_A_KIND = nextInList(`${ONE_MORE_KIND}|`);
/** What stands behind the joint is one more thing when nothing is told of it ("and the union has sued") and the list goes on or ends behind it ("and its margins, long squeezed, recover"). */
const goesOnAsAList = (behind) => { const [piece] = behind.split(/,? and |, |[.;:!?]/); return !TELLS_A_VERB.test(piece) && !/\b(?:remains?|needs?|stays?|keeps?|goes|go|comes?|gets?)\b/i.test(piece) && (behind.length === piece.length || /^(?:[.;:!?]|,? and |, (?:\$?\d|(?:its|the|an?|in|at|by|on|next|this|which|(?:it|[\w'&.-]+) said)\b))/i.test(behind.slice(piece.length))); };
const ONE_MORE_TO_COME = rx(`,? ${ALONG_WITH} (?:its|the|an?|${any(...WORDS.acts)}|${A_NUMBER}|\\$?\\d)`);
const NEXT_THING = rx(`,? ${ALONG_WITH} |, `);
/** "Will buy and renovate 40 motels": what such a verb is done to stands behind the next one. */
const NEEDS_AN_OBJECT = rx(`^${any('add, buy, sell, sell off, reduce, trim, drop, pay down, pay off, pay back, raise, lift, hold, hold off on, deliver, keep, run, pass on, bid on, focus on, concentrate on, go ahead with, move ahead with, press ahead with, push ahead with')}$`);
const HAS_AN_ARTICLE = rx(`^(?:(?:its|the|an?|${A_NUMBER})\\b|\\$?\\d)`);
const A_PREPOSITION = / (?:in|at|for|of|to|with|from|by|on|into|near|as|over|under|between|against|through)\b/i;
/** ", selling its hose unit", behind what a company will do, is one more of its acts. */
const AND_DOING = each(`, (?:(?:also|then|thereby|while) )?(\\w+ing) (?=(?:its|the|their|an?|some|all|both|about|nearly|more|${A_NUMBER})\\b|\\$?\\d)`);
const ENDS_THE_LIST = /[;:]|\b(?:will|would|shall|that|which|who|while|but|because|if|when|after|before|so|than|said|says)\b|[.!?](?:\s|$)/i;
function spelledOut(line, item, NEXT) {
  const first = line.match(A_WILL_DO);
  if (!first) return line;
  const text = `${line.slice(0, first.index)}${line.slice(first.index).replace(AND_DOING, (all, ing) => { const does = actOfIng(ing); return does ? ` and will ${does} ` : all; })}`;
  const m = text.match(A_WILL_DO);
  const from = m.index + m[0].length;
  const end = text.slice(from).search(ENDS_THE_LIST);
  const [clause, rest] = end < 0 ? [text.slice(from), ''] : [text.slice(from, from + end), text.slice(from + end)];
  let done = '';
  let left = clause;
  let act = m[3];
  const isPrinted = (words) => rx(`(?<![\\w'-])${escaped(words.trim())}(?![\\w'-])`).test(item);
  for (let n = left.match(NEXT); n; n = left.match(NEXT)) {
    const next = n[1] ?? '';
    const all = `${left}${rest}`.slice(n.index + n[0].length);
    // "pay back $40 a pump, a full refund": behind a bare comma it is a list only with an "and" to come
    if ((next === '' && !goesOnAsAList(all)) || (n[0].startsWith(', ') && n[0].slice(0, n[0].length - next.length) === ', ' && !ONE_MORE_TO_COME.test(left.slice(n.index + n[0].length)))) break;
    const joint = n[0].slice(0, n[0].length - next.length);
    const thing = left.slice(0, n.index);
    const shared = next === '' && !HAS_AN_ARTICLE.test(left.slice(n.index + joint.length)) && !IS_A_THING.test(thing.split(' ').at(-1)) && !/[a-rt-z]s$/i.test(thing) ? left.slice(n.index + joint.length).match(rx(`^(?:[\\w'-]+ ){1,2}?([a-z-]*[a-rt-z]s)(?![\\w'-])`))?.[1] : undefined;
    const behind = left.slice(n.index + joint.length);
    // "to Halden and its partners": what stands behind a preposition goes on with it, unless it has one of its own
    // "and lease the site", "and move the work to Lima": what goes on with the first act
    const one = behind.split(NEXT_THING)[0].replace(/[.;:!?]+$/, '');
    const isAnother = !(next === '' && !HAS_AN_ARTICLE.test(one) && isPrinted(`${thing}${joint}${one}`)) && (next !== '' ? !NAMED_ALREADY.test(behind.slice(next.length)) && !/^ (?:the|this|that) (?:work|rest|land|proceeds|money|cash|savings)\b/i.test(behind.slice(next.length)) : !A_PREPOSITION.test(thing) || (A_PREPOSITION.test(behind.split(NEXT_THING)[0]) && !(/^ ?\$/.test(thing) && !/^\$/.test(behind))));
    const its = shared !== undefined ? ` ${shared}` : thing.trim() === '' && next !== '' && NEEDS_AN_OBJECT.test(act) ? one.slice(next.length) : '';
    if (next !== '') act = next;
    done += (thing.trim() === '' && next === '') || !isAnother ? `${thing}${joint}${next}` : `${thing}${its}${/^, \w/.test(joint) ? joint : ' and '}will ${act}${next === '' ? ' ' : ''}`;
    left = behind.slice(next.length);
  }
  return `${text.slice(0, from)}${done}${left}${spelledOut(rest, item, NEXT)}`;
}
/** "Will cut 300 jobs, or 5% of its staff, and will close its mill": what stands between two acts is asked with the first one, and the next act without it. */
const BETWEEN_TWO_ACTS = rx(`^(.*?\\b(?:will|'ll|would|shall)${BETWEEN} ${any(...WORDS.acts)}\\b(?:(?!, )[^;:])*)(, (?:(?!\\b(?:will|'ll|would|shall)\\b)[^;:])*?)(,? and will ${any(...WORDS.acts)}\\b.*)$`);
function askedApart(told) {
  const all = [];
  let left = told;
  for (let m = left.match(BETWEEN_TWO_ACTS); m; m = left.match(BETWEEN_TWO_ACTS)) {
    all.push(`${m[1]}${m[2]}.`);
    left = `${m[1]}${m[3]}`;
  }
  return [...all, left];
}
/** Is any form of the future in this sentence without an excuse? Each act is asked by itself, and two things under one noun are asked once more, each by itself. */
const futureUnexcused = (text, entry, ctx) => !isNewsAsPrinted(text, ctx) && [...new Set([NEXT_IN_LIST, NEXT_OR_A_KIND].flatMap((next) => askedApart(spelledOut(text, ctx.asWritten, next))))].some((told) => isUnexcused(told, text, entry, ctx));
function isUnexcused(line, text, entry, about) {
  const ctx = { ...about, sentence: text };
  // an apposition is set aside when it speaks of no future: "X, the washer maker, said it expects"
  const told = line.replace(APPOSITION, (m, who, aside) => (placesOf(aside, { ...FUTURE, ...BESIDE }).length > 0 || ENDS_IN_SAYING.test(aside) ? m : `${who} `));
  const parts = partsOf(told).map((part) => ({ part, speaker: null }));
  // ", X said" and ", said X" speak for the parts before them. "It said" is whoever does something at the start of the sentence
  parts.forEach((p, i) => {
    const by = p.part.match(BY_WHOM);
    if (!by || i === 0) return;
    const whom = by[1] ?? by[2];
    const trade = text.includes(CO) ? whom.match(BY_ITS_TRADE)?.[1] : undefined;
    const s = AN_OFFICER.test(whom) ? { who: 'officer' } : trade !== undefined && isItsTrade(trade, ctx) ? { who: 'own' } : subjectOf(whom, ctx);
    p.speaker = s.who === 'it' ? doerOf(parts[0].part, ctx) ?? { who: null } : { who: s.who === 'and' ? null : s.who };
    for (let k = i - 1; k >= 0 && !parts[k].speaker; k -= 1) parts[k].attributed = p.speaker;
  });
  let before = null; // the last company that spoke or did something, whom an "it" stands for
  let acted = null; // who did what the last part tells, whom a ", saying" goes on with
  let covered = false; // the part before was a company's own word on the future
  let saidBefore = false; // it said something, of the future or not
  let excusedBefore = false;
  let futureBefore = null; // the part a later one hangs on: ", freeing cash"
  let read = 0;
  for (const [i, { part, attributed = null }] of parts.entries()) {
    const at = told.indexOf(part, read);
    const behindAMark = /[;:(]|\s-+\s/.test(told.slice(read, at));
    read = at + part.length;
    const doer = doerOf(part, ctx);
    const aside = A_SIDE_CLAUSE.test(part);
    // what opens the sentence names the next "it" too: "after X closed a plant, it said"
    if (doer?.who && (!aside || i === 0)) before = doer;
    // "…, a rival said, and it expects": that "it" may be the rival
    else if (doer?.who === null && (aside ? before?.thing && A_STRANGER.test(part) : ONE_WHO_SPEAKS.test(part))) before = { who: null };
    // "With orders down it plans to close a plant, X said": the "it" of what a company said is that company
    const start = attributed?.who && attributed.who !== 'officer' ? attributed : doer ?? before;
    const speakers = speakersOf(part, start, ctx, { before, acted });
    if (doer !== undefined) acted = doer;
    const excused = excusesOf(part, { speakers, start, attributed, covered }, ctx);
    const places = placesOf(part, entry.future);
    const good = places.filter(excused);
    const goesOn = GOES_ON_WITH_IT.test(part) || (places.length === 0 && (A_RESULT_NOW.test(part) || ((behindAMark || /^(?:and|then|but|or|so|which|who) /i.test(part)) && !toldAsDone(part))));
    if (futureBefore && goesOn && hangsLoose(part, futureBefore, ctx, saidBefore || Boolean(attributed?.who))) return true;
    if (futureBefore && GOES_ON_BESIDE.test(part) && !printsToo(part.replace(/^\w+ /, ''), ctx.sentences, '', false)) return true;
    futureBefore = places.length > 0 ? part : goesOn ? futureBefore : null;
    // one form may be read at two places ("is set to", "to"): a place inside an excused one is excused with it. A forecast excuses
    // itself and not what stands behind it: "the raised forecast bodes well"
    const lastOf = (g) => (AN_OUTLOOK_WORD.test(part.slice(g.at, g.end)) ? g.end - 1 : g.end + 1);
    if (places.some((p) => !good.some((g) => p.at >= g.at && p.at <= lastOf(g)))) return true;
    if (places.length === 0 && !excusedBefore && placesOf(part, entry.beside).some((p) => !excused(p, true))) return true;
    const spoke = speakers.filter((s) => s.who !== null);
    if (spoke.length > 0) before = { who: spoke.at(-1).who === 'officer' ? 'own' : spoke.at(-1).who };
    const foreign = speakers.some((s) => s.who === null);
    covered = !foreign && ((spoke.some((s) => s.says) && good.length > 0) || (covered && GOES_WITH.test(part)));
    saidBefore = !foreign && (spoke.some((s) => s.says) || (saidBefore && GOES_WITH.test(part)));
    excusedBefore = places.length > 0 || saidBefore;
  }
  return false;
}

/** Does any of these forms stand in the sentence? */
const finds = (forms, text, view) => Object.values(forms).some((held) => (typeof held === 'function' ? held(text, view) : held instanceof RegExp ? held.test(text) : held.form.test(text) && !held.unless.test(view)));
/** "Corvane is, by any measure, cheap", "is (by any measure) cheap": the same without what stands between the marks. */
const AN_ASIDE = / \([^()]{0,60}\)| - [^-,;]{1,40} -(?= )|, (?:by|on|in|at|to|for|with|from|even|after|before|despite|without|frankly|clearly|surely|simply|however|though|of course|as (?:ever|always|expected|usual)|if anything|all told|all in all|again|today|now|once more|like)\b[^,;]{0,40},(?= )/gi;
/** "Pump sales, the company said, will fall" says the same as "Pump sales will fall, the company said", when one clause goes on behind it. */
const A_VERB = '(?:is|are|was|were|be|been|has|have|had|will|won\'t|would|should|could|may|might|can|cannot|looks?|seems?|remains?|expects?|plans?)';
const SAID_INSIDE = [rx(`^([^,;]* ${A_VERB}), ([^,;]{1,60} (?:said|says|wrote)), (.+?)([.!?]?)$`), rx(`^([^,;]+), ([^,;]{1,60} (?:said|says|wrote)), (${A_VERB}\\b.+?)([.!?]?)$`)];
/** Does the sentence use a figure of speech whose words its item does not hold: "in hot water", where nobody sells heaters? */
const meansNoThing = (form, text, { sentences }) => form !== undefined && (text.match(form) ?? []).some((words) => { const named = keyWords(words); return named.length === 0 || !named.every((w) => sentences.some(standsIn(w))); });
/** A sentence without what only looks like a form of this class, and without what the class lets pass as the item prints it. */
const withoutFacts = (view, entry, ctx) => without(Object.values(entry.printed ?? {}).reduce((text, { form, isPrinted }) => text.replace(form, (...m) => (isPrinted(m, { ...ctx, sentence: view }) ? ASIDE : m[0])), view), entry.facts);
/** Does this class refuse this sentence? */
function refuses(entry, view, ctx) {
  const text = withoutFacts(view, entry, ctx);
  if (finds(entry.forms, text, view)) return true;
  if (entry.excused) return futureUnexcused(text, entry, ctx);
  return entry.of !== undefined && partsOf(text).some((part) => entry.of.test(part) && placesOf(part, entry.future).length > 0);
}

/** A "will" that tells a result: "will fall", "would cost", "will be lower". "Will host a call" tells none. */
const WILL_BE = rx(`\\b${any(WORDS.modal)}${BETWEEN} (?:${any(WORDS.move, 'miss, beat, lose, gain, grow, shrink, weaken, soften, slow, improve, suffer, struggle, recover, narrow, widen, ease, cool, worsen, hurt, hit, reach, stay, remain, keep, continue, total, cost, save, exceed, average, post')}|be (?:back|ready|complete|completed|finished|done|at full|lower|higher|weaker|stronger|slower|flat|down|up|below|above|about|around|less|more|better|worse|hurt|hit|helped|under|over|\\$|\\d))\\b`);
/** A word of the outlook lists. "See" at the start of a sentence sends the reader somewhere. */
const AN_OUTLOOK = rx(`(?<!(?:^|[.!?:;)] ?)["'(]?(?=see\\b))\\b${any(WORDS.expect, WORDS.outlook, 'on track, likely, going to, set to, due to, about to')}\\b|(?<!\\bprice )\\btarget\\b`
  + `|\\b${any(WORDS.modal)}${BETWEEN} (?:lift|boost|raise|add to|help|hurt|cut|reduce|lower|trim|squeeze|dent|erase|wipe out|push (?:up|down))\\b[^.;]{0,40}\\b(?:margins?|earnings|profits?|sales|revenue|costs|expenses|income|growth|results)\\b`);
/** Does the item hold an outlook of its own: a word of those lists, a "will" that tells a result, or the same "will" as the sentence? */
function holdsAnOutlook(item, view) {
  const told = without(item, NO_FUTURE);
  return AN_OUTLOOK.test(told) || WILL_BE.test(told)
    || [...view.matchAll(WILL_DO)].some((m) => rx(`\\b(?:${any(WORDS.modal)}|(?:plans?|intends?|set|due) to)${BETWEEN} ${escaped(m[1])}\\b`).test(told));
}
/** "Will close and sell its depot" prints that it will close the depot, and "will close its depot and sell it" that it will sell the depot: read so in the item, each act with what it is done to. */
const AN_OBJECT = `(?:its|the|an?|some|all|both|${A_NUMBER}|\\$?\\d[\\d,.]*)(?: [\\w'&-]+){1,6}?`;
const ENDS_AN_OBJECT = '(?=[,;:]| (?:and|or|but|in|at|for|by|on|to|from|as|if|next|this|before|after|when|while|which|that|with|under|because|until|unless|starting|beginning|later|early|late)\\b|[.!?](?:\\s|$)|$)';
const GOES_TO = `(?<=\\b(?:will|'ll|would|shall|to)${BETWEEN} )`;
const SHARES_AN_OBJECT = each(`${GOES_TO}((?:${any(...WORDS.acts)}, )*${any(...WORDS.acts)})(,? and (?:(?:also|then|later) )?)(${any(...WORDS.acts)}) (${AN_OBJECT}(?: (?:in|at|for|by|on|to|from|next|this|with|before|after|starting|beginning|early|late) [^,;:.]*?)?)(?=[,;:]| (?:and|or|but|if|as|when|while|which|that|because|until|unless)\\b|[.!?](?:\\s|$)|$)`);
const DOES_IT_TOO = each(`${GOES_TO}(${any(...WORDS.acts)}) (${AN_OBJECT})((?: (?:to|for|from|in|at|by|on|with|near|next|this) (?:[^,;:.]|(?<=\\d)\\.(?=\\d)){1,80}?)?,? and (?:(?:also|then|later) )?)(${any(...WORDS.acts)}(?: back)?) (?:it|them)\\b`);
const IS_DONE_TOO = each(`\\b(will|(?:is|are) (?:due |set |scheduled )?to) be (\\w+(?:ed|t|n|d|g)(?: (?:off|down|out|back|up))?),? and (?:(?:then|later) )?(\\w+(?:ed|t|n|d|g)(?: (?:off|down|out|back|up))?)(?=[.,;]|$| (?:in|by|next|this|on|at|early|late)\\b)`);
const eachWithItsObject = (item) => item.replace(SHARES_AN_OBJECT, (m, acts, and, last, object) => `${acts.split(', ').map((act) => `${act} ${object}`).join(', ')}${and}${last} ${object}`).replace(DOES_IT_TOO, '$1 $2$3$4 $2').replace(IS_DONE_TOO, '$1 be $2 and $1 be $3');
/**
 * Why this sentence may not be shown, or null. Asked after the shared rules, of the sentence as it will be stored
 * (folded), and once more without the full stops that end nothing.
 * @param {string} text
 * @param {{ names: string[], itemText: string }} p  names: the ways the plan's company is written, longest first; both folded as the text is
 * @returns {string|null} a class's reason
 */
export function classFailOf(text, { names: written, itemText }) {
  // "The Walt Disney Company" and "Walt Disney Company (The)" are both "Walt Disney"
  const names = [...new Set(written.flatMap((n) => { const plain = n.replace(/ \([^()]*\)$/, ''); return [n, plain, plain.replace(A_LEGAL_ENDING, '')]; }).flatMap((n) => [n, n.replace(/^The /, '')]))]
    .filter((n) => n !== '').sort((a, b) => b.length - a.length);
  const short = shortNamesOf(names, itemText);
  const [said, printed] = [SAID_INSIDE.reduce((t, form) => t.replace(form, '$1 $3, $2$4'), viewOf(text, names, short)), viewOf(itemText, names)].map((t) => t.replace(A_CHARGE, '$1$2 a $4 of $3'));
  const view = byFirstLetters(said, printed);
  const plain = view.replace(AN_ASIDE, '');
  const views = plain === view ? [view] : [view, plain];
  const asWritten = byFirstLetters(printed, view);
  const item = eachWithItsObject(asWritten);
  const ctx = { item, asWritten, mayForJune: tellsMayForJune(text, itemText), sentences: sentencesOf(item), clauses: clausesOf(item), isOwn: (name) => short.includes(name), itemHasOutlook: holdsAnOutlook(item, view) };
  return (SENTENCE_CLASSES.find((entry) => views.some((v) => refuses(entry, v, ctx)))
    ?? SENTENCE_CLASSES.find((entry) => entry.doubt !== undefined && views.some((v) => { const text = withoutFacts(v, entry, ctx); return finds(entry.doubt, text, v) || meansNoThing(entry.orMeant, text, ctx); })))?.reason ?? null;
}
