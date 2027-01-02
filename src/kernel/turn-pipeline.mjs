import { TURN_PHASE_ORDER, assertValidDomainModule } from './contracts.mjs';
import { closeReignMonth } from './reign-calendar.mjs';
import { SeededRng } from './rng.mjs';
import { assertWorldInvariants } from './invariants.mjs';

/**
 * Layer 1 Deterministic 12-Stage Monthly Turn Pipeline
 * Orchestrates decoupled domain modules in strict TURN_PHASE_ORDER.
 * Cross-domain communication happens exclusively via read-only state snapshots + emitted turnEvents!
 */

export class TurnPipeline {
  #modules = new Map();
  #commandBus;

  constructor(commandBus) {
    this.#commandBus = commandBus;
  }

  registerModule(rawModule) {
    const mod = assertValidDomainModule(rawModule);
    if (this.#modules.has(mod.id)) {
      throw new Error(`Duplicate domain module "${mod.id}"`);
    }
    this.#modules.set(mod.id, {
      mod,
      ownedSet: new Set(mod.ownedSlices),
    });

    if (this.#commandBus) {
      for (const [opType, spec] of Object.entries(mod.charges || {})) {
        this.#commandBus.registerCharge(mod.id, mod.ownedSlices, opType, spec);
      }
      for (const [opType, spec] of Object.entries(mod.operations || {})) {
        this.#commandBus.registerOp(mod.id, mod.ownedSlices, opType, spec);
      }
    }
    return this;
  }

  listModules() {
    return [...this.#modules.keys()];
  }

  /**
   * Executes all 12 phases of a monthly turn deterministically.
   * Returns { state, turnReport }.
   */
  resolveMonthlyTurn(currentState, { balanceConfig } = {}) {
    assertWorldInvariants(currentState);
    const nextState = structuredClone(currentState);
    const turnNumber = nextState.meta.turn;
    const rootRng = new SeededRng(nextState.meta.seed);

    // Carry any intra-turn facts emitted before hitting "End Turn"
    const turnEvents = [...(nextState.chronicle.turnFacts || [])];
    if (nextState.campaign) turnEvents.push(...closeReignMonth(nextState));
    let frozenTurnEvents = Object.freeze([...turnEvents]);
    const phaseTrace = [];

    for (const phaseId of TURN_PHASE_ORDER) {
      for (const { mod, ownedSet } of this.#modules.values()) {
        const handler = mod.phases?.[phaseId];
        if (!handler) continue;

        const phaseRng = rootRng.fork(`t${turnNumber}:${phaseId}:${mod.id}`);

        const output = handler({
          state: nextState,
          turn: turnNumber,
          phaseId,
          rng: phaseRng,
          turnEvents: frozenTurnEvents,
          balanceConfig,
        }) || {};

        if (output.slicePatches) {
          for (const [sliceKey, sliceVal] of Object.entries(output.slicePatches)) {
            if (!ownedSet.has(sliceKey)) {
              throw new Error(
                `SLICE_OWNERSHIP_VIOLATION: Module "${mod.id}" tried to write unowned slice "${sliceKey}" in phase "${phaseId}"`
              );
            }
            nextState[sliceKey] = sliceVal;
          }
        }

        if (Array.isArray(output.events) && output.events.length > 0) {
          const stamped = output.events.map((e, i) => ({
            id: e.id || `evt_t${turnNumber}_${phaseId}_${mod.id}_${i}`,
            turn: turnNumber,
            phase: phaseId,
            domain: mod.id,
            ...e,
          }));
          turnEvents.push(...stamped);
          frozenTurnEvents = Object.freeze([...turnEvents]);
        }

        phaseTrace.push({ phaseId, moduleId: mod.id });
      }
    }

    nextState.meta.turn = turnNumber + 1;
    nextState.chronicle.turnFacts = [];
    assertWorldInvariants(nextState);

    return {
      state: nextState,
      turnReport: Object.freeze({
        resolvedTurn: turnNumber,
        nextTurn: nextState.meta.turn,
        events: Object.freeze(turnEvents),
        phaseTrace: Object.freeze(phaseTrace),
      }),
    };
  }
}
