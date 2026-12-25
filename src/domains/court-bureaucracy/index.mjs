import { MEMORIAL_CATALOG, MING_FRAMEWORK } from '../../data/index.mjs';
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 1: court-bureaucracy (朝堂官制、奏折朱批、动态因果章奏生成、把柄敲打与委托代理执行度)
 * Owned Slice: 'court'
 * Cross-domain coupling: ZERO (communicates strictly via FactEvents).
 */

const OFFICE_TITLE_MAP = Object.fromEntries(MING_FRAMEWORK.offices.map(o => [o.id, o.title]));

export function computeEdictExecutionRate(
  minister,
  emperorDread,
  { cabinetStance = 'neutral', kaochengUnlocked = false } = {},
  execCfg
) {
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
  const blackmailBonus = minister.blackmailed ? execCfg.hookBlackmailExecBonus || 0 : 0;

  return Number(
    clamp(
      execCfg.baseExecRate * (1 + ministerMod) + cabDelta + kaochengBonus + blackmailBonus,
      execCfg.minExecRate,
      execCfg.maxExecRate
    ).toFixed(4)
  );
}

function findEligibleHookedMinisterId(state) {
  for (const [mId, hk] of Object.entries(state.espionage.hooks || {})) {
    if (hk?.investigated && !hk?.consumed && state.court.ministers[mId]) {
      return mId;
    }
  }
  return null;
}

function evaluateMemorialTrigger(trigger, state) {
  switch (trigger) {
    case 'has_strong_hook':
      return Boolean(findEligibleHookedMinisterId(state));
    case 'winter_canal_freeze':
      return state.calendar.season === '冬' && state.military.canalIntegrity < 0.92;
    case 'sea_open_or_maritime_reform':
      return (
        state.diplomacy.seaBanPolicy === 'licensed_trade' ||
        Boolean(state.fiscal.reforms?.maritime_trade?.unlocked)
      );
    case 'high_corruption_or_clan_burden':
      return state.fiscal.corruptionIndex >= 52 || state.harem.annualClanStipendLoad >= 350000;
    case 'frontier_well_supplied':
      return Object.values(state.military.garrisons || {}).some(
        g => g.supplyDays >= 35 && g.morale >= 55 && g.arrearsMonths <= 2
      );
    case 'high_psi_or_vagrants':
      return state.strata.psi >= 52 || (state.strata.groups.vagrant?.population ?? 0) >= 900;
    case 'always_available':
      return true;
    default:
      return false;
  }
}

