import { MING_FRAMEWORK } from '../../data/index.mjs';
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 2: fiscal-reforms (户部度支、明暗双账、内帑拨付、抄家充饷与红梅变法树)
 * Owned Slice: 'fiscal'
 */

const REFORM_META_MAP = Object.fromEntries(MING_FRAMEWORK.reforms.map(r => [r.id, r]));

export const FiscalReformsModule = Object.freeze({
  id: 'fiscal-reforms',
  ownedSlices: ['fiscal'],

  operations: {
    ADJUST_FISCAL_LEVER: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        if (!(op.lever in state.fiscal.levers)) {
          return { ok: false, code: 'INVALID_LEVER', reason: `未知度支算珠项: ${String(op.lever)}` };
        }
        if (typeof op.value !== 'number' || op.value < 0 || op.value > 100) {
          return { ok: false, code: 'OUT_OF_RANGE', reason: '算珠刻度须在 0~100 之间' };
        }
        return { ok: true, summary: `调整度支拨杆 ${op.lever} 至 ${op.value}` };
      },
      apply(state, op) {
        const fiscal = structuredClone(state.fiscal);
        const before = fiscal.levers[op.lever];
        fiscal.levers[op.lever] = clamp100(Math.round(op.value));
        return {
          slicePatches: { fiscal },
          summary: `户部度支 ${op.lever}: ${before} -> ${fiscal.levers[op.lever]}`,
          previewImpact: { lever: op.lever, before, after: fiscal.levers[op.lever] },
          events: [
            {
              type: 'FISCAL_LEVER_ADJUSTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { lever: op.lever, before, after: fiscal.levers[op.lever] },
            },
          ],
        };
      },
    },

    TRANSFER_INNER_TREASURY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const amount = Math.round(Number(op.amount) || 0);
        if (amount <= 0) {
          return { ok: false, code: 'INVALID_AMOUNT', reason: '内帑拨付银额必须大于零' };
        }
        if (state.fiscal.innerTreasury < amount) {
          return {
            ok: false,
            code: 'INSUFFICIENT_INNER_TREASURY',
            reason: `御用内帑现银不足（仅余 ${state.fiscal.innerTreasury} 两）`,
          };
        }
        return { ok: true, summary: `自御用内帑拨银 ${amount} 两充入户部太仓` };
      },
      apply(state, op) {
        const fiscal = structuredClone(state.fiscal);
        const amount = Math.round(Number(op.amount));
        fiscal.innerTreasury -= amount;
        const debtPaid = Math.min(fiscal.arrearsSilver, amount);
        fiscal.arrearsSilver -= debtPaid;
        fiscal.treasuryTrue += amount - debtPaid;

        return {
          slicePatches: { fiscal },
          summary: `发内帑银 ${amount} 两入太仓（清偿积欠 ${debtPaid} 两，入库 ${amount - debtPaid} 两）`,
          previewImpact: { innerTreasuryDelta: -amount, debtPaid },
          events: [
            {
              type: 'INNER_TREASURY_TRANSFERRED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { amount, debtPaid },
            },
          ],
        };
      },
    },

    CONFISCATE_ILLICIT_ESTATE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        const hook = state.espionage.hooks[op.ministerId];
        if (!hook?.investigated || hook?.consumed) {
          return { ok: false, code: 'VALID_HOOK_REQUIRED', reason: '须凭北镇抚司未结案把柄方可奉旨抄没私庄' };
        }
        return { ok: true, summary: `奉旨籍没 ${minister.name} 贪墨私庄充饷` };
      },
      apply(state, op, { balanceConfig }) {
        const fiscal = structuredClone(state.fiscal);
        const minister = state.court.ministers[op.ministerId];
        const hook = state.espionage.hooks[op.ministerId];
        const cfg = balanceConfig.fiscal;
        const seized =
          hook?.strength === 'strong' ? cfg.confiscateStrongHookSilver : cfg.confiscateWeakHookSilver;

        const debtPaid = Math.min(fiscal.arrearsSilver, seized);
        fiscal.arrearsSilver -= debtPaid;
        fiscal.treasuryTrue += seized - debtPaid;
        fiscal.corruptionIndex = clamp100(fiscal.corruptionIndex - cfg.confiscateCorruptionDrop);

        return {
          slicePatches: { fiscal },
          summary: `锦衣卫抄没 ${minister.name} 私庄窖银 ${seized} 两解入太仓，百官震栗！`,
          previewImpact: { seizedSilver: seized, debtPaid },
          events: [
            {
              type: 'ESTATE_CONFISCATED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { ministerId: minister.id, ministerName: minister.name, seizedSilver: seized },
            },
          ],
        };
      },
    },

    COLLECT_MARITIME_CUSTOMS: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate() {
        return { ok: true, summary: '提解市舶司番银羡余充入御用内帑' };
      },
      apply(state, _op, { balanceConfig }) {
        const fiscal = structuredClone(state.fiscal);
        const gain = (balanceConfig.diplomacy.tributeEnvoyBonusSilver || 35000) * 2;
        fiscal.innerTreasury += gain;
        return {
          slicePatches: { fiscal },
          summary: `市舶司起解西洋番银 ${gain} 两入御用内帑`,
          events: [
            {
              type: 'MARITIME_CUSTOMS_COLLECTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { gain },
            },
          ],
        };
      },
    },

    START_REFORM: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op, { balanceConfig }) {
        const meta = REFORM_META_MAP[op.reformId];
        if (!meta) return { ok: false, code: 'UNKNOWN_REFORM', reason: '未知变法国策节点' };
        const current = state.fiscal.reforms[op.reformId];
        if (current?.unlocked) {
          return { ok: false, code: 'ALREADY_UNLOCKED', reason: `《${meta.name}》已施行完成` };
        }
        if ((current?.progress ?? 0) > 0) {
          return { ok: false, code: 'ALREADY_IN_PROGRESS', reason: `《${meta.name}》已在推行中` };
        }
        for (const reqId of meta.prereqs) {
          if (!state.fiscal.reforms[reqId]?.unlocked) {
            const reqName = REFORM_META_MAP[reqId]?.name || reqId;
            return { ok: false, code: 'MISSING_PREREQ', reason: `需先完成前置国策《${reqName}》` };
          }
        }
        const cost = balanceConfig.fiscal.reformLaunchSilverCost;
        if (state.fiscal.treasuryTrue < cost) {
          return { ok: false, code: 'INSUFFICIENT_TREASURY', reason: `太仓实银不足以开局变法（需 ${cost} 两）` };
        }
        return { ok: true, summary: `耗太仓银 ${cost} 两开启《${meta.name}》变法` };
      },
      apply(state, op, { balanceConfig }) {
        const fiscal = structuredClone(state.fiscal);
        const meta = REFORM_META_MAP[op.reformId];
        const cost = balanceConfig.fiscal.reformLaunchSilverCost;
        fiscal.treasuryTrue -= cost;
        fiscal.reforms[op.reformId] = {
          unlocked: false,
          progress: balanceConfig.fiscal.reformInitialProgress,
        };

        return {
          slicePatches: { fiscal },
          summary: `红梅生蕊：颁诏开启《${meta.name}》新政`,
          previewImpact: { treasuryCost: cost, reformId: op.reformId },
          events: [
            {
              type: 'REFORM_STARTED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { reformId: op.reformId, reformName: meta.name, cost },
            },
          ],
        };
      },
    },
  },

  phases: {
    fiscal_revenue({ state, balanceConfig }) {
      const fiscal = structuredClone(state.fiscal);
      const cfg = balanceConfig.fiscal;
      const yeomanPop = state.strata.groups.yeoman?.population ?? 0;
      const taxFactor = fiscal.levers.landTaxRate / 50;
      const surveyBonus = fiscal.reforms?.land_survey?.unlocked ? cfg.landSurveyLeakageReduction || 0 : 0;
      const corruptionLeak = Math.max(
        0.04,
        (fiscal.corruptionIndex / 100) * cfg.gentryExemptionLeakageFactor - surveyBonus
      );

      const grossSilver = yeomanPop * cfg.baseSilverPerPeasantUnit * 20 * taxFactor;
      const maritimeBonus =
        (state.diplomacy.seaBanPolicy === 'licensed_trade'
          ? balanceConfig.diplomacy.licensedTradeMonthlySilver
          : 0) +
        (fiscal.reforms?.maritime_trade?.unlocked
          ? balanceConfig.diplomacy.maritimeReformExtraSilver || 0
          : 0);

      const netSilver = Math.max(0, Math.round(grossSilver * (1 - corruptionLeak) + maritimeBonus));
      fiscal.treasuryTrue += netSilver;

      return {
        slicePatches: { fiscal },
        events: [
          {
            type: 'MONTHLY_REVENUE_COLLECTED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: { netSilver, maritimeBonus, corruptionLeak: Number(corruptionLeak.toFixed(3)) },
          },
        ],
      };
    },

    fiscal_expenditure({ state, balanceConfig }) {
      const fiscal = structuredClone(state.fiscal);
      const milCfg = balanceConfig.military;
      const totalTroops = Object.values(state.military.garrisons || {}).reduce((s, g) => s + g.troops, 0);
      const militaryBill = Math.round(
        totalTroops * milCfg.monthlySilverPerSoldier * (fiscal.levers.frontierStipendRate / 60)
      );
      const monthlyClanBill = Math.round((state.harem.annualClanStipendLoad || 0) / 12);
      const reliefBill = Math.round((fiscal.levers.reliefBudget / 100) * 60000);
      const totalBill = militaryBill + monthlyClanBill + reliefBill;

      let unpaid = 0;
      if (fiscal.treasuryTrue >= totalBill) {
        fiscal.treasuryTrue -= totalBill;
      } else {
        unpaid = totalBill - fiscal.treasuryTrue;
        fiscal.treasuryTrue = 0;
        fiscal.arrearsSilver += unpaid;
      }

      return {
        slicePatches: { fiscal },
        events: [
          {
            type: 'MONTHLY_EXPENDITURE_SETTLED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: { totalBill, unpaid },
          },
        ],
      };
    },

    reform_progress({ state, balanceConfig }) {
      const fiscal = structuredClone(state.fiscal);
      const step = balanceConfig.fiscal.reformMonthlyProgressStep;
      const events = [];

      for (const [reformId, node] of Object.entries(fiscal.reforms)) {
        if (!node.unlocked && node.progress > 0) {
          node.progress = clamp(node.progress + step, 0, 100);
          if (node.progress >= 100) {
            node.unlocked = true;
            events.push({
              type: 'REFORM_COMPLETED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { reformId, reformName: REFORM_META_MAP[reformId]?.name || reformId },
            });
          }
        }
      }

      if (fiscal.reforms.kaocheng?.unlocked) {
        const floor = balanceConfig.fiscal.minStructuralCorruption ?? 10;
        fiscal.corruptionIndex = Math.max(
          floor,
          clamp100(fiscal.corruptionIndex - balanceConfig.fiscal.kaochengCorruptionDrop)
        );
      } else if (state.calendar.month % 3 === 0) {
        fiscal.corruptionIndex = clamp100(
          fiscal.corruptionIndex + (balanceConfig.fiscal.naturalCorruptionCreep ?? 1)
        );
      }

      return { slicePatches: { fiscal }, events };
    },
  },
});
