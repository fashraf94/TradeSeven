// api/_utils/invitedPlayers/playerView.test.js
//
// Beta task 2.4 (ruling R5 of 17 Dec 2026): the player view is an ALLOWLIST. A field is kept only when it is named; a
// field added later (an `eventGaps`, anything of the spend ledger, a new cost) never reaches a player until someone
// names it. R5's own list is named: the three ids resume needs, the top-level error with its message, lastStep's status
// and error, lastError, each note's field and plain reason. The cut never changes what it is handed.

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { pick, playerAnswerOf, playerResponseOf, PLAYER_ANSWER } from './playerView.js';

describe('pick: named keys only, each of its kind', () => {
  it('a leaf keeps a string, a number, a boolean or null; an object or a list where a leaf is named is left out', () => {
    const shape = { a: true, b: true, c: true, d: true, e: true, f: true };
    expect(pick({ a: 'x', b: 1, c: false, d: null, e: { costUsd: 1 }, f: [1] }, shape)).toEqual({ a: 'x', b: 1, c: false, d: null });
  });
  it('an unnamed key is left out at every depth; a list keeps its items cut to their shape; an item of the wrong kind is left out', () => {
    const shape = { o: { k: true, l: [{ m: true }] } };
    expect(pick({ o: { k: 1, x: 2, l: [{ m: 1, n: 2 }, 'loose', null] }, y: 3 }, shape)).toEqual({ o: { k: 1, l: [{ m: 1 }, null] } });
  });
  it('null stays null where an object or a list is named; a value of another kind there is left out', () => {
    expect(pick({ o: null, l: null }, { o: { k: true }, l: [true] })).toEqual({ o: null, l: null });
    expect(pick({ o: 'text', l: { 0: 1 } }, { o: { k: true }, l: [true] })).toEqual({});
  });
  it('the value handed in is never changed', () => {
    const v = { error: 'x', costUsd: 1, session: { sessionId: 's', researchWorkId: 'r' } };
    const before = JSON.stringify(v);
    playerAnswerOf(v);
    expect(JSON.stringify(v)).toBe(before);
  });
  it('an answer that is not an object becomes an empty one', () => {
    for (const v of [null, 'x', 3, [1]]) expect(playerAnswerOf(v)).toEqual({});
  });
});

describe('R5\'s list, kept', () => {
  it('the ids resume needs, the error and its message, lastStep\'s stepId, status and error, lastError, each note\'s field and plain reason', () => {
    const out = playerAnswerOf({
      error: 'step_failed', message: 'line', reason: 'model_error_529',
      session: { sessionId: 's1', lastStep: { stepId: 'st1', status: 'failed', error: 'model_error_529', query: 'search words', intent: 'form', startedAt: 'x' }, lastError: { code: 'frame_failed', reason: 'x', at: 't' }, researchWorkId: 'sr_s1' },
      form: { notes: [{ code: 'finding_dropped:x', field: 'findings', reason: 'A finding the record could not take was dropped.' }], steps: [{ stepId: 'st1', pass: 1, kind: 'find', searched: true, searchFailed: true, closeFailed: true, calls: 2, costUsd: 0.03, elapsedMs: 900, at: 't' }] },
      plan: { planId: 'p1', rev: 2, userId: 'u2', schema: 'fantasytrades.plan/1', source: { sessionId: 's1', researchWorkId: 'sr_s1' } },
    });
    expect(out).toEqual({
      error: 'step_failed', message: 'line',
      session: { sessionId: 's1', lastStep: { stepId: 'st1', status: 'failed', error: 'model_error_529' }, lastError: { code: 'frame_failed', at: 't' } },
      form: { notes: [{ field: 'findings', reason: 'A finding the record could not take was dropped.' }], steps: [{ stepId: 'st1', pass: 1, kind: 'find', at: 't' }] },
      plan: { planId: 'p1', rev: 2 },
    });
  });
  it('what a later request sends back is kept: a candidate\'s and a context name\'s symbol, the plan\'s rev, an open row\'s and a plan row\'s id', () => {
    const out = playerAnswerOf({
      form: { candidates: [{ symbol: 'ETN', name: 'Eaton', findingId: 'f1', marks: {} }], context: [{ symbol: 'MSFT', name: 'Microsoft', reason: 'payer', why: 'It pays.' }] },
      plan: { planId: 'p1', rev: 3 }, open: [{ sessionId: 's1', question: null }], plans: [{ planId: 'p1', symbol: 'ETN' }],
    });
    expect(out.form.candidates).toEqual([{ symbol: 'ETN', name: 'Eaton' }]);
    expect(out.form.context).toEqual([{ symbol: 'MSFT', name: 'Microsoft', why: 'It pays.' }]);
    expect(out.plan.rev).toBe(3);
    expect(out.open[0].sessionId).toBe('s1');
    expect(out.plans[0].planId).toBe('p1');
  });
});

