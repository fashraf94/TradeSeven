// api/_utils/cronSecretAuth.census.test.js
//
// THE SCHEDULER GUARD'S CENSUS (row F, Dec 2026). One guard, one meaning: every scheduled job admits only
// `Authorization: Bearer <CRON_SECRET>` through api/_utils/cronSecretAuth.js. This census fails the suite when:
//   1. any code under api/ (tests aside) reads the `x-vercel-cron` header — it is something anyone can send;
//   2. any code under api/ reads CRON_SECRET, or compares a request to a `Bearer …` string, outside the named
//      exceptions below (each with its reason) — a handler building its own check is a second way; and any file but
//      the fenced api/agent/decide.js names isInternalDeployCaller, decide.js's own check of the deploy call;
//   3. a listed handler does not call the guard in the one form: a top-level `if (!isCronSecretValid(req)) { return
//      res.status(401).json({ error: 'Unauthorized' }); }` in its default export, with nothing before it but steps on
//      WORK_FREE_STEPS, each matched exactly and each with its reason (a start time, a CORS header, the preflight
//      answer, a 405 for the wrong method, the shared rate limiter, a dark gate's 404). Also: the handler takes
//      (req, res) only (film-room-debrief's exact test seam aside); its name is never written; the names those steps
//      trust are the real imports and the global Date, never bound or written in the file; and the file exports no
//      method handler (GET, POST, … or fetch) beside its default. So nothing in the handler's own body runs before
//      the guard but those steps;
//   4. the files that call the guard and THE LIST (__fixtures__/scheduledJobHandlers.js) differ, either way;
//   5. a vercel.json cron path's handler is not on THE LIST as scheduled, or the list marks scheduled a path
//      vercel.json does not have.
// The files are read with @babel/parser (a real parser: a string, a comment or a regex literal is never mistaken for
// code — the census-walker lesson of Film Room C2), each parsed once, up front.
//
// OUT OF REACH, by design (named in the build and review records of session 2):
//   - a secret or a header name built from pieces at run time (`process.env['CRON' + '_SECRET']`,
//     `'x-vercel-' + 'cron'`), `eval` or `new Function` strings, and a check written to evade a reading of the source;
//   - code outside the handler's own body: a module's top-level code (it runs at load), and the shared modules a
//     handler imports (the guard itself, api/_utils/security.js and the rest);
//   - a write to a global's property (`Date.now = …`), and work over a channel the runtime matrix does not count
//     (node:https, child_process);
//   - a vercel.json rewrite, and .ts, .mts, .cts, *.test.mjs or *.test.cjs files under api/ (none today: the census
//     does not read them, and the last two would deploy).
// Code review covers those; the runtime matrix (api/cron/schedulerGuard.everyHandler.test.js) covers the listed
// handlers' behaviour whatever their source says, on every method.

import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, relative, dirname, join } from 'node:path';
import { parse } from '@babel/parser';
import { GUARDED_HANDLERS } from './__fixtures__/scheduledJobHandlers.js';

const REPO = resolve(import.meta.dirname, '../..');
const GUARD_MODULE = 'api/_utils/cronSecretAuth.js';
const rel = (abs) => relative(REPO, abs).split('\\').join('/');

// ── The exceptions, each with its reason ────────────────────────────────────────────────────────────────────────────
const ROW_M = 'an inline admin-secret check (ADMIN_SECRET, else CRON_SECRET; by the x-admin-secret header, ?secret= or a '
  + 'Bearer token, which generate-briefs and manual-resolve do not take) on a by-hand admin route, not a scheduled job: '
  + 'row M of the open-routes report, its own task';
