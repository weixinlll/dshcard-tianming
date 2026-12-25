import { ACTOR_ROLES } from './contracts.mjs';
import { assertWorldInvariants } from './invariants.mjs';

/**
 * Layer 1 Typed StateOp Command Bus
 * Supports side-effect-free `previewOps` (for Edict Workbench preview receipts)
 * and atomic `confirmOps` (validates permissions -> applies slice patches -> verifies invariants).
 */

export class CommandBus {
  #handlers = new Map();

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

      const verdict = entry.validate(draft, op, { balanceConfig, actorRole });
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

      const result = this.#applySingleToDraft(draft, op, entry, balanceConfig);
      emittedEvents.push(...result.events);
      receipts.push({
        op,
        status: 'feasible',
        code: 'OK',
        summary: result.summary || verdict.summary || `${op.type} 可行`,
        previewImpact: result.previewImpact || verdict.previewImpact || null,
      });
    }

    assertWorldInvariants(draft);
    return { receipts, previewState: draft, previewEvents: emittedEvents };
  }

  /**
   * Atomically applies feasible operations and returns next immutable-style state + FactEvents.
   */
  confirmOps(state, ops, { actorRole = ACTOR_ROLES.PLAYER, balanceConfig } = {}) {
    const { receipts, previewState, previewEvents } = this.previewOps(state, ops, { actorRole, balanceConfig });
    const rejected = receipts.filter(r => r.status === 'rejected');
    if (rejected.length > 0 && rejected.length === receipts.length) {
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

  #applySingleToDraft(draft, op, entry, balanceConfig) {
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
      id: evt.id || `evt_t${draft.meta.turn}_${op.type}_${idx}`,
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
