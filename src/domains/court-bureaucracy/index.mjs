import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp } from '../../kernel/invariants.mjs';

/**
 * Domain 1: court-bureaucracy (朝堂官制、奏折朱批、委托代理执行度与人事任免)
 * Owned Slice: 'court'
 * Cross-domain coupling: ZERO (communicates via FactEvents like MINISTER_PUNISHED / MEMORIAL_RESCRIPTED).
 */

export function computeEdictExecutionRate(minister, emperorDread, { cabinetStance = 'neutral', kaochengUnlocked = false }, execCfg) {
  const w = execCfg.weights;
  const ministerMod = clamp(
    w.governance * (minister.governance - execCfg.baselineStat) +
      w.loyalty * (minister.loyalty - execCfg.baselineStat) +
      w.integrity * (minister.integrity - execCfg.baselineStat) +
      w.dread * (emperorDread - execCfg.baselineDread),
    execCfg.minMinisterMod,
    execCfg.maxMinisterMod
  );

  const cabDelta =
    cabinetStance === 'endorse'
      ? execCfg.cabinetEndorseBonus
      : cabinetStance === 'oppose'
        ? execCfg.cabinetOpposePenalty
        : 0;
  const kaochengBonus = kaochengUnlocked ? execCfg.kaochengReformBonus : 0;

  return Number(
    clamp(
      execCfg.baseExecRate * (1 + ministerMod) + cabDelta + kaochengBonus,
      execCfg.minExecRate,
      execCfg.maxExecRate
    ).toFixed(4)
  );
}

