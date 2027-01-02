import { CORE_BALANCE, MING_FRAMEWORK } from '../data/index.mjs';
import { palaceNightOrders } from '../kernel/palace-nights.mjs';
import { canServe, delegatedOption } from '../kernel/order-terms.mjs';
import { ACTOR_ROLES } from '../kernel/contracts.mjs';
import { CommandBus } from '../kernel/command-bus.mjs';
import { TurnPipeline } from '../kernel/turn-pipeline.mjs';
import { projectPlayerView } from '../kernel/visibility-projector.mjs';
import {
  createInitialWorldState,
  buildScenarioWorldState,
  computeStateHash,
} from '../kernel/state-factory.mjs';

import { CourtBureaucracyModule } from '../domains/court-bureaucracy/index.mjs';
import { FiscalReformsModule } from '../domains/fiscal-reforms/index.mjs';
import { StrataCliodynamicsModule } from '../domains/strata-cliodynamics/index.mjs';
import { EspionageHooksModule } from '../domains/espionage-hooks/index.mjs';
import { MilitaryLogisticsModule } from '../domains/military-logistics/index.mjs';
import { DiplomacyTributeModule } from '../domains/diplomacy-tribute/index.mjs';
import { HaremClanModule } from '../domains/harem-clan/index.mjs';
import { EmperorPersonaModule } from '../domains/emperor-persona/index.mjs';
import { CalendarChronicleModule } from '../domains/calendar-chronicle/index.mjs';

/**
 * Layer 4b Composition Root (`createTianmingEngine`)
 * The ONLY place where all 9 orthogonal domain modules are assembled into the Kernel.
 * Ready to mount directly onto DSH Tavern's `ctx.tavern.gameMode({ create, advance, project })`.
 */

// Keep hand-written orders and older callers consistent with the paired operations from the bureau.
function prepareOrders(state, ops, role) {
  if (ops.some(op => op?.type === 'INTIMATE_CHAMBER_ACTION')) {
    if (ops.length !== 1) throw new Error('一次只能安排一场宫中邀约');
    return palaceNightOrders(state, ops[0]);
  }
  if (role === ACTOR_ROLES.SYSTEM) return ops;
  if (!ops.some(op => ['CONFISCATE_ILLICIT_ESTATE', 'BLACKMAIL_MINISTER'].includes(op?.type))) return ops;
  const sealed = new Set();
  const orders = [];
  for (const op of ops) {
    if (op?.type === 'CONSUME_MINISTER_HOOK' && sealed.has(op.ministerId)) continue;
    orders.push(op);
    if (op?.type === 'CONFISCATE_ILLICIT_ESTATE' || op?.type === 'BLACKMAIL_MINISTER') {
      orders.push({ type: 'CONSUME_MINISTER_HOOK', ministerId: op.ministerId });
      sealed.add(op.ministerId);
    }
  }
  return orders;
}

export function createTianmingEngine({ balanceConfig = CORE_BALANCE } = {}) {
  const commandBus = new CommandBus();
  const pipeline = new TurnPipeline(commandBus);

  const orderedModules = [
    CourtBureaucracyModule,
    FiscalReformsModule,
    StrataCliodynamicsModule,
    EspionageHooksModule,
    MilitaryLogisticsModule,
    DiplomacyTributeModule,
    HaremClanModule,
    EmperorPersonaModule,
    CalendarChronicleModule,
  ];

  for (const mod of orderedModules) {
    pipeline.registerModule(mod);
  }

  function delegateMemorials(state, role, monthly = false) {
    const office = role === 'chancellor' ? 'grand_secretary' : 'ceremonial_eunuch';
    const holder = state.court.ministers[state.court.offices[office]];
    const result = { state, receipts: [], events: [], decisions: [] };
    if (!canServe(holder)) return result;
    for (const item of state.court.pendingMemorials) {
      const option = delegatedOption(item);
      if (!option) continue;
      const orders = [{ type: 'RESOLVE_MEMORIAL', memorialId: item.id, optionId: option.id,
        rescriptText: holder.name + '代批 · ' + option.label }, ...option.ops];
      const before = result.state.fiscal;
      const batch = commandBus.confirmOps(result.state, orders, { atomic: true, balanceConfig });
      if (!batch.committed) continue;
      const after = batch.state.fiscal;
      result.state = batch.state;
      result.events.push(...batch.events);
      result.receipts.push(...batch.receipts);
      result.decisions.push({
        memorialId: item.id, title: item.title, optionId: option.id, label: option.label,
        treasury: after.treasuryTrue - before.treasuryTrue, inner: after.innerTreasury - before.innerTreasury,
        grain: after.granaryTrue - before.granaryTrue,
        factions: option.ops.filter(op => op.factionId && op.powerDelta > 0).map(op => op.factionId),
      });
      if (monthly && result.decisions.length >= 2) break;
    }
    if (!result.decisions.length) return result;
    const report = commandBus.confirmOps(result.state, [{
      type: 'DELEGATE_RESOLVE_MEMORIALS', delegateRole: role, decisions: result.decisions, monthly,
    }], { actorRole: ACTOR_ROLES.SYSTEM, balanceConfig });
    if (!report.committed) throw new Error(report.receipts[0].reason);
    result.state = report.state;
    result.events.push(...report.events);
    result.receipts.push(...report.receipts);
    return result;
  }

  return Object.freeze({
    balanceConfig,
    frameworkData: MING_FRAMEWORK,
    registeredDomains: pipeline.listModules(),

    createGame(overrides = {}) {
      return createInitialWorldState(overrides);
    },

    createScenarioGame(input = null) {
      return buildScenarioWorldState(input);
    },

    previewOperations(state, ops, options = {}) {
      return commandBus.previewOps(state, prepareOrders(state, ops, options.actorRole), { ...options, balanceConfig });
    },

    executeOperations(state, ops, options = {}) {
      const orders = prepareOrders(state, ops, options.actorRole);
      const atomic = options.atomic || orders[0]?.type === 'INTIMATE_CHAMBER_ACTION';
      return commandBus.confirmOps(state, orders, { ...options, atomic, balanceConfig });
    },

    delegateMemorials,

    endMonthlyTurn(state) {
      const role = state.court.governanceMode;
      const ready = ['chancellor', 'eunuch'].includes(role) ? delegateMemorials(state, role, true).state : state;
      return pipeline.resolveMonthlyTurn(ready, { balanceConfig });
    },

    project(state, options) {
      return projectPlayerView(state, balanceConfig, options);
    },

    hashState(state) {
      return computeStateHash(state);
    },
  });
}
