// @vitest-environment jsdom
// src/hooks/useTraits.failedLoad.jsdom.test.jsx
//
// Pilot audit, item F: one failed load must not wipe an agent's equipped traits.
//
// useTraits takes a trait off when none of its rules is left, and saves the shorter list. It took "no rules in the
// list" for "the rules are gone", so a list that failed to load, came back empty, or belonged to another agent cost the
// player every trait. The twin: when the agent's own page failed to load, the hook held "nothing equipped", and the
// next equip saved that one trait and dropped the others.
//
// The REAL useForge and useTraits together, as the Forge and the Traits sheet mount them, over a made-up database.
// What is watched is the save itself: updateAgentSettings(agentId, { equippedTraits }).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';

vi.mock('../firebase/config', () => ({ db: {}, auth: { currentUser: { uid: 'u1' } }, default: {} }));
vi.mock('firebase/firestore');
const saves = vi.hoisted(() => []);
const world = vi.hoisted(() => ({}));
vi.mock('../services/agentService', async (importOriginal) => ({
  ...(await importOriginal()),
  updateAgentSettings: vi.fn(async (id, patch) => { saves.push({ id, traits: patch.equippedTraits?.map((t) => t.traitId) }); return {}; }),
}));
vi.mock('../services/forgeService', async (importOriginal) => ({
  ...(await importOriginal()),
  createRule: vi.fn(async (agentId, rule) => {
    const id = `made-${rule.traitId}-${rule.sourceRef}`;
    world.made.push(id);
    world.rules[agentId] = [...world.rules[agentId], { id, traitId: rule.traitId, sourceRef: rule.sourceRef }];
    return id;
  }),
  softDeleteRule: vi.fn(async (agentId, ruleId) => {
    world.rules[agentId] = world.rules[agentId].map((r) => (r.id === ruleId ? { ...r, isDeleted: true } : r));
  }),
}));

import * as fs from 'firebase/firestore';
import { useForge } from './useForge';
import { useTraits } from './useTraits';
import { TRAIT_LIBRARY } from '../data/traitLibrary';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const [T1, T2] = TRAIT_LIBRARY;
const T3 = TRAIT_LIBRARY.find((t) => t.dnaGroup !== T1.dnaGroup && t.dnaGroup !== T2.dnaGroup);
const entry = (t) => ({ traitId: t.id, strength: 'moderate', isCustom: false, equippedAt: 1 });
const ruleOf = (t, over = {}) => ({ id: `rule-${t.id}`, traitId: t.id, sourceRef: t.ruleIds[0], ...over });
const ids = (list) => list.map((t) => t.traitId);

let root;
let live;
function Probe({ agentId }) {
  const forge = useForge(agentId);
  live = { forge, traits: useTraits(agentId, forge) };
  return null;
}
const settle = async () => { for (let i = 0; i < 12; i += 1) await act(async () => { await new Promise((r) => setTimeout(r, 0)); }); };
const open = async (agentId) => { await act(async () => { root.render(<Probe agentId={agentId} />); }); await settle(); };
const doing = async (fn) => { let out; await act(async () => { out = await fn(); }); await settle(); return out; };
const shown = () => ids(live.traits.equippedTraits);
const snap = (list) => ({ docs: list.map(({ id, ...d }) => ({ id, data: () => d })), empty: !list.length, size: list.length });
const offline = () => Object.assign(new Error('offline'), { code: 'unavailable' });

beforeEach(() => {
  saves.length = 0;
  Object.assign(world, {
    agents: { a1: { equippedTraits: [entry(T1), entry(T2)] }, a2: { equippedTraits: [entry(T3)] } },
    rules: { a1: [ruleOf(T1), ruleOf(T2)], a2: [ruleOf(T3)] },
    made: [],
    failRules: new Set(),
    failPages: 0,
    hold: null, // set to a promise: the next rules read answers when it does, with the list as it was when asked
  });
  fs.doc.mockImplementation((_db, ...p) => ({ path: p.join('/') }));
  fs.collection.mockImplementation((_db, ...p) => ({ path: p.join('/') }));
  fs.query.mockImplementation((ref) => ref);
  fs.orderBy.mockImplementation(() => null);
  fs.getDoc.mockImplementation(async (ref) => {
    if (world.failPages > 0) { world.failPages -= 1; throw offline(); }
    const page = world.agents[ref.path.split('/')[1]];
    return { exists: () => !!page, data: () => page };
  });
  fs.getDocs.mockImplementation(async (ref) => {
    const [, id, sub] = ref.path.split('/');
    if (sub !== 'rules') return snap([]);
    const list = [...(world.rules[id] ?? [])];
    const wait = world.hold;
    if (wait) { world.hold = null; await wait; }
    if (world.failRules.has(id)) throw offline();
    return snap(list);
  });
  for (const m of ['error', 'warn', 'log']) vi.spyOn(console, m).mockImplementation(() => {});
  root = createRoot(document.createElement('div'));
});
afterEach(async () => { await act(async () => root.unmount()); vi.restoreAllMocks(); });