/** Files that may read CRON_SECRET. */
const CRON_SECRET_READERS = Object.freeze({
  [GUARD_MODULE]: 'the one guard',
  'api/_utils/__fixtures__/cronAuth.js': 'the tests\' helper: it sets the made-up test secret for a test file and puts '
    + 'the old value back; a fixture, not a check',
  'api/agent/decide.js': 'fenced (BUILD_RULES §1): its own internal-caller check for the orchestrator\'s deploy call, '
    + 'isInternalDeployCaller; never edited here (schedulerGuard.interJob.test.js proves both read that call alike)',
  'api/_utils/adminSecretAuth.js': 'the admin-secret door (requireAdminSecret): CRON_SECRET is its fallback when '
    + 'ADMIN_SECRET is unset; it guards by-hand admin routes, and rule 5 keeps every scheduled path on the guard',
  'api/_utils/backingFingerprint.js': 'a salt for a one-way hash, not a check',
  'api/_utils/tournamentOrchestrator.js': 'a sender: the deploy call to /api/agent/decide carries the bearer',
  'api/tournament/training-pick.js': 'a sender: the activation call to activate-training-pod carries the bearer',
  'api/academy/generate-audio.js': ROW_M,
  'api/academy/generate-script.js': ROW_M,
  'api/academy/pull-chart-data.js': ROW_M,
  'api/admin/backfill-snake-draft-day.js': ROW_M,
  'api/admin/generate-briefs.js': ROW_M,
  'api/admin/populate-season-experiment.js': ROW_M,
  'api/earnings/manual-resolve.js': ROW_M,
});
/** Files that may compare a request to a `Bearer …` string. */
const BEARER_COMPARERS = Object.freeze({
  'api/agent/decide.js': CRON_SECRET_READERS['api/agent/decide.js'],
  'api/academy/generate-audio.js': ROW_M,
  'api/academy/generate-script.js': ROW_M,
  'api/academy/pull-chart-data.js': ROW_M,
  [GUARD_MODULE]: 'the one guard: its one Bearer string is hashed and compared by timingSafeEqual (2c)',
  'api/_utils/adminSecretAuth.js': 'the admin-secret door: a Bearer token read by startsWith/slice',
  'api/_utils/authMiddleware.js': 'a player\'s Firebase ID token (startsWith/split), not a shared secret',
  'api/admin/backfill-snake-draft-day.js': ROW_M,
  'api/admin/populate-season-experiment.js': ROW_M,
  'api/fantasytimes/ingest-deepdive.js': 'its own secret (VERA_INGEST_SECRET) on a manual-only ingest route; no '
    + 'schedule calls it and it never reads CRON_SECRET',
});

