/**
 * useTraits — Manages trait equip/unequip/strength for the agent.
 *
 * Traits are a UI abstraction over Forge rules. Equipping a trait writes 2-4
 * bundle-independent, traitId-keyed rule docs (via useForge.addTraitRule); the
 * deploy projection selects them by traitId ∈ equippedTraits, NOT by bundle
 * membership (api/_utils/projectActiveRules.js).
 *
 * This hook provides:
 * - equippedTraits: array of equipped trait objects with current strength
 * - equipTrait(traitId, strength): equip a trait at a strength level
 * - unequipTrait(traitId): remove a trait and soft-delete its traitId-keyed rules
 * - setTraitStrength(traitId, strength): change strength (re-writes params)
 * - getGroupSlotUsage(groupId): { used, max } for a DNA group
 * - activeComboLabel: the current combo label or null
 * - canEquip(traitId): boolean — checks slot availability
 */

import { withEpochToken } from '../services/compositionIdentityClient';
import { useState, useEffect, useMemo, useCallback } from 'react';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { softDeleteRule, resolveArchetypeForCompat } from '../services/forgeService';
import { updateAgentSettings } from '../services/agentService';
import { isRuleCompatActive, evaluateRuleCompatWrite, emitRuleCompatEvents } from '../services/ruleCompatGuard';
import { classifyRuleHardSoft } from '../components/Forge/workshop/hardSoftHelper';
import { RULE_COMPAT_MODE } from '../config/featureFlags';
import { FORGE_RULE_TEMPLATES } from '../data/forgeKnowledgeBase';
import { DNA_GROUPS } from '../data/dnaGroups';
import { TRAIT_LIBRARY, TRAIT_BY_ID } from '../data/traitLibrary';
import { getActiveComboLabel } from '../data/traitCombos';

// Build a Map of template ID → full KB template object for O(1) lookup
const TEMPLATE_MAP = new Map(
  FORGE_RULE_TEMPLATES.map(t => [t.id, t])
);

// Client-side battle-lock copy. Exported so the dashboard TraitsSheet's ERROR_COPY
// reuses the exact same string for its battle_active banner.
export const BATTLE_LOCK_MSG =
  "Can't change traits while a battle is live — changes apply to your next deploy.";

// Handed to forge.showToast when a change is refused because this agent's traits were never read. The dashboard's
// TraitsSheet says the same sentence itself, as for any code it does not name.
const NOT_LOADED_MSG = "Couldn't update that trait. Please try again.";

// Nothing equipped, or nothing read yet. One shared list, so it is the same object on every render.
const NO_ENTRIES = Object.freeze([]);

/**
 * @param {string} agentId - The agent's Firestore document ID
 * @param {Object} forge - The return value of useForge(agentId) from the parent component
 */