describe('a field added later never reaches a player until it is named', () => {
  it('planted on the session, the form, a field, a step, the plan, its research and at the top: every one left out', () => {
    const planted = { eventGaps: 3, spendRefusal: 'no_room', costUsd: 0.5, chargeUsd: 0.5, model: 'claude-x', tokens: 1, newThing: { deep: true } };
    const out = playerAnswerOf({
      ...planted,
      session: { sessionId: 's', ...planted },
      form: { state: 'running', ...planted, fields: { question: { state: 'filled', text: 'q', ...planted } }, steps: [{ stepId: 'st', ...planted }] },
      plan: { planId: 'p', ...planted, research: { state: 'complete', ...planted } },
      quota: { stepsToday: 1, ...planted },
    });
    expect(out).toEqual({
      session: { sessionId: 's' }, form: { state: 'running', fields: { question: { state: 'filled', text: 'q' } }, steps: [{ stepId: 'st' }] },
      plan: { planId: 'p', research: { state: 'complete' } }, quota: { stepsToday: 1 },
    });
  });
  // A direction that leaves companies out (the plan thread's page of 29 Dec 2026): the route block's `asideFrom` (the
  // companies the player's sentence left out, how each was read, and the sentence without the phrase) is not named.
  it('the route block\'s asideFrom is not sent, on the form or on a plan\'s research', () => {
    const route = { state: 'read', kind: 'direction', area: 'chip stocks', asideFrom: { companies: [{ symbol: 'NVDA', name: 'NVIDIA Corporation', by: 'strict' }], classes: [{ symbol: 'GOOG', name: 'Alphabet Inc Class C' }], rest: 'chip stocks' } };
    const out = playerAnswerOf({ form: { state: 'running', route }, plan: { planId: 'p', research: { state: 'complete', route } } });
    expect(out).toEqual({
      form: { state: 'running', route: { state: 'read', kind: 'direction', area: 'chip stocks' } },
      plan: { planId: 'p', research: { state: 'complete', route: { state: 'read', kind: 'direction', area: 'chip stocks' } } },
    });
    expect(JSON.stringify(out)).not.toMatch(/asideFrom|NVDA|GOOG|strict/);
  });
  it('no name in the view is one of ours', () => {
    const named = [];
    const walk = (shape, at = '') => { if (shape === true) return; if (Array.isArray(shape)) { walk(shape[0], at); return; } for (const [k, v] of Object.entries(shape)) { named.push([k, `${at}${k}`]); walk(v, `${at}${k}.`); } };
    walk(PLAYER_ANSWER);
    // Plans from a direction, session 2: the screens' contract v1.1 names one field `word`, a board row's risk word
    // ("Calm", "Jumpy": a line of ours, drawn as sent). It is the only `word` in the view, held here by its place: the
    // word a player typed is still named nowhere (the ruling of 18 Dec 2026: no `word`, no `reason`).
    expect(named.filter(([k]) => k === 'word').map(([, at]) => at)).toEqual(['rows.risk.word']);
    const names = named.filter(([, at]) => at !== 'rows.risk.word').map(([k]) => k);
    expect(names.filter((k) => /cost|usd|dollar|token|usage|elapsed|^calls$|^searched$|^searches$|model|said$|overrode|^failed$|userId|researchWorkId|findingId|linkId|spend|eventGaps|attribution|requestId|^query$|method|retrieval|telemetry|schema|wordsVersion|marks|sellsRemoved|forcedBy|recordId|recordKind|statusReason|^word$/i.test(k))).toEqual([]);
    expect(Object.keys(PLAYER_ANSWER)).not.toContain('reason');
  });
  // The review's IPC-3: the route's deep scan judges an answer by this view, so a name added here passes it. Every name
  // the view keeps is pinned below, as R5 lists them (the fields a player reads plus the ids resume needs): a name added
  // to the view is a ruling first, then a line here.
  it('every name the view keeps, pinned', () => {
    const shapeText = (s) => (s === true ? '' : Array.isArray(s) ? `[${shapeText(s[0])}]` : `{${Object.entries(s).map(([k, v]) => k + shapeText(v)).join(',')}}`);
    const FORM = '{input{text,read,symbol},list,premise{claim,state,date,ageDays,lastConfirmed,reason,line},flow{payers[{name,symbol}],bought,paid[{name,symbol}]},'
      + 'candidates[{symbol,name,role,sells,ifRight}],pending[{symbol,name,role,sells,ifRight}],context[{name,symbol,role,why,ifRight}],blocked,choice{symbol,name,by,fromContext},'
      + 'fields{question{state,reason,text},fact{state,reason,text,url,publishedDate},wrongIf{state,reason,text,check,awaitingClose,value{percent,direction,close,closeDate,level,figure,date}},'
      + 'peers{state,reason,confirmed,items[{symbol,name,relation,why,from,link,quote,url,publishedDate,namedAs,expiresOn,dueForRecheck,figure{value,unit,qualifier,base,period,asWritten},research{relation,why}}],'
      + 'dropped[{name,symbol,reason,from}]},nextCheck{state,reason,date,rule,what}},match{ok,symbol,failedField,reason},state,pass,next,steps[{stepId,pass,kind,at}],failedSteps[{stepId,pass,kind,at}],'
      + 'stepsUsed,notes[{field,reason}],route{state,kind,company{symbol,name},area,noneKind,shown,stepId,at},createdAt,updatedAt}';
    const FINDING = '{kind,symbol,fact,source{label,url},at,asOf,status}';
    // beta task 3.3, the update panel (the plan thread's rulings of 24 Dec 2026): the "last check" state, an update's item and line
    const CHECK = '{code,day,words,next{day,words,due},on}';
    const ITEM = '{kind,symbol,date,words,period,epsActual,epsEstimate,day,move,moveText,fundSymbol,fundMove,fundMoveText,marketSymbol,marketMove,marketMoveText,title,url,publication,publishedDate,quote}';
    const MOVE = '{kind,symbol,day,words,move,moveText,fundSymbol,fundMove,fundMoveText,marketSymbol,marketMove,marketMoveText}';
    const LINE = '{text,by}';
    const PICTURE = '{state,reason,night,answerWord,pattern,title,through,sameDayBreakout,line,candles{restated,splits[{date,ratio,text}],days[{date,open,high,low,close,volume}]},'
      + 'averages[{date,sma20,sma50}],latest{close{value,text},sma20{value,text},sma50{value,text}},'
      + 'levels{high20{value,text,day},low20{value,text,day},extensionLimit{value,text,why},stop{value,text,why},target{value,text,why}},tiles{stop,target,ratio},'
      + 'counts{closesUnderSma50{count,of},low3{value,text,day,why}},'
      + 'fund{symbol,closes[{date,close}],base{date,close},restated,moves{from,to,stock{value,text},fund{value,text},why},why},'
      + 'steps[{number,check,heading,holds,why,day,line}],'
      + 'plan{wrongIf{level,text,direction,setOn,why},wrongIfDate{date,why},nextCheck{date,why},nextReport{date,symbol,why}},'
      + 'bands{support[{low,high,lowText,highText}],resistance[{low,high,lowText,highText}],why},case{foundOn,filled,daysRun},labels[]}';
    const LEVEL = '{code,value,text,away}';
    // plain plan ideas, Part B (dark; the plan thread's ruling of 28 Dec 2026: "The invited players' list names `plain` and `plainTest`")
    const PLAIN_TEST = '{clause,case}';
    const PLAIN = `{test${PLAIN_TEST},question{line}}`;
    expect(Object.fromEntries(Object.entries(PLAYER_ANSWER).map(([k, v]) => [k, shapeText(v)]))).toEqual({
      error: '',
      message: '',
      // session 2: the notice's words, sent by the Plans tab's read only, and only when the notice may be shown
      notice: '{version,accepted,ready,title,paragraphs[],button}',
      session: '{sessionId,status,lastError{code,at},exchanges[{who,kind,text,at,stepId}],stepsUsed,stepBudget,lastStep{stepId,status,error},createdAt,updatedAt,universe,question{text,by,at}}',
      record: `{question,state,terminalReason,endedAt,createdAt,lastTurnAt,summary{text,at},answerStale,findings[${FINDING}],nextAction${FINDING},age}`,
      companies: '{supported[{symbol,name,role,relationship,eligibility,openQuestion{fact},claim{fact}}],leads[{name,symbol,status}]}',
      form: FORM,
      plain: PLAIN,
      next: '',
      quota: '{investigationsToday,perDay,framingsToday,framingsPerDay,stepsToday,stepsPerDay}',
      changed: '{findings}',
      replay: '',
      plan: `{planId,rev,createdAt,updatedAt,status,ended{at,by,reason,day},choice{symbol,name,by,fromContext,option,at},research${FORM},`
        + 'known[{kind,symbol,relation,text,quote,source{from,url,publishedDate},addedAt}],nextCheck{date,rule,what},health{state,at,reason},story[{at,day,code,text}],'
        + `plain${PLAIN}}`,
      plans: '[{planId,symbol,name,status,health{state,at,reason},nextCheckDate,lastLine{day,text}}]',
      following: '',
      max: '',
      open: '[{sessionId,question,state,lastTurnAt,findingsCount}]',
      // plans from a direction, session 1: the run, the screens' contract v1.1 section 2, field by field
      // (`startedFrom` and `ending`: the plan thread's go of 24 Dec 2026, Part 4, items 1 and 3)
      run: '{runId,direction,startedFrom{place,thought},state,startedAt,endedAt,movedAt,finishesAlone,forms[{sessionId,symbol,name,state,parts[{key,state}],line}],leftOut[{symbol,name,line}],finished,ending,message,'
        // (`named`: the companies a run that came to no plan found; the go of 29 Dec 2026: "added by name to what an invited player is sent")
        + 'named[{symbol,name,write}]}',
      busy: '',
      // plans from a direction, session 2: the Plans tab's one read, the screens' contract v1.1 sections 1 and 3, field
      // by field (`path` is cut from this build, so it is not named); a row's `startedFrom` and `checkDay` are items 1 and
      // 2 of the plan thread's go of 24 Dec 2026, Part 4
      plansTab: '',
      pilot: '',
      runs: '{usedToday,perDay}',
      directionMax: '',
      // (`footnote`, the offered directions' mount; the plan thread's go of 28 Dec 2026: "Add its field to the invited players' answer list, by name.")
      offers: '[{id,text,why,footnote}]',
      // (`check`, beta task 3.3, the update panel: a followed row's "last check" state)
      // (`cameFrom` and `sells`, plain plan ideas, Part A; the plan thread's go of 27 Dec 2026: "The invited players' list names `cameFrom` and `sells`")
      // (`span.why` and `checkLine`, how long to follow a plan; the build page of 30 Dec 2026: "Each new field a screen needs
      // (the reason, the next check's line), and the same field named for an invited player in playerView.js")
      // (`pattern`, the pattern's state on a followed plan's short row; the plan thread's page of 31 Dec 2026, part 1: the piece is drawn on both
      // Overviews, and lines A4 and A7 on the pilot's Overview alone, so a pilot player must be sent it)
      rows: `[{kind,lead,sessionId,planId,rev,symbol,name,idea,direction,startedFrom{place,thought},cameFrom{kind,offerId},sells,plainTest${PLAIN_TEST},`
        + 'evidence{level,words,counts},span{group,words,why},risk{word,usualMove},test{line,percent},answerBy,checkDay,checkLine,'
        + `archetype{name,words},leaves,isNew,health{state,words},lastLine{day,text},ended,check${CHECK},pattern{archetype,answer,night,nightWords,why}}]`,
      counts: '{toChoose,following,max}',
      blocked: '{code,message}',
      // the plan page, session 2 (3.2): what the picture's parts draw and say. Its versions, our name of the rule family, a
      // step's numbers and the empty slot of the usual range are not named
      picture: PICTURE,
      // monitoring in tabs, the server half, Part E (ruling 10 of 25 Dec 2026): the replay of a followed plan's pattern. Its picture
      // is the plan page's, cut the same way
      patternReplay: `{version,then{night,picture${PICTURE},why},since{from,through,restated,splits[{date,ratio,text}],days[{date,open,high,low,close,volume}],why},`
        + `now{night,${['close', 'sma20', 'sma50', 'sma50_5ago', 'high20', 'stop', 'target'].map((n) => `${n}{value,text,why}`).join(',')}},`
        + `hurdles[${LEVEL}],below[${LEVEL}],passed[${LEVEL}],reportDay,labels[]}`,
      code: '',
      // beta task 3.3, the update panel, field by field. `updateId` is the one id it names (the player's answer sends it
      // back; a hash that says nothing of its check). `read` holds counts of what a check READ, never of calls or searches
      // (the plan thread's ruling of 24 Dec 2026, finding 1). No check's id, no item's id, no wake's reasons.
      panel: `{version,planId,rev,symbol,name,following,ended{by,reason,day,words},check${CHECK},health{state,words},head{code},`
        + `update{updateId,night,words,result,current,early,line${LINE},items[${ITEM}],figures,priceTest{running,since,sinceWords,line},was{state,words},planEnded,why[${MOVE}],`
        + 'read{headlines,headlinesCut,priceNights,reportCalendar},answerable,mark,answers[]},'
        + `earlier{items[{night,words,result,line${LINE}}],more},`
        + 'parts{premise{state,open,claim,line},link{state,open,sells,ifRight},open},test{line,check,answerBy{day,words,passed}},'
        + 'price{state,why,from,fromWords,through,throughWords,stock{symbol,percent,text},fund{symbol,percent,text},fundLeftOut,series[{day,stock,fund}]},'
        + 'scan{state,why,answer,answerWord,line,labels[],night,nightWords,play},actions{first,keep,again,stop,mark,newIdea},'
        // monitoring in tabs, the server half (the plan thread's rulings of 25 Dec 2026, ruling 10)
        + 'calendar{from,to,reports{by,readOn,through},days[{day,kind,code,symbol,name,relation,timing,expected,afterCheck}],noDate[{symbol,name,relation,why}]},'
        + 'sources[{site,url,day,parts[]}],level,companyInfo{name,industry,list},'
        + 'pattern{now{night,title,held,of,step{number,heading,why,line}},replay},'
        + 'notes{weeks[{week,days[],code,numbers{checks,found,gaps,every},did[{day,code}],next}],older}}',
      // what one of the player's answers to an update came to
      done: '{op,saved,replay,request,allowedFrom,allowedFromWords}',
    });
  });
});