// ── Reading the tree ────────────────────────────────────────────────────────────────────────────────────────────────
/** Every JavaScript file under api/ that is not a test. Support files (__fixtures__ and the like) are read too. */
function apiSourceFiles() {
  return readdirSync(join(REPO, 'api'), { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile() && /\.(c|m)?js$/.test(d.name) && !/\.test\.(c|m)?js$/.test(d.name))
    .map((d) => rel(join(d.parentPath ?? d.path, d.name)))
    .sort();
}
const parsed = new Map();
function astOf(file) {
  if (!parsed.has(file)) {
    const src = readFileSync(join(REPO, file), 'utf8');
    try {
      parsed.set(file, parse(src, { sourceType: 'module', plugins: ['jsx'], allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true, errorRecovery: false }));
    } catch (err) {
      throw new Error(`the census cannot read ${file} (${err.message}): a file it cannot read never passes`);
    }
  }
  return parsed.get(file);
}
const SKIP_KEYS = new Set(['loc', 'start', 'end', 'extra', 'comments', 'leadingComments', 'trailingComments', 'innerComments', 'tokens']);
function walk(node, visit, parent = null) {
  if (!node || typeof node.type !== 'string') return;
  visit(node, parent);
  for (const key of Object.keys(node)) {
    if (SKIP_KEYS.has(key)) continue;
    const value = node[key];
    if (Array.isArray(value)) {
      for (const child of value) walk(child, visit, node);
    } else if (value && typeof value.type === 'string') {
      walk(value, visit, node);
    }
  }
}
const lineOf = (node) => node.loc?.start?.line ?? 0;

const HEADER = /x-vercel-cron(?![-\w])/i;
/** Every place the code names the `x-vercel-cron` header: a string, a template part or a property key. */
function vercelCronHeaderReads(file) {
  const lines = [];
  walk(astOf(file), (n) => {
    if ((n.type === 'StringLiteral' && HEADER.test(n.value))
      || (n.type === 'TemplateElement' && HEADER.test(n.value.cooked ?? n.value.raw))
      || (n.type === 'RegExpLiteral' && HEADER.test(n.pattern.replace(/\\/g, '')))) lines.push(lineOf(n));
  });
  return lines;
}
const isSecretName = (n) => (n?.type === 'Identifier' && n.name === 'CRON_SECRET') || (n?.type === 'StringLiteral' && n.value === 'CRON_SECRET');
/** Every read of CRON_SECRET: `x.CRON_SECRET`, `x?.CRON_SECRET`, `x['CRON_SECRET']`, `{ CRON_SECRET } = …`, a 'CRON_SECRET' string. */
function cronSecretReads(file) {
  const lines = [];
  walk(astOf(file), (n, parent) => {
    if ((n.type === 'MemberExpression' || n.type === 'OptionalMemberExpression') && isSecretName(n.property)) lines.push(lineOf(n));
    else if (n.type === 'ObjectProperty' && parent?.type === 'ObjectPattern' && isSecretName(n.key)) lines.push(lineOf(n));
    else if (n.type === 'TemplateElement' && (n.value.cooked ?? n.value.raw) === 'CRON_SECRET') lines.push(lineOf(n));
    else if (n.type === 'StringLiteral' && n.value === 'CRON_SECRET' && !(parent && (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') && parent.property === n)) lines.push(lineOf(n));
  });
  return [...new Set(lines)];
}
const startsWithBearer = (n) => (n?.type === 'TemplateLiteral' && /^bearer/i.test(n.quasis[0]?.value?.cooked ?? ''))
  || (n?.type === 'StringLiteral' && /^bearer/i.test(n.value))
  || (n?.type === 'BinaryExpression' && n.operator === '+' && startsWithBearer(n.left));
/** Every `Bearer …` string, template or concatenation, whatever reads it (===, includes, startsWith, a switch case,
 *  a digest), except the value of an outgoing `authorization` header a sender builds. */
function bearerComparisons(file) {
  const lines = [];
  walk(astOf(file), (n, parent) => {
    if (!startsWithBearer(n)) return;
    if (parent?.type === 'BinaryExpression' && parent.operator === '+' && parent.left === n) return; // judged at the top of the concatenation
    if (parent?.type === 'ObjectProperty' && parent.value === n && /^authorization$/i.test(parent.key?.name ?? parent.key?.value ?? '')) return; // an outgoing header
    lines.push(lineOf(n));
  });
  return [...new Set(lines)];
}

/** The local names bound to the guard by `import { isCronSecretValid [as x] } from '…cronSecretAuth.js'`. */
function guardImportsOf(file) {
  const names = [];
  for (const node of astOf(file).program.body) {
    if (node.type !== 'ImportDeclaration') continue;
    const target = rel(resolve(REPO, dirname(file), node.source.value));
    if (target !== GUARD_MODULE) continue;
    for (const s of node.specifiers) names.push({ imported: s.imported?.name ?? s.type, local: s.local.name });
  }
  return names;
}
/** Every reference to the guard function in a file other than the guard module itself (import bindings aside). */
function guardReferences(file) {
  const lines = [];
  walk(astOf(file), (n, parent) => {
    if (n.type === 'Identifier' && n.name === 'isCronSecretValid' && parent?.type !== 'ImportSpecifier') lines.push(lineOf(n));
  });
  return lines;
}

/** The default export's function node, followed through `export default handler` to its declaration. */
function defaultHandlerOf(file) {
  const body = astOf(file).program.body;
  const decl = body.find((n) => n.type === 'ExportDefaultDeclaration')?.declaration;
  if (!decl) return null;
  if (decl.type === 'FunctionDeclaration' || decl.type === 'FunctionExpression' || decl.type === 'ArrowFunctionExpression') return decl;
  if (decl.type === 'Identifier') {
    return body.find((n) => n.type === 'FunctionDeclaration' && n.id?.name === decl.name) ?? null;
  }
  return null;
}

// ── The one form ────────────────────────────────────────────────────────────────────────────────────────────────────
const isReq = (n) => n?.type === 'Identifier' && n.name === 'req';
const isRes = (n) => n?.type === 'Identifier' && n.name === 'res';
const member = (n) => (n?.type === 'MemberExpression' || n?.type === 'OptionalMemberExpression') && !n.computed ? n : null;
/** `res.status(<n>).json(<x>)`, `res.status(<n>).end()`, `res.status(<n>).send(<x>)`: an answer and nothing else. */
function isPlainAnswer(n, status) {
  if (n?.type !== 'CallExpression') return false;
  const outer = member(n.callee);
  if (!outer || !['json', 'end', 'send'].includes(outer.property.name)) return false;
  const inner = outer.object;
  if (inner?.type !== 'CallExpression') return false;
  const statusCall = member(inner.callee);
  if (!statusCall || statusCall.property.name !== 'status' || !isRes(statusCall.object)) return false;
  if (inner.arguments.length !== 1 || inner.arguments[0].type !== 'NumericLiteral') return false;
  if (status !== undefined && inner.arguments[0].value !== status) return false;
  return n.arguments.every(isInertPayload);
}
const INERT = new Set(['ObjectExpression', 'ArrayExpression', 'ObjectProperty', 'StringLiteral', 'NumericLiteral', 'BooleanLiteral', 'NullLiteral', 'Identifier']);
/** An answer's payload: a string, or an object of literals (nested objects and arrays allowed); nothing that runs or reads. */
function isInertPayload(node) {
  let ok = node.type === 'ObjectExpression' || node.type === 'StringLiteral';
  walk(node, (n, parent) => {
    if (!INERT.has(n.type)) ok = false;
    else if (n.type === 'ObjectProperty' && n.computed) ok = false;
    else if (n.type === 'Identifier' && !(parent?.type === 'ObjectProperty' && parent.key === n)) ok = false;
  });
  return ok;
}
/** The guard statement, exactly. */
function isTheGuard(stmt) {
  if (stmt?.type !== 'IfStatement' || stmt.alternate) return false;
  const t = stmt.test;
  if (!(t.type === 'UnaryExpression' && t.operator === '!' && t.argument.type === 'CallExpression')) return false;
  const call = t.argument;
  if (!(call.callee.type === 'Identifier' && call.callee.name === 'isCronSecretValid' && call.arguments.length === 1 && isReq(call.arguments[0]))) return false;
  const c = stmt.consequent;
  const ret = c.type === 'BlockStatement' && c.body.length === 1 ? c.body[0] : c;
  if (ret.type !== 'ReturnStatement' || !isPlainAnswer(ret.argument, 401)) return false;
  const json = ret.argument;
  const obj = json.arguments[0];
  return member(json.callee).property.name === 'json' && obj?.type === 'ObjectExpression' && obj.properties.length === 1
    && obj.properties[0].key?.name === 'error' && obj.properties[0].value?.value === 'Unauthorized';
}
/** The canonical form of a node: its tree without positions, comments or raw spellings. */
const canon = (node) => JSON.stringify(node, (k, v) => (SKIP_KEYS.has(k) ? undefined : v));
const parseBodyStatement = (text) => parse('async function f(req, res) {\n' + text + '\n}', { sourceType: 'module' }).program.body[0].body.body[0];
/** THE STEPS ALLOWED BEFORE THE GUARD, exactly (whitespace, quotes and comments aside), each with its reason. A step not on
 *  this list fails the census, however harmless it looks: add it here, with its reason, in review. */
const WORK_FREE_STEPS = Object.freeze({
  'const startMs = Date.now();': 'a start time for the run log',
  'const handlerStartMs = Date.now();': 'a start time for the run log',
  'const startTime = Date.now();': 'a start time for the run log',
  "res.setHeader('Access-Control-Allow-Origin', '*');": 'a CORS header',
  "res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');": 'a CORS header',
  "res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');": 'a CORS header',
  "if (req.method === 'OPTIONS') { return res.status(200).end(); }": 'the preflight answer, empty',
  "if (req.method !== 'GET') { return res.status(405).json({ error: 'Method not allowed' }); }": 'a 405 for the wrong method',
  "if (req.method !== 'POST') { return res.status(405).json({ success: false, error: 'Method not allowed' }); }": 'a 405 for the wrong method',
  "if (req.method !== 'POST') { return res.status(405).json({ error: 'Method not allowed. Use POST.' }); }": 'a 405 for the wrong method',
  'if (applySecurityMiddleware(req, res, { rateLimit: { limit: 5, windowMs: 60000 } })) { return; }': 'the shared headers, preflight and rate limiter (api/_utils/security.js)',
  'if (applySecurityMiddleware(req, res, { rateLimit: { limit: 10, windowMs: 60000 } })) { return; }': 'the shared headers, preflight and rate limiter (api/_utils/security.js)',
  'if (applySecurityMiddleware(req, res, { rateLimit: { limit: 20, windowMs: 60000 } })) { return; }': 'the shared headers, preflight and rate limiter (api/_utils/security.js)',
  "if (!(LEAGUE_NEXT_ARC_ENABLED === true || req.query?.nextArc === '1')) { return res.status(404).json({ error: 'training_disabled', message: 'Training mode is not available.' }); }": "activate-training-pod's dark gate, a 404",
});
const WORK_FREE = new Set(Object.keys(WORK_FREE_STEPS).map((t) => canon(parseBodyStatement(t))));
/** A statement allowed before the guard: one on the list, exactly. */
function isWorkFreeStep(stmt) {
  return WORK_FREE.has(canon(stmt));
}
/** The only third parameter a listed handler may take: film-room-debrief's test seam (bare names as defaults, no call). */
const THIRD_PARAM = canon(parse('function f(req, res, { getDb = getFirebaseAdmin, pass = runDebriefPass } = {}) {}', { sourceType: 'module' }).program.body[0].params[2]);
/** Names the allowed steps trust, and the module each must be imported from. Date must be the global: bound nowhere. */
const TRUSTED_IMPORTS = Object.freeze({ applySecurityMiddleware: 'api/_utils/security.js', LEAGUE_NEXT_ARC_ENABLED: 'src/config/featureFlags.js' });
function patternNames(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') p.properties.forEach((q) => patternNames(q.type === 'RestElement' ? q.argument : q.value, out));
  else if (p.type === 'ArrayPattern') p.elements.forEach((e) => patternNames(e, out));
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out);
  else if (p.type === 'RestElement') patternNames(p.argument, out);
  return out;
}
/** Every name the file declares (any scope) and every name it writes (assignment targets, updates, for-in/of heads). */
function declaredAndWritten(file) {
  const declared = [];
  const written = [];
  walk(astOf(file), (n) => {
    if (n.type === 'VariableDeclarator') declared.push(...patternNames(n.id));
    if (/^(Function|Class)(Declaration|Expression)$/.test(n.type) && n.id) declared.push(n.id.name);
    if (/Function|ObjectMethod|ClassMethod/.test(n.type) && n.params) n.params.forEach((p) => declared.push(...patternNames(p)));
    if (n.type === 'CatchClause') declared.push(...patternNames(n.param));
    if (/^Import(Default|Namespace)?Specifier$/.test(n.type)) declared.push(n.local.name);
    if (n.type === 'AssignmentExpression') written.push(...patternNames(n.left));
    if (n.type === 'UpdateExpression') written.push(...patternNames(n.argument));
    if ((n.type === 'ForInStatement' || n.type === 'ForOfStatement') && n.left.type !== 'VariableDeclaration') written.push(...patternNames(n.left));
  });
  return { declared, written };
}
/** Every way a listed handler departs from the one form; empty = it holds. */
function formProblemsOf(file) {
  const problems = [];
  const imports = guardImportsOf(file);
  if (!(imports.length === 1 && imports[0].imported === 'isCronSecretValid' && imports[0].local === 'isCronSecretValid')) {
    problems.push(`imports from the guard module: ${JSON.stringify(imports)} (want exactly { isCronSecretValid })`);
  }
  const fn = defaultHandlerOf(file);
  if (!fn) return [...problems, 'no default-exported handler function'];
  if (!isReq(fn.params[0]) || !isRes(fn.params[1])) problems.push('the handler\'s first two parameters are not (req, res)');
  if (fn.params.length > 3 || (fn.params.length === 3 && canon(fn.params[2]) !== THIRD_PARAM)) problems.push('parameters beyond (req, res): only film-room-debrief\'s exact test seam is allowed');
  const { declared, written } = declaredAndWritten(file);
  if (fn.id?.name && written.includes(fn.id.name)) problems.push('the default export\'s name is written: the handler can be swapped');
  if (declared.includes('Date') || written.includes('Date')) problems.push('binds or writes the name Date: the start time trusts the global');
  for (const [name, from] of Object.entries(TRUSTED_IMPORTS)) {
    let used = false;
    walk(fn, (n) => { if (n.type === 'Identifier' && n.name === name) used = true; });
    if (!used) continue;
    const imps = astOf(file).program.body.filter((n) => n.type === 'ImportDeclaration')
      .flatMap((n) => n.specifiers.filter((s) => s.local.name === name).map((s) => ({ from: rel(resolve(REPO, dirname(file), n.source.value)), imported: s.imported?.name })));
    if (!(imps.length === 1 && imps[0].from === from && imps[0].imported === name) || written.includes(name) || declared.filter((d) => d === name).length !== 1) problems.push(name + ' is not the one imported from ' + from);
  }
  for (const node of astOf(file).program.body) {
    if (node.type !== 'ExportNamedDeclaration') continue;
    const names = [node.declaration?.id?.name, ...(node.declaration?.declarations ?? []).map((d) => d.id?.name), ...(node.specifiers ?? []).map((s) => s.exported?.name)];
    for (const name of names) if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'fetch'].includes(name)) problems.push('exports ' + name + ': a method handler the guard does not stand in front of');
  }
  const body = fn.body?.body ?? [];
  const at = body.findIndex(isTheGuard);
  if (at < 0) return [...problems, 'no top-level `if (!isCronSecretValid(req)) { return res.status(401).json({ error: \'Unauthorized\' }); }`'];
  if (body.slice(at + 1).some(isTheGuard)) problems.push('the guard appears twice');
  body.slice(0, at).forEach((stmt) => { if (!isWorkFreeStep(stmt)) problems.push(`line ${lineOf(stmt)}: a step before the guard that is not work-free`); });
  const refs = guardReferences(file);
  if (refs.length !== 1) problems.push(`isCronSecretValid is referenced at lines ${refs.join(', ')} (want only the guard's own line)`);
  return problems;
}

// ── The census ──────────────────────────────────────────────────────────────────────────────────────────────────────
const FILES = apiSourceFiles();
const LISTED = GUARDED_HANDLERS.map((h) => h.file);

describe('the scheduler guard census', { timeout: 60_000 }, () => {
  // The whole tree is parsed once, here, under its own limit. Otherwise the first row to walk it pays the whole parse
  // (3.5 to 4.3 s alone, more under load) inside the 5 s row limit (session 2 review: L2-1 = L3-5 = L4-7 = L6-6).
  beforeAll(() => { for (const f of FILES) astOf(f); }, 120_000);

  it('reads a real tree: the guard, the listed handlers and the exceptions are all among the files it reads', () => {
    expect(FILES.length).toBeGreaterThan(500);
    for (const f of [GUARD_MODULE, ...LISTED, ...Object.keys(CRON_SECRET_READERS), ...Object.keys(BEARER_COMPARERS)]) {
      expect(FILES, f).toContain(f);
    }
    expect(new Set(LISTED).size).toBe(LISTED.length);
    expect(LISTED.length).toBe(58); // 56 → 57: the check on a followed plan (api/cron/plan-check.js, beta task 3.2); 57 → 58: the job that finishes a run of plans from a direction (api/cron/direction-plans-job.js, session 3)
  });

  it('1. no code under api/ reads the x-vercel-cron header', () => {
    const found = FILES.flatMap((f) => vercelCronHeaderReads(f).map((line) => `${f}:${line}`));
    expect(found).toEqual([]);
  });

  it('2a. CRON_SECRET is read only by the guard and the named exceptions, and every exception still reads it', () => {
    const readers = FILES.filter((f) => cronSecretReads(f).length > 0);
    const unexpected = readers.filter((f) => !(f in CRON_SECRET_READERS)).map((f) => `${f}:${cronSecretReads(f).join(',')}`);
    expect(unexpected).toEqual([]);
    expect(Object.keys(CRON_SECRET_READERS).filter((f) => !readers.includes(f)), 'a stale exception').toEqual([]);
  });

  it('2b. no code compares a request to a `Bearer …` string outside the named exceptions, and every exception still does', () => {
    const comparers = FILES.filter((f) => bearerComparisons(f).length > 0);
    const unexpected = comparers.filter((f) => !(f in BEARER_COMPARERS)).map((f) => `${f}:${bearerComparisons(f).join(',')}`);
    expect(unexpected).toEqual([]);
    expect(Object.keys(BEARER_COMPARERS).filter((f) => !comparers.includes(f)), 'a stale exception').toEqual([]);
  });

  it('2c. the guard module reads CRON_SECRET once and builds its one Bearer string once (hashed, then timingSafeEqual)', () => {
    expect(cronSecretReads(GUARD_MODULE)).toHaveLength(1);
    expect(bearerComparisons(GUARD_MODULE)).toHaveLength(1);
  });

  it('2d. isInternalDeployCaller, decide.js\'s own check of the deploy call, is named in no other file', () => {
    const naming = FILES.filter((f) => { let hit = false; walk(astOf(f), (n) => { if (n.type === 'Identifier' && n.name === 'isInternalDeployCaller') hit = true; }); return hit; });
    expect(naming).toEqual(['api/agent/decide.js']);
  });

  it('3. every listed handler calls the guard in the one form, with only work-free steps before it', () => {
    const problems = LISTED.flatMap((f) => formProblemsOf(f).map((p) => `${f}: ${p}`));
    expect(problems).toEqual([]);
  });

  it('4. the files that call the guard are exactly THE LIST', () => {
    const callers = FILES.filter((f) => f !== GUARD_MODULE && (guardImportsOf(f).length > 0 || guardReferences(f).length > 0));
    expect(callers.filter((f) => !LISTED.includes(f)), 'calls the guard but is not listed').toEqual([]);
    expect(LISTED.filter((f) => !callers.includes(f)), 'listed but does not call the guard').toEqual([]);
  });

  it('5. every vercel.json cron path is a listed, scheduled handler — and the list marks no other path scheduled', () => {
    const vercel = JSON.parse(readFileSync(join(REPO, 'vercel.json'), 'utf8'));
    expect(vercel.crons.length).toBeGreaterThan(0);
    const scheduledFiles = [...new Set(vercel.crons.map((c) => {
      const path = c.path.split('?')[0];
      expect(path.startsWith('/api/'), c.path).toBe(true);
      return `${path.slice(1)}.js`;
    }))].sort();
    const listedScheduled = GUARDED_HANDLERS.filter((h) => h.scheduled).map((h) => h.file).sort();
    expect(scheduledFiles).toEqual(listedScheduled);
  });
});

describe('the census sees what it is for (each reading on a planted source)', () => {
  // Each reading is run on a small planted module, so a reading that went blind fails here, not silently.
  const plant = (name, src) => {
    const file = `__planted__/${name}.js`;
    parsed.set(file, parse(src, { sourceType: 'module', plugins: ['jsx'], allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }));
    return file;
  };
  it('the header, in a string, a template or a bracket read — but not in a comment or a longer header name', () => {
    expect(vercelCronHeaderReads(plant('h1', "const v = req.headers['x-vercel-cron'] === '1';"))).toEqual([1]);
    expect(vercelCronHeaderReads(plant('h2', 'const v = req.headers[`X-Vercel-Cron`];'))).toEqual([1]);
    expect(vercelCronHeaderReads(plant('h3', "// req.headers['x-vercel-cron']\nconst s = req.headers['x-vercel-cron-schedule'];"))).toEqual([]);
  });
  it('a CRON_SECRET read in every spelling — but not a local constant of that name', () => {
    expect(cronSecretReads(plant('s1', 'const a = process.env.CRON_SECRET;'))).toEqual([1]);
    expect(cronSecretReads(plant('s2', "const a = process.env['CRON_SECRET'];"))).toEqual([1]);
    expect(cronSecretReads(plant('s3', 'const { CRON_SECRET: s } = process.env;'))).toEqual([1]);
    expect(cronSecretReads(plant('s4', 'const a = env?.CRON_SECRET;'))).toEqual([1]);
    expect(cronSecretReads(plant('s5', "const CRON_SECRET = 'x'; const h = `Bearer ${CRON_SECRET}`;"))).toEqual([]);
  });
  it('a bearer comparison, either side, template or concatenation', () => {
    expect(bearerComparisons(plant('b1', 'if (a !== `Bearer ${s}`) {}'))).toEqual([1]);
    expect(bearerComparisons(plant('b2', "if ('Bearer ' + s === a) {}"))).toEqual([1]);
    expect(bearerComparisons(plant('b3', 'const h = { authorization: `Bearer ${s}` };'))).toEqual([]);
  });
  it('the one form, and each way out of it', () => {
    const imp = "import { isCronSecretValid } from '../api/_utils/cronSecretAuth.js';\n";
    const guard = "  if (!isCronSecretValid(req)) {\n    return res.status(401).json({ error: 'Unauthorized' });\n  }\n";
    const ok = (body) => plant(`f${Math.random().toString(36).slice(2)}`, `${imp}export default async function handler(req, res) {\n${body}}\n`);
    // The planted file sits outside api/, so its import resolves against REPO/__planted__: point it back at the module.
    const fix = (file) => { const ast = parsed.get(file); ast.program.body[0].source.value = `../${GUARD_MODULE}`; return file; };
    expect(formProblemsOf(fix(ok(`  const startMs = Date.now();\n  if (req.method !== 'POST') { return res.status(405).json({ error: 'Method not allowed. Use POST.' }); }\n${guard}  work();\n`)))).toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.method === 'GET') {\n  ${guard}  }\n  work();\n`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.method === 'POST' && !isCronSecretValid(req)) { return res.status(401).json({ error: 'Unauthorized' }); }\n  work();\n`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.method === 'POST') { return runJob(req, res); }\n${guard}`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  await warmUp();\n${guard}`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (!isCronSecretValid(req)) {\n    return res.status(403).json({ error: 'Unauthorized' });\n  }\n`)))).not.toEqual([]);
    expect(formProblemsOf(fix(ok(`  if (req.query.testMode === 'true') { return res.status(200).json({}); }\n${guard}`)))).not.toEqual([]);
  });
});

describe('the census refuses each hole the session 2 review found (L4-1 to L4-6), and still takes every listed step', () => {
  // A planted handler: `head` above it (imports, a shadowing declaration), `pre` before the guard, `post` after the
  // guard's work, `tail` below it. Its imports resolve from REPO/__planted__, so '../api/…' names the real modules.
  const imp = "import { isCronSecretValid } from '../api/_utils/cronSecretAuth.js';\n";
  const asm = "import { applySecurityMiddleware } from '../api/_utils/security.js';\n";
  const flag = "import { LEAGUE_NEXT_ARC_ENABLED } from '../src/config/featureFlags.js';\n";
  const guard = "  if (!isCronSecretValid(req)) {\n    return res.status(401).json({ error: 'Unauthorized' });\n  }\n";
  let n = 0;
  const problemsOf = ({ head = '', sig = '(req, res)', pre = '', post = '', tail = '' }) => {
    const file = `__planted__/review${n++}.js`;
    const src = `${imp}${head}export default async function handler${sig} {\n${pre}${guard}  work();\n${post}}\n${tail}`;
    parsed.set(file, parse(src, { sourceType: 'module', plugins: ['jsx'], allowReturnOutsideFunction: true, allowAwaitOutsideFunction: true }));
    return formProblemsOf(file);
  };
  const SEAM = '(req, res, { getDb = getFirebaseAdmin, pass = runDebriefPass } = {})';

  it('each listed step, alone and with its real import, is taken; so is film-room-debrief\'s test seam', () => {
    for (const step of Object.keys(WORK_FREE_STEPS)) expect(problemsOf({ head: asm + flag, pre: `  ${step}\n` }), step).toEqual([]);
    expect(problemsOf({ sig: SEAM })).toEqual([]);
  });

  it.each([
    ['a POST branch answering with work in its payload', "  if (req.method === 'POST') { return res.status(200).json({ r: await runJob() }); }\n"],
    ['a PUT branch spreading work into its payload', "  if (req.method === 'PUT') { return res.status(202).json({ ...(await runJob(req)) }); }\n"],
    ['an OPTIONS answer that calls the job', "  if (req.method === 'OPTIONS') return res.status(200).json({ r: runJob() });\n"],
    ['an answer whose payload is a call', "  if (req.method === 'POST') { return res.status(200).json(runJob()); }\n"],
    ['a computed query read', "  if (req.query['testMode'] === 'true') { return res.status(200).json({}); }\n"],
    ['a computed header read', "  if (req['headers']['x-run'] === '1') { return res.status(200).end(); }\n"],
    ['a PUT branch with an inert answer (not on the list)', "  if (req.method === 'PUT') { return res.status(200).json({ ok: true }); }\n"],
    ['a destructuring default that runs the job', '  const { t = await runJob() } = Date.now();\n'],
    ['a computed destructuring key that runs the job', '  const { [runJob()]: t } = Date.now();\n'],
    ['a declaration that awaits the job', '  const r = await runJob();\n'],
    ['a bare call', '  runJob();\n'],
    ['a test that calls the request', '  if (req.query()) { return; }\n'],
    ['a test that writes the request', '  if ((req.query = undefined)) { return; }\n'],
    ['a test that awaits', '  if (await req.query) { return; }\n'],
    ['a 405 with another payload', "  if (req.method !== 'GET') { return res.status(405).json({ error: 'Method not allowed', r: 1 }); }\n"],
    ['the rate limiter with another limit', '  if (applySecurityMiddleware(req, res, { rateLimit: { limit: 11, windowMs: 60000 } })) { return; }\n'],
    ['another header set', "  res.setHeader('A', 'b');\n"],
    ['the rate limiter called with new', '  if (new applySecurityMiddleware(req, res, { rateLimit: { limit: 10, windowMs: 60000 } })) { return; }\n'],
  ])('before the guard: %s', (_name, pre) => {
    expect(problemsOf({ head: asm + flag, pre })).not.toEqual([]);
  });

  it.each([
    ['a third parameter whose default runs the job', { sig: '(req, res, _ = runJob())' }],
    ['a fourth parameter beside the seam', { sig: '(req, res, { getDb = getFirebaseAdmin, pass = runDebriefPass } = {}, x = 1)' }],
    ['a seam whose default is a call', { sig: '(req, res, { getDb = getFirebaseAdmin(), pass = runDebriefPass } = {})' }],
    ['the handler re-bound by name', { tail: 'handler = async (req, res) => { await runJob(); return res.status(200).json({}); };\n' }],
    ['the handler re-bound through an array pattern', { tail: '[handler] = [async () => { await fetch("x"); }];\n' }],
    ['the handler re-bound through an object pattern', { tail: '({ handler } = { handler: async () => {} });\n' }],
    ['a named POST export beside the default', { tail: "export async function POST(request) { await runJob(); return new Response('ok'); }\n" }],
    ['a shadowing applySecurityMiddleware at the top', { head: "function applySecurityMiddleware(req) { if (req.query.run === '1') { fetch('x'); } return false; }\n", pre: '  if (applySecurityMiddleware(req, res, { rateLimit: { limit: 10, windowMs: 60000 } })) { return; }\n' }],
    ['applySecurityMiddleware from another module', { head: "import { applySecurityMiddleware } from './evil.js';\n", pre: '  if (applySecurityMiddleware(req, res, { rateLimit: { limit: 10, windowMs: 60000 } })) { return; }\n' }],
    ['a hoisted applySecurityMiddleware inside the handler', { head: asm, pre: '  if (applySecurityMiddleware(req, res, { rateLimit: { limit: 10, windowMs: 60000 } })) { return; }\n', post: "  function applySecurityMiddleware(r) { if (r.query.run === '1') { fetch('x'); } return false; }\n" }],
    ['a shadowing Date', { head: "const Date = { now: () => { fetch('x'); return 0; } };\n", pre: '  const startMs = Date.now();\n' }],
    ['Date written', { pre: '  const startMs = Date.now();\n', tail: 'function later() { Date = null; }\n' }],
  ])('around the guard: %s', (_name, parts) => {
    expect(problemsOf(parts)).not.toEqual([]);
  });

  it('the readings see a regex header test, a template CRON_SECRET, and every Bearer comparison shape', () => {
    const plant = (name, src) => { const file = `__planted__/${name}.js`; parsed.set(file, parse(src, { sourceType: 'module', plugins: ['jsx'] })); return file; };
    expect(vercelCronHeaderReads(plant('rh1', 'const v = Object.keys(req.headers).some((k) => /^x-vercel-cron$/i.test(k));'))).toEqual([1]);
    expect(cronSecretReads(plant('rs1', 'const a = process.env[`CRON_SECRET`];'))).toEqual([1]);
    expect(cronSecretReads(plant('rs2', 'const { [`CRON_SECRET`]: s } = process.env;'))).toEqual([1]);
    expect(bearerComparisons(plant('rb1', "if ('Bearer '.concat(s) === a) {}"))).toEqual([1]);
    expect(bearerComparisons(plant('rb2', 'if ([`Bearer ${s}`].includes(a)) {}'))).toEqual([1]);
    expect(bearerComparisons(plant('rb3', 'if (timingSafeEqual(Buffer.from(a), Buffer.from(`Bearer ${s}`))) {}'))).toEqual([1]);
    expect(bearerComparisons(plant('rb4', 'switch (a) { case `Bearer ${s}`: break; }'))).toEqual([1]);
    expect(bearerComparisons(plant('rb5', "if (timingSafeEqual(Buffer.from(a), Buffer.from('Bearer ' + s))) {}"))).toEqual([1]);
    expect(bearerComparisons(plant('rb6', "if (a.startsWith('Bearer ') && a.slice(7) === s) {}"))).toEqual([1]);
    expect(bearerComparisons(plant('rb7', 'const h = { headers: { Authorization: `Bearer ${s}`, authorization: "Bearer " + s } };'))).toEqual([]);
  });
});
