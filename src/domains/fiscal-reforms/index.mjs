import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 2: fiscal-reforms (户部度支、明暗双账、算珠拨杆与红梅变法树)
 * Owned Slice: 'fiscal'
 */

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
  },

  phases: {
    fiscal_revenue({ state, balanceConfig }) {
      const fiscal = structuredClone(state.fiscal);
      const cfg = balanceConfig.fiscal;
      const yeomanPop = state.strata.groups.yeoman?.population ?? 0;
      const taxFactor = fiscal.levers.landTaxRate / 50;
      const corruptionLeak = (fiscal.corruptionIndex / 100) * cfg.gentryExemptionLeakageFactor;

      const grossSilver = yeomanPop * cfg.baseSilverPerPeasantUnit * 20 * taxFactor;
      const netSilver = Math.max(0, Math.round(grossSilver * (1 - corruptionLeak)));
      fiscal.treasuryTrue += netSilver;

      return {
        slicePatches: { fiscal },
        events: [
          {
            type: 'MONTHLY_REVENUE_COLLECTED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: { netSilver, corruptionLeak: Number(corruptionLeak.toFixed(3)) },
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
      const totalBill = militaryBill + monthlyClanBill;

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

    reform_progress({ state }) {
      const fiscal = structuredClone(state.fiscal);
      for (const node of Object.values(fiscal.reforms)) {
        if (!node.unlocked && node.progress > 0) {
          node.progress = clamp(node.progress + 10, 0, 100);
          if (node.progress >= 100) node.unlocked = true;
        }
      }
      return { slicePatches: { fiscal }, events: [] };
    },
  },
});