describe('a rules list that was not read judges nothing', () => {
  it('F1 the rules fail to load once: nothing is saved, both traits stay', async () => {
    world.failRules.add('a1');
    await open('a1');
    expect(saves).toEqual([]);
    expect(shown()).toEqual([T1.id, T2.id]);
  });

  it('F2 the rules come back empty: nothing is saved, both traits stay', async () => {
    world.rules.a1 = [];
    await open('a1');
    expect(saves).toEqual([]);
    expect(shown()).toEqual([T1.id, T2.id]);
  });

  it('F3 the player moves to another agent whose rules fail to load: that agent keeps its traits', async () => {
    world.failRules.add('a2');
    await open('a1');
    await open('a2');
    expect(saves).toEqual([]);
    expect(shown()).toEqual([T3.id]);
  });

  it('F6 the reload after an equip fails: the new trait is not taken off again', async () => {
    await open('a1');
    world.failRules.add('a1');
    expect(await doing(() => live.traits.equipTrait(T3.id))).toMatchObject({ success: true });
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id, T2.id, T3.id] }]);
    expect(shown()).toEqual([T1.id, T2.id, T3.id]);
  });

  it('F7 an older load that answers last, with the list from before the equip, does not take the new trait off', async () => {
    await open('a1');
    let release;
    world.hold = new Promise((r) => { release = r; });
    let older;
    await act(async () => { older = live.forge.reloadData(); });
    expect(await doing(() => live.traits.equipTrait(T3.id))).toMatchObject({ success: true });
    await doing(async () => { release(); await older; });
    expect(live.forge.rules.some((r) => r.traitId === T3.id)).toBe(false); // the stale list is what the hook now holds
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id, T2.id, T3.id] }]);
    expect(shown()).toEqual([T1.id, T2.id, T3.id]);
  });
});

describe('a rules list from an earlier visit, or an earlier load, judges nothing', () => {
  it('F8 back at an agent that got a trait on another device, and its rules fail to load this time: the new trait stays', async () => {
    await open('a1');
    world.failRules.add('a2').add('a1');
    await open('a2');
    world.agents.a1.equippedTraits = [entry(T1), entry(T2), entry(T3)];
    await open('a1');
    expect(live.forge.rules.map((r) => r.traitId)).toEqual([T1.id, T2.id]);         // the list of the first visit
    expect(saves).toEqual([]);
    expect(shown()).toEqual([T1.id, T2.id, T3.id]);
  });

  it('F9 the load at opening answers last, after an equip: the new trait is not taken off', async () => {
    let release;
    world.hold = new Promise((r) => { release = r; });
    await open('a1');
    expect(await doing(() => live.traits.equipTrait(T3.id))).toMatchObject({ success: true });
    await doing(async () => { release(); });
    expect(live.forge.rules.some((r) => r.traitId === T3.id)).toBe(false);           // the list from before the equip
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id, T2.id, T3.id] }]);
    expect(shown()).toEqual([T1.id, T2.id, T3.id]);
  });

  it('F10 the player moves to another agent while a change is being made: it is saved for the first, and the second keeps its own', async () => {
    await open('a1');
    let release;
    const wait = new Promise((r) => { release = r; });
    const read = fs.getDoc.getMockImplementation();
    fs.getDoc.mockImplementationOnce(async (ref) => { await wait; return read(ref); }); // the "is a battle live?" check
    let change;
    await act(async () => { change = live.traits.equipTrait(T3.id); });
    await open('a2');
    await doing(async () => { release(); await change; });
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id, T2.id, T3.id] }]);
    expect(shown()).toEqual([T3.id]);
  });
});

