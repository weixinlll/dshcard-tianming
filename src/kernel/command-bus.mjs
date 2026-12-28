import { ACTOR_ROLES } from './contracts.mjs';
import { assertWorldInvariants } from './invariants.mjs';
import { weeklyLedger, weeklyOrderId, WEEKLY_DONE } from './weekly-actions.mjs';

/**
 * Layer 1 Typed StateOp Command Bus
 * Supports side-effect-free `previewOps` (for Edict Workbench preview receipts)
 * and atomic `confirmOps` (validates permissions -> applies slice patches -> verifies invariants).
 */

export class CommandBus {
  #handlers = new Map();
  #charges = new Map();

  registerCharge(domainId, ownedSlices, opType, spec) {
    if (this.#charges.has(opType)) throw new Error(`Duplicate charge for ${opType}`);
    this.#charges.set(opType, { ...spec, domainId, ownedSlices: new Set(ownedSlices) });
  }

  /**
   * Registers an operation handler owned by a specific domain module.
   */
  registerOp(domainId, ownedSlices, opType, spec) {
    if (this.#handlers.has(opType)) {
      const existing = this.#handlers.get(opType);
      throw new Error(`Duplicate StateOp "${opType}" registered by "${domainId}" (already owned by "${existing.domainId}")`);
    }
    const allowedRoles = new Set(spec.allowedRoles || [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM]);
    this.#handlers.set(opType, {
      domainId,
      ownedSlices: new Set(ownedSlices),
      allowedRoles,
      validate: spec.validate,
      apply: spec.apply,
    });
  }

  /**
   * Dry-runs a list of proposed operations on a cloned draft state.
   * Never mutates input state. Returns detailed Receipt items.
   */
  previewOps(state, ops, { actorRole = ACTOR_ROLES.PLAYER, balanceConfig } = {}) {
    const result = this.#evaluate(state, ops, actorRole, balanceConfig);
    assertWorldInvariants(result.previewState);
    return result;
  }

  #evaluate(state, ops, actorRole, balanceConfig) {
    const draft = structuredClone(state);
    const receipts = [];
    const emittedEvents = [];

    for (const op of ops) {
      const entry = this.#handlers.get(op?.type);
      if (!entry) {
        receipts.push({
          op,
          status: 'rejected',
          code: 'UNKNOWN_OP',
          reason: `未注册的政令操作类型: ${String(op?.type)}`,
        });
        continue;
      }

      if (!entry.allowedRoles.has(actorRole)) {
        receipts.push({
          op,
          status: 'rejected',
          code: 'OP_NOT_PERMITTED',
          reason: `当前调用方(${actorRole})无权直接执行底层操作 ${op.type}`,
        });
        continue;
      }

      const weeklyId = actorRole === ACTOR_ROLES.PLAYER && weeklyOrderId(op);
      const ledger = weeklyId && weeklyLedger(draft);
      if (ledger && ledger.ids.includes(weeklyId)) {
        receipts.push({ op, status: 'rejected', code: 'ALREADY_HANDLED', reason: WEEKLY_DONE + '，安寝至下周再议' });
        continue;
      }
      const charge = this.#charges.get(op.type);
      const context = { balanceConfig, actorRole };
      let verdict = entry.validate(draft, op, context);
      if (verdict?.ok && charge) verdict = charge.validate(draft, op, context);
      if (!verdict?.ok) {
        receipts.push({
          op,
          status: verdict?.delayed ? 'delayed' : 'rejected',
          code: verdict?.code || 'VALIDATION_FAILED',
          reason: verdict?.reason || '政令前置条件不满足',
          delayMonths: verdict?.delayMonths || 0,
        });
        continue;
      }

      if (charge) {
        const payment = this.#applySingleToDraft(draft, op, charge, balanceConfig, emittedEvents.length);
        emittedEvents.push(...payment.events);
      }
      const result = this.#applySingleToDraft(draft, op, entry, balanceConfig, emittedEvents.length);
      if (ledger) {
        ledger.ids.push(weeklyId);
        draft.chronicle.weeklyActions = ledger;
      }
      emittedEvents.push(...result.events);
      receipts.push({
        op,
        status: 'feasible',
        code: 'OK',
        summary: result.summary || verdict.summary || `${op.type} 可行`,
        previewImpact: result.previewImpact || verdict.previewImpact || null,
      });
    }

    return { receipts, previewState: draft, previewEvents: emittedEvents };
  }

  /**
   * Atomically applies feasible operations and returns next immutable-style state + FactEvents.
   */
  confirmOps(state, ops, { actorRole = ACTOR_ROLES.PLAYER, balanceConfig, atomic = false } = {}) {
    const { receipts, previewState, previewEvents } = this.#evaluate(state, ops, actorRole, balanceConfig);
    // Optional narrative effects can be independent. A priced action must succeed in full.
    const feasibleCount = receipts.filter(r => r.status === 'feasible').length;
    if (!feasibleCount || (atomic && feasibleCount !== receipts.length)) {
      return { committed: false, state, receipts, events: [] };
    }
    previewState.chronicle.turnFacts.push(...previewEvents);
    assertWorldInvariants(previewState);
    return {
      committed: true,
      state: previewState,
      receipts,
      events: previewEvents,
    };
  }

  #applySingleToDraft(draft, op, entry, balanceConfig, eventOffset) {
    const res = entry.apply(draft, op, { balanceConfig }) || {};
    const patches = res.slicePatches || {};
    for (const [sliceKey, nextSliceValue] of Object.entries(patches)) {
      if (!entry.ownedSlices.has(sliceKey)) {
        throw new Error(
          `SLICE_OWNERSHIP_VIOLATION: Domain "${entry.domainId}" attempted to mutate unowned slice "${sliceKey}" during op "${op.type}"`
        );
      }
      draft[sliceKey] = nextSliceValue;
    }
    const events = (res.events || []).map((evt, idx) => ({
      id: evt.id || `evt_t${draft.meta.turn}_${op.type}_${draft.chronicle.turnFacts.length + eventOffset + idx}`,
      turn: draft.meta.turn,
      domain: entry.domainId,
      ...evt,
    }));
    return {
      events,
      summary: res.summary,
      previewImpact: res.previewImpact,
    };
  }
}
