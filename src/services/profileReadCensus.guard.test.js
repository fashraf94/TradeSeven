// src/services/profileReadCensus.guard.test.js
//
// Pilot audit, item A: NO SCREEN READS ANOTHER PLAYER'S PROFILE.
//
// users/{uid} holds the player's e-mail, and firestore.rules lets a signed-in account read its own and no other
// (test/rules/usersOwnerRead.rules.mjs proves the rule). This guard keeps the app inside it: every place under src/ that
// names the collection is listed here, with WHOSE profile it opens. A new one turns a row red: other players' names come
// from the server (GET /api/tournament/player-names, tournamentGroupService.js fetchDisplayNames), and anything else of
// another player's needs a server answer of its own.
//
// How it looks: every string that starts with `users`, in any spelling (a path in back quotes, a list, a whole
// collection group), comments left out. The `users` picture on a League screen is a prop (name= or icon=), not a path.
// LIMIT: a name put together from pieces ('us' + 'ers') is not seen; nothing in src/ does that.
//
// MUTATION CHECK: read users/{uid} in the League's name lookup again, or call getUserData with another id → red.

import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** file → the id behind each mention of the collection, in order. Every one is the signed-in player's own. */
const OWN_PROFILE_ONLY = Object.freeze({
  // The repair of a missing profile, the sign-up, the sign-in; getUserData and updateUserStats (whose callers are
  // pinned below); the Google sign-in.
  'firebase/authService.js': ['user.uid', 'user.uid', 'user.uid', 'userId', 'userId', 'user.uid'],
  // The player's own bookmarks, users/{uid}/exploreBookmarks.
  'components/Explore/exploreSources.js': ['uid', 'uid', 'uid'],
  // A list of ALL profiles, refused by the rules. Dead: nothing imports this old test page (the last row).
  'test/FirebaseTest.jsx': ['(the whole list)'],
});

const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const files = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!['__fixtures__', '__mocks__', 'node_modules'].includes(e.name)) walk(p); }
    else if (/\.[cm]?[jt]sx?$/.test(e.name) && !/\.(test|spec)\.|\.ARCHIVED\./.test(e.name)) files.push(p);
  }
})(SRC);
const sources = files.map((f) => [path.relative(SRC, f).split(path.sep).join('/'), stripComments(readFileSync(f, 'utf8'))]);

const MENTION = /(?<!\b(?:name|icon)=\{?)(['"`])users(?:\1|\/)/g;
const whose = (src, end) => /^\s*,\s*([\w.?]+)/.exec(src.slice(end))?.[1] ?? /^\$\{([^}]+)\}/.exec(src.slice(end))?.[1] ?? '(the whole list)';
const mentions = (src) => [...src.matchAll(MENTION)].map((m) => whose(src, m.index + m[0].length));

/** The arguments every call of `fn` outside its own definition gets, as `file: argument`. */
const callsOf = (fn) => sources.flatMap(([rel, src]) => [...src.matchAll(new RegExp(`(?<!function )\\b${fn}\\(\\s*([^,)]*)`, 'g'))].map((m) => `${rel}: ${m[1].trim()}`));

describe('no screen reads another player\'s profile', () => {
  it('the guard sees what it looks for: each spelling is found, the picture is not', () => {
    const seen = (code) => mentions(stripComments(code));
    expect(seen("getDoc(doc(db, 'users', otherUid))")).toEqual(['otherUid']);
    expect(seen('getDoc(doc(db, `users/${otherUid}`))')).toEqual(['otherUid']);
    expect(seen('getDocs(collection(db, "users"))')).toEqual(['(the whole list)']);
    expect(seen("db.collection('users').doc(otherUid)")).toEqual(['(the whole list)']);
    expect(seen("const COLLECTION = 'users';")).toEqual(['(the whole list)']);
    expect(seen('<LIcon name="users" size={13} /> <Row icon="users" /> // doc(db, \'users\', uid)\n/* \'users\' */')).toEqual([]);
    expect(files.length).toBeGreaterThan(500);
  });

  it('every place that opens a profile opens the signed-in player\'s own', () => {
    const found = Object.fromEntries(sources.map(([rel, src]) => [rel, mentions(src)]).filter(([, list]) => list.length > 0));
    expect(found).toEqual(OWN_PROFILE_ONLY);
  });

  it('the two helpers that take an id are only ever given the player\'s own', () => {
    expect(callsOf('getUserData')).toEqual(['firebase/authService.js: user.uid']);
    expect(callsOf('updateUserStats')).toEqual(['contexts/UserContext.jsx: prev.uid']); // `prev`: the session's own player
  });

  it('the old test page that lists every profile is dead: nothing opens it', () => {
    expect(sources.filter(([rel, src]) => rel !== 'test/FirebaseTest.jsx' && /FirebaseTest/.test(src)).map(([rel]) => rel)).toEqual([]);
  });
});
