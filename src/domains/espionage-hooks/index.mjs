import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp01 } from '../../kernel/invariants.mjs';

/**
 * Domain 4: espionage-hooks (锦衣卫北镇抚司暗网与把柄操弄)
 * Owned Slice: 'espionage'
 */

export const EspionageHooksModule = Object.freeze({
  id: 'espionage-hooks',
  ownedSlices: ['espionage'],

  operations: {
    DISPATCH_JINYIWEI_INVESTIGATION: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        if (!state.court.ministers[op.targetMinisterId]) {
          return { ok: false, code: 'TARGET_NOT_FOUND', reason: '密查目标不在朝册' };
        }
        if (state.espionage.agentsActive >= state.espionage.agentsTotal) {
          return { ok: false, code: 'NO_IDLE_AGENTS', reason: '北镇抚司在京暗桩已全数派出' };
        }
        return { ok: true, summary: `密遣锦衣卫暗查 ${op.targetMinisterId}` };
      },
      apply(state, op) {
        const espionage = structuredClone(state.espionage);
        espionage.agentsActive += 1;
        espionage.missions.push({
          targetMinisterId: op.targetMinisterId,
          progress: 0,
        });
        return {
          slicePatches: { espionage },
          summary: `北镇抚司已立暗档侦办 ${op.targetMinisterId}`,
          events: [
            {
              type: 'JINYIWEI_DISPATCHED',
              visibility: VISIBILITY_LEVELS.SECRET,
              payload: { targetMinisterId: op.targetMinisterId },
            },
          ],
        };
      },
    },
  },

  phases: {
    espionage_and_plots({ state, balanceConfig }) {
      const espionage = structuredClone(state.espionage);
      const budgetBoost = state.fiscal.levers.espionageBudget / 50;
      const gain = Math.round(balanceConfig.espionage.monthlyInvestigationBaseGain * budgetBoost);
      espionage.auditCoverage = clamp01(0.15 + (state.fiscal.levers.espionageBudget / 100) * 0.7);

      const remaining = [];
      const events = [];
      for (const m of espionage.missions) {
        const nextProgress = m.progress + gain;
        if (nextProgress >= 100) {
          espionage.agentsActive = Math.max(0, espionage.agentsActive - 1);
          const target = state.court.ministers[m.targetMinisterId];
          const strength = target && target.integrity < 55 ? 'strong' : 'weak';
          espionage.hooks[m.targetMinisterId] = { investigated: true, strength };
          events.push({
            type: 'HOOK_ACQUIRED',
            visibility: VISIBILITY_LEVELS.SECRET,
            payload: { targetMinisterId: m.targetMinisterId, strength },
          });
        } else {
          remaining.push({ ...m, progress: nextProgress });
        }
      }
      espionage.missions = remaining;
      return { slicePatches: { espionage }, events };
    },
  },
});
