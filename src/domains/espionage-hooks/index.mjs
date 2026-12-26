import { investigationProgress } from '../../kernel/monthly-budget.mjs';
import { imperialBenefits } from '../../kernel/imperial-benefits.mjs';
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp01 } from '../../kernel/invariants.mjs';

/**
 * Domain 4: espionage-hooks (锦衣卫北镇抚司暗网、账目清查与把柄结案)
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
        if (state.espionage.missions.some(m => m.targetMinisterId === op.targetMinisterId)) {
          return { ok: false, code: 'ALREADY_INVESTIGATING', reason: '此案已派缇骑，等候回报' };
        }
        if (state.espionage.hooks[op.targetMinisterId]?.investigated) {
          return { ok: false, code: 'CASE_ON_FILE', reason: '此人已有案卷，不能重复搜证' };
        }
        if (state.espionage.agentsActive >= state.espionage.agentsTotal) {
          return { ok: false, code: 'NO_IDLE_AGENTS', reason: '北镇抚司在京暗桩已全数派出' };
        }
        return { ok: true, summary: `密遣锦衣卫暗查 ${state.court.ministers[op.targetMinisterId].name}` };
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
          summary: `北镇抚司已立暗档侦办 ${state.court.ministers[op.targetMinisterId].name}`,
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

    TIGHTEN_AUDIT_SWEEP: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state) {
        if (state.espionage.agentsActive >= state.espionage.agentsTotal) {
          return { ok: false, code: 'NO_IDLE_AGENTS', reason: '需至少留有 1 名余闲缇骑方可督办六科清查账目' };
        }
        if (state.espionage.auditCoverage >= 0.95) {
          return { ok: false, code: 'AUDIT_MAXED', reason: '当前朝堂账册暗核已臻极致透明' };
        }
        return { ok: true, summary: '命北镇抚司会同六科突击核对太仓黄册，廓清账目迷雾' };
      },
      apply(state) {
        const espionage = structuredClone(state.espionage);
        espionage.agentsActive += 1;
        espionage.sweepAgentsThisTurn = (Number(espionage.sweepAgentsThisTurn) || 0) + 1;
        espionage.auditCoverage = clamp01(Number((espionage.auditCoverage + imperialBenefits(state.emperor).auditPoints / 100).toFixed(2)));
        return {
          slicePatches: { espionage },
          summary: `厂卫突击清查太仓账册，监察覆盖率升至 ${Math.round(espionage.auditCoverage * 100)}%`,
          events: [
            {
              type: 'AUDIT_SWEEP_EXECUTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { auditCoverage: espionage.auditCoverage },
            },
          ],
        };
      },
    },

    CONSUME_MINISTER_HOOK: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        if (!state.espionage.hooks[op.ministerId]?.investigated || state.espionage.hooks[op.ministerId].consumed) {
          return { ok: false, code: 'HOOK_NOT_FOUND', reason: '无对应把柄记录' };
        }
        return { ok: true, summary: '北镇抚司黑档结案封存' };
      },
      apply(state, op) {
        const espionage = structuredClone(state.espionage);
        espionage.hooks[op.ministerId] = {
          ...espionage.hooks[op.ministerId],
          consumed: true,
        };
        return {
          slicePatches: { espionage },
          summary: '黑档已核销归库',
          events: [],
        };
      },
    },
  },

  phases: {
    espionage_and_plots({ state, balanceConfig }) {
      const espionage = structuredClone(state.espionage);
      const gain = investigationProgress(state.fiscal.levers.espionageBudget, balanceConfig.espionage.monthlyInvestigationBaseGain);
      const baselineAudit = clamp01(0.15 + (state.fiscal.levers.espionageBudget / 100) * 0.72);
      // Gradually decay temporary audit spikes toward budget baseline
      espionage.auditCoverage = clamp01(
        Number((espionage.auditCoverage * 0.6 + baselineAudit * 0.4).toFixed(3))
      );

      // Release temporary audit sweep agents dispatched during the month
      const sweepAgents = Math.max(0, Math.round(Number(espionage.sweepAgentsThisTurn) || 0));
      if (sweepAgents > 0) {
        espionage.agentsActive = Math.max(0, espionage.agentsActive - sweepAgents);
        espionage.sweepAgentsThisTurn = 0;
      }

      const remaining = [];
      const events = [];
      for (const m of espionage.missions) {
        const nextProgress = m.progress + gain;
        if (nextProgress >= 100) {
          espionage.agentsActive = Math.max(0, espionage.agentsActive - 1);
          const target = state.court.ministers[m.targetMinisterId];
          const strength = target && target.integrity < 58 ? 'strong' : 'weak';
          espionage.hooks[m.targetMinisterId] = { investigated: true, strength, consumed: false };
          events.push({
            type: 'HOOK_ACQUIRED',
            visibility: VISIBILITY_LEVELS.SECRET,
            payload: {
              targetMinisterId: m.targetMinisterId,
              targetMinisterName: target?.name || m.targetMinisterId,
              strength,
            },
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