// Plans from a direction, session 2 (the rulings of 22 Dec 2026, section 7): "every contract field present in an invited
// player's answer (a field missing from `PLAYER_ANSWER` must redden a test)". The answer below holds every field the
// contract v1.1 names for the tab's read (sections 1 and 3, with the screens' addition of 23 Dec 2026), each with a
// value; the view must hand back every one of them. (The route's own answer is held the same way in the invited
// players' route test.)
describe('the Plans tab\'s read, through the view', () => {
  const choose = {
    kind: 'choose', lead: 'research', sessionId: 's-1', symbol: 'ETN', name: 'Eaton', idea: 'Eaton sells switchgear to data center builders.', direction: 'Data centers are short of power.',
    startedFrom: { place: 'x', thought: 'A post said the grid is full.' }, checkDay: '2026-12-30', checkLine: 'Next check Wed Dec 30',
    // plain plan ideas, Part A: what the screen makes the plan's opening sentence from
    cameFrom: { kind: 'offered', offerId: 'made-up-area' }, sells: 'Eaton sells switchgear to data center builders.',
    // plain plan ideas, Part B: the row's plain test, with the plain lines' switch on
    plainTest: { clause: 'the kettle boils more slowly than before', case: 'keeps_all' },
    evidence: { level: 'well', words: 'Well supported', counts: '4 sources, 2 from the last 30 days, 1 peer' },
    span: { group: 'medium', words: 'Follow until its next report, expected Mar 4.', why: 'That is when new numbers come out.' },
    risk: { word: 'Jumpy', usualMove: 'Usually moves 1.8 percent in a day' },
    test: { line: 'The close falls 12 percent below the last close.', percent: 12 },
    answerBy: 'Next check Wed Dec 30', archetype: { name: 'Value', words: 'Reads the plan as a value investor would.' },
    leaves: 'Dec 30', isNew: true, ended: 'It ended on Dec 22',
  };
  const followed = {
    ...choose, kind: 'followed', planId: 's-2', rev: 3, sessionId: undefined,
    health: { state: 'not_checked', words: 'Not checked yet' }, lastLine: { day: 'Dec 21', text: 'You started following Eaton (ETN).' },
    // beta task 3.3, the update panel: the row's "last check" state
    check: { code: 'quiet', day: '2026-12-22', words: 'Dec 22', next: { day: '2026-12-30', words: 'Dec 30', due: false }, on: true },
    // the pattern's state on a followed row, with that switch on
    pattern: { archetype: 'momentum_chaser', answer: 'waiting', night: '2026-12-22', nightWords: 'Tue Dec 22', why: null },
  };
  delete followed.sessionId;
  const tab = {
    plansTab: true, pilot: true,
    notice: { version: 2, accepted: true, ready: true, title: 'Your work here is yours', paragraphs: ['One.', 'Two.'], button: 'Start' },
    runs: { usedToday: 1, perDay: 2 }, directionMax: 500, offers: [{ id: 'o-1', text: 'An offered direction.', why: 'Why it is offered.', footnote: 'What a word in it means.' }],
    run: {
      runId: 'r-1', direction: 'Data centers are short of power.', startedFrom: { place: 'x', thought: 'A post said the grid is full.' }, state: 'done', startedAt: 'a', endedAt: 'b', movedAt: 'c',
      finishesAlone: false, forms: [], leftOut: [], finished: 0, ending: 'no_company', message: null,
      named: [{ symbol: 'DAL', name: 'Delta Air Lines Inc', write: 'Delta Air Lines Inc' }, { symbol: 'KO', name: 'The Coca-Cola Company', write: 'KO' }],
    },
    rows: [choose, followed], counts: { toChoose: 1, following: 1, max: 5 }, blocked: { code: 'daily_limit', message: 'A line.' },
  };
  it('every field the contract names for the tab is handed back, at every depth', () => {
    expect(playerAnswerOf(tab)).toEqual(tab);
    // the answer above holds every name the view keeps for the tab: none is named and never sent
    const keysAt = (v) => (Array.isArray(v) ? [...new Set(v.flatMap(keysAt))] : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysAt(x).map((y) => `${k}.${y}`)]) : []);
    const shapeAt = (s) => (s === true ? [] : Array.isArray(s) ? shapeAt(s[0]) : Object.entries(s).flatMap(([k, x]) => [k, ...shapeAt(x).map((y) => `${k}.${y}`)]));
    for (const top of ['plansTab', 'pilot', 'notice', 'runs', 'directionMax', 'offers', 'rows', 'counts', 'blocked']) {
      expect(keysAt({ [top]: tab[top] }).sort(), top).toEqual(shapeAt({ [top]: PLAYER_ANSWER[top] }).sort());
    }
  });
  it('before the notice is accepted: the four fields, the notice with its words', () => {
    const early = { plansTab: true, pilot: true, notice: tab.notice, runs: tab.runs };
    expect(playerAnswerOf(early)).toEqual(early);
  });
  it('a stored row\'s own facts never reach a player: its counts, its night, its liquidity, why it is thin', () => {
    const planted = { liquidityTier: 'deep', night: '2026-12-22', reasons: ['few_sources'], sources: 4, within90: 2, version: 'x', rank: 71.4, swing: 0.0184, userId: 'u', planRow: {}, costUsd: 0.2 };
    const out = playerAnswerOf({
      ...tab, ...planted,
      rows: [{ ...choose, ...planted, evidence: { ...choose.evidence, ...planted }, risk: { ...choose.risk, ...planted }, span: { ...choose.span, end: '2027-01-12', days: 20 }, test: { ...choose.test, check: 'price' } }],
      counts: { ...tab.counts, ...planted }, runs: { ...tab.runs, opened: 3 }, blocked: { ...tab.blocked, reason: 'x' },
    });
    expect(out).toEqual({ ...tab, rows: [choose] });
  });
  // Plain plan ideas, Part A (the plan thread's go of 27 Dec 2026): "The invited players' list names `cameFrom` and `sells`, with a
  // test that a pilot player is sent both."
  it('a pilot player is sent where a plan came from and what its company sells, for every kind of plan and on both kinds of row', () => {
    const sent = (row) => playerAnswerOf({ rows: [row] }).rows[0];
    for (const cameFrom of [{ kind: 'offered', offerId: 'made-up-area' }, { kind: 'thought', offerId: null }, { kind: 'area', offerId: null }, { kind: 'company', offerId: null }]) {
      for (const row of [choose, followed]) {
        expect(sent({ ...row, cameFrom, sells: 'A made-up line.' }), `${row.kind} ${cameFrom.kind}`).toMatchObject({ cameFrom, sells: 'A made-up line.' });
      }
    }
    // null stays null (a plan followed before rows were stored), and nothing of ours rides in beside the two names
    expect(sent({ ...followed, cameFrom: null, sells: null })).toMatchObject({ cameFrom: null, sells: null });
    expect(sent({ ...choose, cameFrom: { kind: 'offered', offerId: 'made-up-area', text: 'A made-up area', sectors: ['XLK'] } }).cameFrom).toEqual({ kind: 'offered', offerId: 'made-up-area' });
  });
  // How long to follow a plan (the build page of 30 Dec 2026, section 5, question 2): the page's own sentence and the next
  // check's line are new fields, so each must be named here or an invited player's screen would say neither.
  it('a pilot player is sent how long to follow a plan with the page\'s own sentence, and the next check in words, on both kinds of row', () => {
    const sent = (row) => playerAnswerOf({ rows: [row] }).rows[0];
    const spans = [
      { group: 'medium', words: 'Follow until Jan 12, when its test ends.', why: null },
      { group: 'medium', words: 'Follow until its next report, expected Mar 4.', why: 'That is when new numbers come out.' },
      { group: 'medium', words: 'Follow until its next report, or Mar 29 at the latest.', why: 'Companies usually report every three months.' },
      { group: 'longer', words: 'Its planned time ended Mar 4. You can keep following it or stop.', why: null },
    ];
    for (const row of [choose, followed]) {
      for (const span of spans) expect(sent({ ...row, span, checkLine: 'Next check Wed Jan 6' }), `${row.kind} ${span.words}`).toMatchObject({ span, checkLine: 'Next check Wed Jan 6' });
      // an ended plan has no time span and no next check: null stays null
      expect(sent({ ...row, span: null, checkLine: null }), row.kind).toMatchObject({ span: null, checkLine: null });
    }
    // nothing of the stored span rides in beside the three names: not its end day, where it comes from, or its days
    expect(sent({ ...choose, span: { ...spans[1], end: '2027-03-04', from: 'next_report', days: 64 } }).span).toEqual(spans[1]);
  });
  // Plain plan ideas, Part B (the plan thread's ruling of 28 Dec 2026). The route's own answers are held in shared-research.plainLines.route.test.js.
  it('a pilot player is sent a plan\'s plain lines in the three places a screen reads them, and nothing of the stored record beside them', () => {
    const plain = { test: { clause: 'the kettle boils more slowly than before', case: 'leaves_one_out' }, question: { line: 'Does the lantern still burn through the night?' } };
    // a plan to choose, beside its form; a followed plan's page; a row of either kind, in each of its two cases
    expect(playerAnswerOf({ form: { state: 'complete' }, plain })).toEqual({ form: { state: 'complete' }, plain });
    expect(playerAnswerOf({ plan: { planId: 'p', plain } })).toEqual({ plan: { planId: 'p', plain } });
    for (const row of [choose, followed]) {
      for (const which of ['keeps_all', 'leaves_one_out']) expect(playerAnswerOf({ rows: [{ ...row, plainTest: { ...plain.test, case: which } }] }).rows[0].plainTest, `${row.kind} ${which}`).toEqual({ ...plain.test, case: which });
    }
    // one line without the other: null stays null
    for (const one of [{ ...plain, test: null }, { ...plain, question: null }]) expect(playerAnswerOf({ plain: one, plan: { plain: one } })).toEqual({ plain: one, plan: { plain: one } });
    // the stored record, its fields and its cost, put in every one of those places: none of it passes
    const ours = { by: 'model', written: 'WRITTEN', trimmed: 'closers', refused: { reason: 'number', category: 'digit' }, shown: 'SHOWN', hash: 'h', keeps: true, wordsVersion: 1, costUsd: 0.003, call: { made: true } };
    const record = { schema: 'plain-lines/1', wordsVersion: 1, state: 'done', route: 'area', call: { made: true, costUsd: 0.003 }, test: { ...ours }, question: { ...ours } };
    const planted = { ...plain, ...ours, test: { ...plain.test, ...ours }, question: { ...plain.question, ...ours } };
    expect(playerAnswerOf({ plainLines: record, session: { sessionId: 's', plainLines: record }, form: { state: 'complete', plainLines: record, plain: planted }, plain: planted, plan: { planId: 'p', plainLines: record, plain: planted, research: { state: 'complete', plain: planted } }, rows: [{ kind: 'choose', plainLines: record, plain: planted, plainTest: planted.test }] }))
      .toEqual({ session: { sessionId: 's' }, form: { state: 'complete' }, plain, plan: { planId: 'p', plain, research: { state: 'complete' } }, rows: [{ kind: 'choose', plainTest: plain.test }] });
  });
  it('`path` is not named: this build sends none', () => {
    expect(playerAnswerOf({ rows: [{ kind: 'choose', path: [1, 2, 3] }] })).toEqual({ rows: [{ kind: 'choose' }] });
  });
});

