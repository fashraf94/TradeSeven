// api/_utils/invitedPlayers/playerView.test.js
//
// Beta task 2.4 (ruling R5 of 17 Dec 2026): the player view is an ALLOWLIST. A field is kept only when it is named; a
// field added later (an `eventGaps`, anything of the spend ledger, a new cost) never reaches a player until someone
// names it. R5's own list is named: the three ids resume needs, the top-level error with its message, lastStep's status
// and error, lastError, each note's field and plain reason. The cut never changes what it is handed.

import { describe, it, expect } from 'vitest';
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
      form: { notes: [{ code: 'finding_dropped:x', field: 'findings', reason: 'A finding the record could not take was dropped.' }], steps: [{ stepId: 'st1', pass: 1, kind: 'find', searched: true, calls: 2, costUsd: 0.03, elapsedMs: 900, at: 't' }] },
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
  it('no name in the view is one of ours', () => {
    const names = [];
    const walk = (shape) => { if (shape === true) return; if (Array.isArray(shape)) { walk(shape[0]); return; } for (const [k, v] of Object.entries(shape)) { names.push(k); walk(v); } };
    walk(PLAYER_ANSWER);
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
    expect(Object.fromEntries(Object.entries(PLAYER_ANSWER).map(([k, v]) => [k, shapeText(v)]))).toEqual({
      error: '',
      message: '',
      notice: '{version,accepted}',
      session: '{sessionId,status,lastError{code,at},exchanges[{who,kind,text,at,stepId}],stepsUsed,stepBudget,lastStep{stepId,status,error},createdAt,updatedAt,universe,question{text,by,at}}',
      record: `{question,state,terminalReason,endedAt,createdAt,lastTurnAt,summary{text,at},answerStale,findings[${FINDING}],nextAction${FINDING},age}`,
      companies: '{supported[{symbol,name,role,relationship,eligibility,openQuestion{fact},claim{fact}}],leads[{name,symbol,status}]}',
      form: FORM,
      next: '',
      quota: '{investigationsToday,perDay,framingsToday,framingsPerDay,stepsToday,stepsPerDay}',
      changed: '{findings}',
      replay: '',
      plan: `{planId,rev,createdAt,updatedAt,status,ended{at,by,reason},choice{symbol,name,by,fromContext,option,at},research${FORM},`
        + 'known[{kind,symbol,relation,text,quote,source{from,url,publishedDate},addedAt}],nextCheck{date,rule,what},health{state,at,reason},story[{at,day,code,text}]}',
      plans: '[{planId,symbol,name,status,health{state,at,reason},nextCheckDate,lastLine{day,text}}]',
      following: '',
      max: '',
      open: '[{sessionId,question,state,lastTurnAt,findingsCount}]',
      // plans from a direction, session 1: the run, the screens' contract v1.1 section 2, field by field
      run: '{runId,direction,state,startedAt,endedAt,movedAt,finishesAlone,forms[{sessionId,symbol,name,state,parts[{key,state}],line}],leftOut[{symbol,name,line}],finished,message}',
      busy: '',
    });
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