export const CourtBureaucracyModule = Object.freeze({
  id: 'court-bureaucracy',
  ownedSlices: ['court'],

  operations: {
    APPOINT_OFFICE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        if (!(op.officeId in state.court.offices)) return { ok: false, code: 'OFFICE_NOT_FOUND', reason: '查无此官职' };
        return { ok: true, summary: `拟授 ${minister.name} 为 ${op.officeId}` };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const prevHolderId = court.offices[op.officeId];
        if (prevHolderId && court.ministers[prevHolderId]) {
          court.ministers[prevHolderId].officeId = null;
        }
        const targetMinister = court.ministers[op.ministerId];
        if (targetMinister.officeId && court.offices[targetMinister.officeId] === op.ministerId) {
          court.offices[targetMinister.officeId] = null;
        }
        court.offices[op.officeId] = op.ministerId;
        targetMinister.officeId = op.officeId;

        return {
          slicePatches: { court },
          summary: `诏授 ${targetMinister.name} 任 ${op.officeId}`,
          events: [
            {
              type: 'MINISTER_APPOINTED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                ministerId: op.ministerId,
                ministerName: targetMinister.name,
                clanId: targetMinister.clanId,
                officeId: op.officeId,
              },
            },
          ],
        };
      },
    },

    PUNISH_MINISTER: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        const validSeverities = ['reprimanded', 'dismissed', 'imprisoned'];
        if (!validSeverities.includes(op.severity)) {
          return { ok: false, code: 'INVALID_SEVERITY', reason: '未知惩处等级' };
        }
        return { ok: true, summary: `拟对 ${minister.name} 施以 ${op.severity}` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const minister = court.ministers[op.ministerId];
        const hookStrength = state.espionage.hooks[op.ministerId]?.strength || 'none';
        const suppression = balanceConfig.espionage.hookSuppression[hookStrength] ?? 0;
        const factionPower = court.factions[minister.factionId]?.power ?? 30;
        const backlash = Math.round(factionPower * (minister.prestige / 100) * (1 - suppression));

        if (op.severity !== 'reprimanded' && minister.officeId) {
          if (court.offices[minister.officeId] === minister.id) {
            court.offices[minister.officeId] = null;
          }
          minister.officeId = null;
        }

        return {
          slicePatches: { court },
          summary: `处置 ${minister.name} (${op.severity})，朝堂反弹冲击 ${backlash}`,
          previewImpact: { courtBacklash: backlash, hookUsed: hookStrength },
          events: [
            {
              type: 'MINISTER_PUNISHED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                ministerId: minister.id,
                ministerName: minister.name,
                clanId: minister.clanId,
                factionId: minister.factionId,
                severity: op.severity,
                backlash,
              },
            },
          ],
        };
      },
    },

    RESOLVE_MEMORIAL: {
      allowedRoles: [ACTOR_ROLES.PLAYER],
      validate(state, op) {
        const mem = (state.court.pendingMemorials || []).find(m => m.id === op.memorialId);
        if (!mem) return { ok: false, code: 'MEMORIAL_NOT_FOUND', reason: '该本章已批阅或不存在' };
        return { ok: true, summary: `御笔朱批 ${mem.title}` };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        const idx = court.pendingMemorials.findIndex(m => m.id === op.memorialId);
        const [mem] = court.pendingMemorials.splice(idx, 1);
        const chosen = mem.options?.find(o => o.id === op.optionId) || null;
        const rescriptText = op.rescriptText || chosen?.rescriptText || '知道了，该部知道。';

        return {
          slicePatches: { court },
          summary: `批红本章 ${mem.title}：「${rescriptText}」`,
          events: [
            {
              type: 'MEMORIAL_RESCRIPTED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: {
                memorialId: mem.id,
                title: mem.title,
                optionId: op.optionId || 'custom',
                rescriptText,
              },
            },
          ],
        };
      },
    },

    QUEUE_EDICT: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const title = String(op.title || '').trim();
        if (!title || title.length > 120) {
          return { ok: false, code: 'INVALID_EDICT_TITLE', reason: '诏旨标题需在 1~120 字之间' };
        }
        const handlerId = op.handlerId || state.court.offices.grand_secretary;
        const handler = state.court.ministers[handlerId] || Object.values(state.court.ministers)[0];
        if (!handler) {
          return { ok: false, code: 'NO_HANDLER_MINISTER', reason: '朝堂无可用承办堂官' };
        }
        return { ok: true, summary: `颁降圣旨《${title}》，交 ${handler.name} 奉行` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const title = String(op.title).trim();
        const handlerId = op.handlerId || court.offices.grand_secretary;
        const handler = court.ministers[handlerId] || Object.values(court.ministers)[0];
        const cabinetStance = ['endorse', 'neutral', 'oppose'].includes(op.cabinetStance)
          ? op.cabinetStance
          : 'neutral';
        const kaochengUnlocked = Boolean(state.fiscal.reforms?.kaocheng?.unlocked);
        const expectedExecRate = computeEdictExecutionRate(
          handler,
          state.emperor.dread,
          { cabinetStance, kaochengUnlocked },
          balanceConfig.execution
        );

        const edict = {
          id: `edict_t${state.meta.turn}_${court.queuedEdicts.length + 1}`,
          title,
          handlerId: handler.id,
          handlerName: handler.name,
          cabinetStance,
          expectedExecRate,
        };
        court.queuedEdicts.push(edict);

        return {
          slicePatches: { court },
          summary: `用宝颁诏《${title}》，预计政令执行率 ${Math.round(expectedExecRate * 100)}%`,
          previewImpact: { expectedExecRate, handlerName: handler.name },
          events: [
            {
              type: 'EDICT_QUEUED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: edict,
            },
          ],
        };
      },
    },

    FORCE_SET_COURT_BALANCE: {
      allowedRoles: [ACTOR_ROLES.SYSTEM],
      validate() {
        return { ok: true };
      },
      apply(state, op) {
        const court = structuredClone(state.court);
        court.cabinetVsEunuchBalance = clamp(op.value, 0, 100);
        return { slicePatches: { court }, events: [] };
      },
    },
  },

  phases: {
    edict_execution({ state, balanceConfig }) {
      const court = structuredClone(state.court);
      const events = [];
      const kaochengUnlocked = Boolean(state.fiscal.reforms?.kaocheng?.unlocked);

      for (const edict of court.queuedEdicts) {
        const handler = court.ministers[edict.handlerId] || Object.values(court.ministers)[0];
        const execRate = computeEdictExecutionRate(
          handler,
          state.emperor.dread,
          { cabinetStance: edict.cabinetStance, kaochengUnlocked },
          balanceConfig.execution
        );
        events.push({
          type: 'EDICT_EXECUTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: {
            edictId: edict.id,
            title: edict.title,
            handlerId: handler.id,
            handlerName: handler.name,
            execRate,
          },
        });
      }
      court.queuedEdicts = [];
      return { slicePatches: { court }, events };
    },
  },
});