function instantiateDynamicMemorial(tpl, state, turn) {
  const holderId = state.court.offices[tpl.authorOffice];
  const author = holderId ? state.court.ministers[holderId] : Object.values(state.court.ministers)[0];
  const officeTitle = OFFICE_TITLE_MAP[tpl.authorOffice] || tpl.fallbackAuthorName;
  const hookedId = findEligibleHookedMinisterId(state);
  const topConsort = Object.values(state.harem.consorts || {})[0];
  const cannonReady =
    Boolean(state.fiscal.reforms?.maritime_trade?.unlocked) &&
    !state.fiscal.reforms?.red_barbarian_cannon?.unlocked &&
    (state.fiscal.reforms?.red_barbarian_cannon?.progress ?? 0) === 0;

  const options = tpl.options.map(opt => {
    let ops = opt.ops ? structuredClone(opt.ops) : [];
    if (opt.opsTemplate === 'CONFISCATE_HOOKED_MINISTER' && hookedId) {
      ops = [
        { type: 'CONFISCATE_ILLICIT_ESTATE', ministerId: hookedId },
        { type: 'CONSUME_MINISTER_HOOK', ministerId: hookedId },
        { type: 'PUNISH_MINISTER', ministerId: hookedId, severity: 'dismissed' },
      ];
    } else if (opt.opsTemplate === 'BLACKMAIL_HOOKED_MINISTER' && hookedId) {
      ops = [
        { type: 'BLACKMAIL_MINISTER', ministerId: hookedId },
        { type: 'CONSUME_MINISTER_HOOK', ministerId: hookedId },
      ];
    } else if (opt.opsTemplate === 'PROMOTE_CANNON_AND_GARRISON') {
      ops = cannonReady
        ? [{ type: 'START_REFORM', reformId: 'red_barbarian_cannon' }, { type: 'BOOST_GARRISON_MORALE', bonus: 6 }]
        : [{ type: 'BOOST_GARRISON_MORALE', bonus: 8 }];
    } else if (opt.opsTemplate === 'CONSOLE_TOP_CONSORT' && topConsort) {
      ops = [{ type: 'BESTOW_HAREM_FAVOR', consortId: topConsort.id }];
    }
    return {
      id: opt.id,
      label: opt.label,
      rescriptText: opt.rescriptText,
      ops,
    };
  });

  const hookedName = hookedId ? state.court.ministers[hookedId]?.name : null;
  const dynamicTitle =
    tpl.id === 'tpl_hook_confiscation' && hookedName
      ? `《北镇抚司密奏查实「${hookedName}」私庄窖银请旨抄没或留中握柄疏》`
      : tpl.title;

  return {
    id: `mem_t${turn}_${tpl.id}`,
    templateId: tpl.id,
    category: tpl.category,
    authorId: author?.id || null,
    authorName: author ? `${officeTitle}·${author.name}` : officeTitle,
    urgency: tpl.urgency,
    title: dynamicTitle,
    excerpt: tpl.excerpt,
    cabinetDraft: tpl.cabinetDraft,
    secretWhisper: tpl.secretWhisper || null,
    options,
  };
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
        const title = OFFICE_TITLE_MAP[op.officeId] || op.officeId;
        return { ok: true, summary: `拟授 ${minister.name} 任 ${title}` };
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
        targetMinister.loyalty = clamp100(targetMinister.loyalty + 5);
        const title = OFFICE_TITLE_MAP[op.officeId] || op.officeId;

        return {
          slicePatches: { court },
          summary: `诏授 ${targetMinister.name} 任 ${title}`,
          events: [
            {
              type: 'MINISTER_APPOINTED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                ministerId: op.ministerId,
                ministerName: targetMinister.name,
                clanId: targetMinister.clanId,
                officeId: op.officeId,
                officeTitle: title,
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
        if (court.factions[minister.factionId]) {
          court.factions[minister.factionId].power = clamp100(
            court.factions[minister.factionId].power - (op.severity === 'imprisoned' ? 6 : 3)
          );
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

    BLACKMAIL_MINISTER: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const minister = state.court.ministers[op.ministerId];
        if (!minister) return { ok: false, code: 'MINISTER_NOT_FOUND', reason: '查无此臣' };
        if (!state.espionage.hooks[op.ministerId]?.investigated) {
          return { ok: false, code: 'HOOK_REQUIRED', reason: '须先由锦衣卫查获该臣阴私把柄方可留中敲打' };
        }
        return { ok: true, summary: `暖阁独召 ${minister.name} 示以黑档留中不发，收其死力` };
      },
      apply(state, op, { balanceConfig }) {
        const court = structuredClone(state.court);
        const minister = court.ministers[op.ministerId];
        minister.loyalty = Math.max(minister.loyalty, balanceConfig.espionage.blackmailLoyaltyFloor);
        minister.blackmailed = true;

        return {
          slicePatches: { court },
          summary: `${minister.name} 汗出如浆叩谢不杀之恩，嗣后奉旨执行率跃升`,
          events: [
            {
              type: 'MINISTER_BLACKMAILED',
              visibility: VISIBILITY_LEVELS.SECRET,
              payload: { ministerId: minister.id, ministerName: minister.name },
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

    events_and_chronicle({ state, turn, rng, turnEvents, balanceConfig }) {
      const court = structuredClone(state.court);
      const maxCap = balanceConfig.court?.maxPendingMemorials ?? 5;
      const spawnTarget = balanceConfig.court?.monthlyMemorialSpawnCount ?? 2;
      const existingTemplates = new Set((court.pendingMemorials || []).map(m => m.templateId));

      const candidates = MEMORIAL_CATALOG.templates.filter(
        tpl => !existingTemplates.has(tpl.id) && evaluateMemorialTrigger(tpl.trigger, state)
      );

      const events = [];
      let spawned = 0;
      const pool = [...candidates];

      // Guarantee newly acquired Jinyiwei hook secret report preempts routine memorials immediately!
      const hookJustAcquired = (turnEvents || []).some(e => e.type === 'HOOK_ACQUIRED');
      const hookIdx = hookJustAcquired ? pool.findIndex(t => t.id === 'tpl_hook_confiscation') : -1;
      if (hookIdx >= 0) {
        const [urgentHookTpl] = pool.splice(hookIdx, 1);
        if (court.pendingMemorials.length >= maxCap) {
          const dropIdx = court.pendingMemorials.findIndex(m => m.urgency !== 'urgent');
          court.pendingMemorials.splice(dropIdx >= 0 ? dropIdx : 0, 1);
        }
        const mem = instantiateDynamicMemorial(urgentHookTpl, state, turn + 1);
        court.pendingMemorials.unshift(mem);
        spawned += 1;
        events.push({
          type: 'DYNAMIC_MEMORIAL_SUBMITTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: { memorialId: mem.id, title: mem.title, category: mem.category },
        });
      }

      while (court.pendingMemorials.length < maxCap && spawned < spawnTarget && pool.length > 0) {
        const totalWeight = pool.reduce((s, c) => s + (c.weight || 50), 0);
        let ticket = rng.nextFloat() * totalWeight;
        let chosenIdx = 0;
        for (let i = 0; i < pool.length; i++) {
          ticket -= pool[i].weight || 50;
          if (ticket <= 0) {
            chosenIdx = i;
            break;
          }
        }
        const [pickedTpl] = pool.splice(chosenIdx, 1);
        const mem = instantiateDynamicMemorial(pickedTpl, state, turn + 1);
        court.pendingMemorials.push(mem);
        spawned += 1;
        events.push({
          type: 'DYNAMIC_MEMORIAL_SUBMITTED',
          visibility: VISIBILITY_LEVELS.COURT,
          payload: { memorialId: mem.id, title: mem.title, category: mem.category },
        });
      }

      return { slicePatches: { court }, events };
    },
  },
});