export function useTraits(agentId, forge) {
  // Pilot audit, item F: the entries travel with the agent they were READ for. Every save sends the whole list, so a
  // list that never loaded, or that belongs to the agent shown before this one, must neither be shown nor saved.
  const [loaded, setLoaded] = useState({ agentId: null, entries: NO_ENTRIES });
  const traitsLoaded = Boolean(agentId) && loaded.agentId === agentId;
  const equippedTraitEntries = traitsLoaded ? loaded.entries : NO_ENTRIES;
  const setEquippedTraitEntries = useCallback((entries) => {
    setLoaded((prev) => (prev.agentId === agentId ? { agentId, entries } : prev));
  }, [agentId]);
  const [readAttempt, setReadAttempt] = useState(0);
  const [loading, setLoading] = useState(false);

  // ── Load equipped traits from agent doc ──────────────────
  useEffect(() => {
    if (!agentId) return;
    let cancelled = false;

    const loadTraits = async () => {
      setLoading(true);
      try {
        const agentRef = doc(db, 'agents', agentId);
        const snap = await getDoc(agentRef);
        if (!cancelled && snap.exists()) {
          setLoaded({ agentId, entries: snap.data().equippedTraits || NO_ENTRIES });
        }
      } catch (err) {
        console.error('[useTraits] Failed to load equipped traits:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadTraits();
    return () => { cancelled = true; };
  }, [agentId, readAttempt]);

  // ── Persist equipped traits to agent doc ─────────────────
  // R1(a) (Release 2, founder ruling 2026-07-10): routed through the
  // rev-bumping server endpoint — equippedTraits feeds the deploy projection,
  // so its writes must move agent.settingsRev (raw updateDoc bypassed that).
  // Error semantics preserved: log, never throw (the orphan auto-unequip
  // effect below relies on persist being non-fatal). Returns true/false so
  // callers with a DESTRUCTIVE follow-up (unequip's rule soft-deletes) can
  // abort when the server never accepted the trait-layer change
  // (/code-review, Phase-2).
  const persistTraits = useCallback(async (entries) => {
    if (!agentId) return false;
    try {
      await updateAgentSettings(agentId, { equippedTraits: entries });
      return true;
    } catch (err) {
      console.error('[useTraits] Failed to persist equipped traits:', err);
      return false;
    }
  }, [agentId]);

  // ── Auto-unequip traits whose rule docs no longer exist ──
  // Trait rules are bundle-independent (projected at deploy by traitId), so a
  // trait is orphaned only when it has zero surviving (non-deleted) rule docs —
  // e.g. a rule was deleted, or an archetype reseed removed the old set. The
  // loading guard avoids judging "orphaned" before forge.rules has loaded.
  //
  // Pilot audit, item F: this SAVES, so it judges only from a list that was read:
  // the latest rules load came back without an error, for this agent
  // (forge.rulesAgentId), and is not empty. One failed load used to take every
  // trait off. The price of "not empty": when every rule of an agent really is
  // gone, its traits stay listed until the player takes them off.
  useEffect(() => {
    if (forge?.loading) return;
    if (!equippedTraitEntries.length || !forge?.rules?.length) return;
    if (forge.rulesAgentId !== agentId) return;

    const orphaned = equippedTraitEntries.filter(et => {
      const traitRules = forge.rules.filter(r => r.traitId === et.traitId && !r.isDeleted);
      return traitRules.length === 0;
    });

    if (orphaned.length === 0) return;

    // Silently remove orphaned traits (no toast)
    const cleaned = equippedTraitEntries.filter(
      et => !orphaned.some(o => o.traitId === et.traitId)
    );
    setEquippedTraitEntries(cleaned);
    persistTraits(cleaned);
  }, [agentId, forge?.loading, forge?.rules, forge?.rulesAgentId, equippedTraitEntries, setEquippedTraitEntries, persistTraits]);

  // ── Enriched equipped traits (merge entries with trait definitions) ──
  const equippedTraits = useMemo(() => {
    return equippedTraitEntries
      .map(entry => {
        const def = TRAIT_BY_ID[entry.traitId];
        if (!def) return null;
        return { ...def, ...entry };
      })
      .filter(Boolean);
  }, [equippedTraitEntries]);

  // ── Active combo label ───────────────────────────────────
  const activeComboLabel = useMemo(() => {
    const ids = equippedTraitEntries.map(e => e.traitId);
    return getActiveComboLabel(ids);
  }, [equippedTraitEntries]);

  // ── Slot usage per DNA group ─────────────────────────────
  const getGroupSlotUsage = useCallback((groupId) => {
    const group = DNA_GROUPS[groupId];
    if (!group) return { used: 0, max: 0 };
    const used = equippedTraitEntries.filter(e => {
      const def = TRAIT_BY_ID[e.traitId];
      return def && def.dnaGroup === groupId;
    }).length;
    return { used, max: group.maxTraits };
  }, [equippedTraitEntries]);

  // ── Can equip check ──────────────────────────────────────
  const canEquip = useCallback((traitId) => {
    const def = TRAIT_BY_ID[traitId];
    if (!def) return false;
    // Already equipped?
    if (equippedTraitEntries.some(e => e.traitId === traitId)) return false;
    // Slot available?
    const { used, max } = getGroupSlotUsage(def.dnaGroup);
    return used < max;
  }, [equippedTraitEntries, getGroupSlotUsage]);

  // ── Battle-lock (defensive) ──────────────────────────────
  // Refuse trait writes while a battle is live — protects BOTH callers: the
  // dashboard TraitsSheet (also slot-disabled via benchLocked) and the Forge
  // trait UI (which had no guard). Fresh getDoc is authoritative (no stale prop);
  // fail-open on a read error is acceptable for a client-side backstop on a
  // single-user-per-agent, soon-to-retire mechanism. The Forge path surfaces the
  // message via forge.showToast; the dashboard reads the returned
  // { error: 'battle_active' } for its ErrorBanner.
  const refusedForBattle = useCallback(async () => {
    if (!agentId) return false;
    try {
      const snap = await getDoc(doc(db, 'agents', agentId));
      if (snap.exists() && snap.data().activeBattleId) {
        forge?.showToast?.(BATTLE_LOCK_MSG);
        return true;
      }
    } catch (err) {
      console.error('[useTraits] battle-lock check failed (allowing write):', err);
    }
    return false;
  }, [agentId, forge]);

  // ── No change before this agent's traits were read (pilot audit, item F) ──
  // Asked first by all three writers, before a rule document is made. The refusal
  // starts another read, so the next try works once the page can be read again. The
  // rules are read again with it: a trait put on from another device since they were
  // read would look like one whose rules are gone, and be taken off.
  const refusedBeforeLoad = useCallback(() => {
    if (traitsLoaded) return false;
    setReadAttempt((n) => n + 1);
    forge?.reloadData?.();
    forge?.showToast?.(NOT_LOADED_MSG);
    return true;
  }, [traitsLoaded, forge]);

  // ── Equip a trait ────────────────────────────────────────
  const equipTrait = useCallback(async (traitId, strength = 'moderate') => {
    if (refusedBeforeLoad()) return { success: false, error: 'traits_not_loaded' };
    if (await refusedForBattle()) return { success: false, error: 'battle_active' };
    const def = TRAIT_BY_ID[traitId];
    if (!def) return { success: false, error: 'unknown_trait' };

    // Slot check
    const { used, max } = getGroupSlotUsage(def.dnaGroup);
    if (used >= max) return { success: false, error: 'slots_full' };

    // Already equipped?
    if (equippedTraitEntries.some(e => e.traitId === traitId)) {
      return { success: false, error: 'already_equipped' };
    }

    const profile = def.strengthProfiles[strength];
    if (!profile) return { success: false, error: 'invalid_strength' };

    // Check for rule conflicts with already-equipped traits
    const conflictsOverridden = [];
    const existingRuleIds = new Set();
    for (const entry of equippedTraitEntries) {
      const entryDef = TRAIT_BY_ID[entry.traitId];
      if (entryDef) {
        for (const rid of entryDef.ruleIds) existingRuleIds.add(rid);
      }
    }

    // WS1 compat guard: resolve archetype ONCE for the whole trait equip
    // (fence-lite rider 2 — never per-rule fallback reads; shared service
    // resolver). Only read when the guard is active so 'off' stays
    // byte-identical.
    let compatArchetype = null;
    if (isRuleCompatActive()) {
      compatArchetype = await resolveArchetypeForCompat(agentId, null);

      // All-or-nothing pre-check under enforce: a trait whose rules include a
      // hard-category conflict can NEVER equip (the service guard would throw
      // mid-loop, stranding already-created orphan docs on every retry and
      // burying the reason in a generic failure). Evaluate every rule BEFORE
      // creating anything; a block emits its event here (the service never
      // runs for it) and returns the guard's own user-facing copy.
      if (RULE_COMPAT_MODE === 'enforce' && compatArchetype) {
        for (const ruleId of def.ruleIds) {
          const template = TEMPLATE_MAP.get(ruleId);
          const ft = template?.forgeTemplates?.[0];
          if (!ft) continue;
          const result = evaluateRuleCompatWrite({
            archetype: compatArchetype,
            templateId: template.id,
            resolvedHardness: classifyRuleHardSoft(ft.category || template.category || null),
            path: 'create_rule',
            agentId,
          });
          if (result.decision === 'block') {
            await emitRuleCompatEvents({ agentId, archetype: compatArchetype, mode: RULE_COMPAT_MODE, events: result.events });
            forge?.showToast?.(result.blockMessage);
            return { success: false, error: 'rule_compat_blocked' };
          }
        }
      }
    }

    // Add each rule to the bundle
    // Note: if this fails partway through, some rules may remain in the bundle
    // without a trait entry. These act as standalone rules and can be cleaned up manually.
    try {
      for (const ruleId of def.ruleIds) {
        const template = TEMPLATE_MAP.get(ruleId);
        if (!template) {
          console.warn(`[useTraits] Template not found for ruleId: ${ruleId}`);
          continue;
        }

        const paramOverrides = profile[ruleId] || {};

        // "Last Equipped Wins" — if this ruleId already exists from another trait
        if (existingRuleIds.has(ruleId)) {
          conflictsOverridden.push(ruleId);
        }

        await forge.addTraitRule(template, paramOverrides, {
          status: 'active',
          priority: 1,
          traitId: traitId,
          archetype: compatArchetype,
        });
      }
    } catch (err) {
      console.error('[useTraits] Failed to add rules for trait:', err);
      return { success: false, error: 'rule_creation_failed' };
    }

    // Mark conflicting traits as isCustom
    const newEntries = equippedTraitEntries.map(entry => {
      if (conflictsOverridden.length > 0) {
        const entryDef = TRAIT_BY_ID[entry.traitId];
        if (entryDef) {
          const hasConflict = entryDef.ruleIds.some(rid => conflictsOverridden.includes(rid));
          if (hasConflict) return { ...entry, isCustom: true };
        }
      }
      return entry;
    });

    // Add the new trait entry
    const traitEntry = {
      traitId,
      strength,
      isCustom: false,
      equippedAt: Date.now(),
    };
    const updatedEntries = [...newEntries, traitEntry];

    setEquippedTraitEntries(updatedEntries);
    const persisted = await persistTraits(updatedEntries);
    if (!persisted) {
      // The trait layer never reached the server: restore local state so the
      // UI matches reality and report honestly (/code-review Phase-5 — the
      // created rule docs are harmless standalone rules until re-equip).
      setEquippedTraitEntries(equippedTraitEntries);
      return { success: false, error: 'persist_failed' };
    }

    return {
      success: true,
      conflictsOverridden: conflictsOverridden.length > 0 ? conflictsOverridden : undefined,
    };
  }, [agentId, equippedTraitEntries, setEquippedTraitEntries, getGroupSlotUsage, forge, persistTraits, refusedBeforeLoad, refusedForBattle]);

  // ── Unequip a trait ──────────────────────────────────────
  const unequipTrait = useCallback(async (traitId) => {
    if (refusedBeforeLoad()) return { success: false, error: 'traits_not_loaded' };
    if (await refusedForBattle()) return { success: false, error: 'battle_active' };
    const def = TRAIT_BY_ID[traitId];
    if (!def) return { success: false, error: 'unknown_trait' };

    // Drop the trait LAYER first so it stops projecting at deploy, then clean up
    // its rule docs. Trait rules are bundle-independent and keyed by traitId, so
    // soft-deleting this trait's own docs never touches another trait's rules
    // (cross-trait shared rules live as separate docs under their own traitId).
    const updatedEntries = equippedTraitEntries.filter(e => e.traitId !== traitId);
    setEquippedTraitEntries(updatedEntries);
    const persisted = await persistTraits(updatedEntries);
    if (!persisted) {
      // The server still carries the trait layer — soft-deleting its rule
      // docs now would leave a half-unequipped agent whose deploy projection
      // reads a trait with no rules (/code-review, Phase-2). Restore local
      // state to match the server and report the failure.
      setEquippedTraitEntries(equippedTraitEntries);
      return { success: false, error: 'persist_failed' };
    }
    // Best-effort cleanup — never let a reloadData hiccup mask a completed unequip.
    try {
      if (forge?.rules) {
        const traitRules = forge.rules.filter(r => r.traitId === traitId && !r.isDeleted);
        for (const rule of traitRules) {
          try { await softDeleteRule(agentId, rule.id); }
          catch (err) { console.error(`[useTraits] Failed to soft-delete trait rule ${rule.id}:`, err); }
        }
        if (traitRules.length && forge.reloadData) await forge.reloadData();
      }
    } catch (err) {
      console.error('[useTraits] unequip cleanup hiccup (unequip already persisted):', err);
    }

    return { success: true };
  }, [agentId, equippedTraitEntries, setEquippedTraitEntries, forge, persistTraits, refusedBeforeLoad, refusedForBattle]);

  // ── Set trait strength ───────────────────────────────────
  const setTraitStrength = useCallback(async (traitId, newStrength) => {
    if (refusedBeforeLoad()) return { success: false, error: 'traits_not_loaded' };
    if (await refusedForBattle()) return { success: false, error: 'battle_active' };
    const def = TRAIT_BY_ID[traitId];
    if (!def) return { success: false, error: 'unknown_trait' };

    const profile = def.strengthProfiles[newStrength];
    if (!profile) return { success: false, error: 'invalid_strength' };

    // Update paramValues on each bundled rule in Firestore
    if (forge?.rules) {
      for (const ruleId of def.ruleIds) {
        const rule = forge.rules.find(r => r.traitId === traitId && r.sourceRef === ruleId && !r.isDeleted);
        if (rule) {
          const paramOverrides = profile[ruleId] || {};
          try {
            const ruleRef = doc(db, 'agents', agentId, 'rules', rule.id);
            await updateDoc(ruleRef, await withEpochToken({ paramValues: paramOverrides })); // #1: epoch-bound identity write
          } catch (err) {
            console.error(`[useTraits] Failed to update rule ${ruleId} params:`, err);
          }
        }
      }
    }

    // Update the trait entry
    const updatedEntries = equippedTraitEntries.map(e => {
      if (e.traitId === traitId) {
        return { ...e, strength: newStrength, isCustom: false };
      }
      return e;
    });
    setEquippedTraitEntries(updatedEntries);
    const persisted = await persistTraits(updatedEntries);
    if (!persisted) {
      setEquippedTraitEntries(equippedTraitEntries);
      return { success: false, error: 'persist_failed' };
    }

    // Reload forge data to reflect param changes
    if (forge?.reloadData) {
      await forge.reloadData();
    }
    return { success: true };
  }, [agentId, equippedTraitEntries, setEquippedTraitEntries, forge, persistTraits, refusedBeforeLoad, refusedForBattle]);

  return {
    equippedTraits,
    equipTrait,
    unequipTrait,
    setTraitStrength,
    getGroupSlotUsage,
    activeComboLabel,
    canEquip,
    loading,
  };
}