// The plan page, session 2 (the go of 23 Dec 2026, 3.2): "every field of the picture a player may receive is named in the
// invited players' view. A test shows that a field not named does not pass." The examples are the real read's own answers.
describe('the plan page\'s picture, through the view', () => {
  const EXAMPLES = JSON.parse(readFileSync(new URL('../../../src/components/CommandCenter/__fixtures__/planPageAnswers.json', import.meta.url), 'utf8'));
  const shapeAt = (s) => (s === true ? [] : Array.isArray(s) ? shapeAt(s[0]) : Object.entries(s).flatMap(([k, x]) => [k, ...shapeAt(x).map((y) => `${k}.${y}`)]));
  const keysAt = (v) => (Array.isArray(v) ? v.flatMap(keysAt) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, x]) => [k, ...keysAt(x).map((y) => `${k}.${y}`)]) : []);
  /** The same answer with something of ours put beside every field at every depth. */
  const PLANTED = { costUsd: 0.02, userId: 'u', family: 'tf1', numbers: { stop: { value: 1 } }, versions: { lines: 'x' }, usualRange: { low: null }, rowId: 'r', newThing: { deep: true }, loose: 'text' };
  const planted = (v) => (Array.isArray(v) ? v.map(planted) : v !== null && typeof v === 'object' ? { ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, planted(x)])), ...PLANTED } : v);
  it('every named field passes, in every state and for every refusal', () => {
    for (const [name, picture] of Object.entries(EXAMPLES.pictures)) expect(playerAnswerOf({ picture, code: null }), name).toEqual({ picture, code: null });
    for (const [code, answer] of Object.entries(EXAMPLES.refusals)) expect(playerAnswerOf(answer), code).toEqual({ picture: null, code });
  });
  it('a field that is not named does not, wherever in the picture it is put', () => {
    for (const [name, picture] of Object.entries(EXAMPLES.pictures)) expect(playerAnswerOf(planted({ picture, code: null })), name).toEqual({ picture, code: null });
    expect(JSON.stringify(planted(EXAMPLES.pictures.T1)).split('newThing').length).toBeGreaterThan(100);
  });
  it('no name is there for a field the picture never sends: together the examples hold every one', () => {
    const sent = new Set(Object.values(EXAMPLES.pictures).flatMap(keysAt));
    expect([...new Set(shapeAt(PLAYER_ANSWER.picture))].filter((k) => !sent.has(k))).toEqual([]);
  });
  // The replay of a plan's pattern holds that picture and its own parts (the real read's answers are cut at the route:
  // the picture's own route test).
  it('the pattern\'s replay: every named field passes, and one that is not named does not, wherever in it it is put', () => {
    const [n, l] = [{ value: 98.3, text: '$98.30', why: null }, { code: 'high20', value: 108.4, text: '$108.40', away: '10.3%' }];
    const patternReplay = {
      version: 'pattern-replay/1', then: { night: '2026-12-21', picture: EXAMPLES.pictures.T1, why: null },
      since: { from: '2026-12-21', through: '2026-12-24', restated: true, splits: [{ date: '2026-12-23', ratio: 2, text: '2' }], days: [{ date: '2026-12-21', open: 1, high: 2, low: 1, close: 2, volume: 3 }], why: null },
      now: { night: '2026-12-24', close: n, sma20: n, sma50: n, sma50_5ago: n, high20: n, stop: n, target: n }, hurdles: [l], below: [l], passed: [l], reportDay: '2027-01-28', labels: ['Look only'],
    };
    expect(playerAnswerOf({ patternReplay, code: null })).toEqual({ patternReplay, code: null });
    expect(playerAnswerOf(planted({ patternReplay, code: null }))).toEqual({ patternReplay, code: null });
    expect([...new Set(shapeAt(PLAYER_ANSWER.patternReplay))].filter((k) => !k.startsWith('then.picture.') && !new Set(keysAt(patternReplay)).has(k))).toEqual([]);
    expect(playerAnswerOf({ patternReplay: null, code: 'not_found' })).toEqual({ patternReplay: null, code: 'not_found' });
  });
});

describe('the response', () => {
  it('status and headers pass to the real response; the body is cut; status chains as a response does', () => {
    const seen = [];
    const res = { status: (c) => { seen.push(['status', c]); return res; }, setHeader: (k, v) => { seen.push(['header', k, v]); return res; }, json: (b) => { seen.push(['json', b]); return 'sent'; } };
    const out = playerResponseOf(res);
    expect(out.setHeader('A', 'b')).toBe(out);
    expect(out.status(409).json({ error: 'plan_stale', message: 'm', plan: { planId: 'p', userId: 'u' } })).toBe('sent');
    expect(seen).toEqual([['header', 'A', 'b'], ['status', 409], ['json', { error: 'plan_stale', message: 'm', plan: { planId: 'p' } }]]);
  });
});