describe('nothing is saved before the agent’s own traits were read', () => {
  it('F4 the agent’s page fails once: an equip is refused before anything is made, and the next try keeps all three', async () => {
    world.failPages = 1;
    await open('a1');
    expect(shown()).toEqual([]);
    expect(await doing(() => live.traits.equipTrait(T3.id))).toEqual({ success: false, error: 'traits_not_loaded' });
    expect(world.made).toEqual([]);
    expect(saves).toEqual([]);
    expect(live.forge.toast).toBe("Couldn't update that trait. Please try again.");
    expect(shown()).toEqual([T1.id, T2.id]); // the refusal read the page again
    expect(await doing(() => live.traits.equipTrait(T3.id))).toMatchObject({ success: true });
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id, T2.id, T3.id] }]);
  });

  it('F4b taking a trait off, and changing its strength, are refused the same way', async () => {
    world.failPages = 1;
    await open('a1');
    world.failPages = 1; // the refusal's own read fails too
    expect(await doing(() => live.traits.unequipTrait(T1.id))).toEqual({ success: false, error: 'traits_not_loaded' });
    expect(await doing(() => live.traits.setTraitStrength(T1.id, 'dominant'))).toEqual({ success: false, error: 'traits_not_loaded' });
    expect(saves).toEqual([]);
    expect(world.rules.a1.filter((r) => r.isDeleted)).toEqual([]);
  });

  it('F4c a trait was put on from another device between the failed read and the tap: it stays, for the rules are read again too', async () => {
    world.failPages = 1;
    await open('a1');
    world.agents.a1.equippedTraits = [entry(T1), entry(T2), entry(T3)];
    world.rules.a1 = [ruleOf(T1), ruleOf(T2), ruleOf(T3)];
    expect(await doing(() => live.traits.unequipTrait(T1.id))).toEqual({ success: false, error: 'traits_not_loaded' });
    expect(saves).toEqual([]);
    expect(shown()).toEqual([T1.id, T2.id, T3.id]);
  });

  it('F11 the first agent’s page answers after the player moved on: the second’s traits stay on screen', async () => {
    let release;
    const wait = new Promise((r) => { release = r; });
    const read = fs.getDoc.getMockImplementation();
    fs.getDoc.mockImplementationOnce(async (ref) => { await wait; return read(ref); });
    await open('a1');
    await open('a2');
    expect(shown()).toEqual([T3.id]);
    await doing(async () => { release(); });
    expect(shown()).toEqual([T3.id]);
    expect(saves).toEqual([]);
  });

  it('F5 the player moves to another agent whose own page fails to load: it keeps its traits, and the first agent’s are not shown for it', async () => {
    await open('a1');
    world.failPages = 1;
    await open('a2');
    expect(saves).toEqual([]);
    expect(shown()).toEqual([]);
    expect(await doing(() => live.traits.equipTrait(T1.id))).toEqual({ success: false, error: 'traits_not_loaded' });
    expect(saves).toEqual([]);
  });
});

describe('CONTROL: what was right stays right', () => {
  it('FC1 everything loads: nothing is saved, both stay', async () => {
    await open('a1');
    expect(saves).toEqual([]);
    expect(shown()).toEqual([T1.id, T2.id]);
  });

  it('FC2 one trait’s rules really were deleted: that trait comes off, and only that one', async () => {
    world.rules.a1 = [ruleOf(T1), ruleOf(T2, { isDeleted: true })];
    await open('a1');
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id] }]);
    expect(shown()).toEqual([T1.id]);
  });

  it('FC3 a trait whose rule is deleted while the page is open comes off after the reload', async () => {
    await open('a1');
    world.rules.a1 = [ruleOf(T1), ruleOf(T2, { isDeleted: true })];
    await doing(() => live.forge.reloadData());
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id] }]);
  });

  it('FC4 an equip, then taking it off: two saves, each of the whole list', async () => {
    await open('a1');
    expect(await doing(() => live.traits.equipTrait(T3.id))).toMatchObject({ success: true });
    expect(world.made).toHaveLength(T3.ruleIds.length);
    expect(await doing(() => live.traits.unequipTrait(T3.id))).toEqual({ success: true });
    expect(saves).toEqual([{ id: 'a1', traits: [T1.id, T2.id, T3.id] }, { id: 'a1', traits: [T1.id, T2.id] }]);
  });

  it('FC5 moving between two agents that both load: each shows its own', async () => {
    await open('a1');
    await open('a2');
    expect(shown()).toEqual([T3.id]);
    await open('a1');
    expect(shown()).toEqual([T1.id, T2.id]);
    expect(saves).toEqual([]);
  });

  it('FC6 a live battle still refuses a change with its own sentence', async () => {
    world.agents.a1.activeBattleId = 'b1';
    await open('a1');
    expect(await doing(() => live.traits.equipTrait(T3.id))).toEqual({ success: false, error: 'battle_active' });
    expect(live.forge.toast).toMatch(/while a battle is live/);
    expect(saves).toEqual([]);
  });
});
