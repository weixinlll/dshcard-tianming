import { CORE_BALANCE, MING_FRAMEWORK } from '../data/index.mjs';
import { palaceNightOrders } from '../kernel/palace-nights.mjs';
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

    endMonthlyTurn(state) {
      return pipeline.resolveMonthlyTurn(state, { balanceConfig });
    },

    project(state, options) {
      return projectPlayerView(state, balanceConfig, options);
    },

    hashState(state) {
      return computeStateHash(state);
    },
  });
}
