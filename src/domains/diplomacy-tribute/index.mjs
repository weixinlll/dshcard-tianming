import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp100 } from '../../kernel/invariants.mjs';
import kunyuWorldMapRaw from '../../data/geography/kunyu-world-map.json' with { type: 'json' };

/**
 * Domain 6: diplomacy-tribute (万国朝贡、海禁开关、边塞议款与坤舆全球外交博弈)
 * Owned Slice: 'diplomacy'
 */

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object' || Object.isFrozen(obj)) return obj;
  Object.freeze(obj);
  for (const val of Object.values(obj)) {
    deepFreeze(val);
  }
  return obj;
}

export const KUNYU_WORLD_MAP = deepFreeze(structuredClone(kunyuWorldMapRaw));

const WORLD_NODE_BY_ID = Object.freeze(
  Object.fromEntries((KUNYU_WORLD_MAP.nodes || []).map(node => [node.id, node]))
);

const VALID_CONTACT_LEVELS = new Set(['unknown', 'heard', 'embassy', 'trade', 'hostile', 'ally']);
const VALID_MISSION_KINDS = new Set(['explore', 'trade', 'ally', 'pressure']);
const MAX_EXPEDITIONS = 8;

const MISSION_META = Object.freeze({
  explore: Object.freeze({ label: '通使探查', defaultAttitude: 4, defaultCost: 30000 }),
  trade: Object.freeze({ label: '开市互市', defaultAttitude: 6, defaultCost: 50000 }),
  ally: Object.freeze({ label: '结好盟约', defaultAttitude: 10, defaultCost: 80000 }),
  pressure: Object.freeze({ label: '耀武施压', defaultAttitude: -8, defaultCost: 60000 }),
});

function clampRange(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function defaultContactForNode(node) {
  if (node.layer === 'china') return 'ally';
  if (node.id === 'joseon') return 'ally';
  if (node.id === 'ryukyu') return 'embassy';
  if (node.id === 'luzon' || node.id === 'malacca' || node.id === 'japan') return 'trade';
  if (node.id === 'americas') return 'unknown';
  return 'heard';
}

function defaultSummaryForNode(node) {
  if (node.layer === 'china') return '大明疆域，驿传通达';
  if (node.id === 'joseon') return '岁奉正朔，礼仪藩属';
  if (node.id === 'ryukyu') return '册封常通，海国津梁';
  if (node.id === 'luzon') return '漳泉商船往来，番银渐至';
  if (node.id === 'japan') return '幕府严关，走私商舶犹存';
  if (node.id === 'americas') return '传闻大洋彼岸有白银之山';
  return '风闻远邦，尚待遣使详勘';
}

function defaultTradeActiveForNode(node, seaBanPolicy) {
  if (node.layer === 'china') return true;
  if (node.id === 'joseon' || node.id === 'ryukyu') return true;
  if (node.id === 'luzon') return seaBanPolicy === 'licensed_trade';
  return false;
}

function buildDefaultWorldNodes(seaBanPolicy) {
  const nodes = {};
  for (const node of KUNYU_WORLD_MAP.nodes || []) {
    nodes[node.id] = {
      attitude: clampRange(Math.round(Number(node.defaultAttitude ?? 0)), -100, 100),
      contactLevel: defaultContactForNode(node),
      tradeActive: defaultTradeActiveForNode(node, seaBanPolicy),
      lastActionSummary: defaultSummaryForNode(node),
    };
  }
  return nodes;
}

function ensureWorldState(diplomacy) {
  if (!diplomacy.worldNodes || typeof diplomacy.worldNodes !== 'object') {
    diplomacy.worldNodes = buildDefaultWorldNodes(diplomacy.seaBanPolicy);
  } else {
    for (const node of KUNYU_WORLD_MAP.nodes || []) {
      const existing = diplomacy.worldNodes[node.id];
      if (!existing || typeof existing !== 'object') {
        diplomacy.worldNodes[node.id] = {
          attitude: clampRange(Math.round(Number(node.defaultAttitude ?? 0)), -100, 100),
          contactLevel: defaultContactForNode(node),
          tradeActive: defaultTradeActiveForNode(node, diplomacy.seaBanPolicy),
          lastActionSummary: defaultSummaryForNode(node),
        };
      } else {
        existing.attitude = clampRange(Math.round(Number(existing.attitude ?? node.defaultAttitude ?? 0)), -100, 100);
        if (!VALID_CONTACT_LEVELS.has(existing.contactLevel)) {
          existing.contactLevel = defaultContactForNode(node);
        }
        existing.tradeActive = Boolean(existing.tradeActive);
        if (typeof existing.lastActionSummary !== 'string') {
          existing.lastActionSummary = defaultSummaryForNode(node);
        }
      }
    }
  }
  if (!Array.isArray(diplomacy.expeditions)) {
    diplomacy.expeditions = [];
  }
  if (!Number.isFinite(diplomacy.nextExpeditionSeq) || diplomacy.nextExpeditionSeq < 1) {
    diplomacy.nextExpeditionSeq = 1;
  }
  return diplomacy;
}

function computeExpeditionProfit(node, missionKind, seaBanPolicy) {
  const basePotential = Math.max(0, Number(node.tradeSilverPotential || 0));
  const seaMult = node.layer === 'china' ? 0.35 : seaBanPolicy === 'licensed_trade' ? 1.0 : 0.45;
  if (missionKind === 'trade') return Math.round(basePotential * 0.42 * seaMult);
  if (missionKind === 'ally') return Math.round(basePotential * 0.25 * seaMult);
  if (missionKind === 'explore') return Math.round(basePotential * 0.14 * seaMult);
  return Math.round(basePotential * 0.18 * seaMult);
}

export const DiplomacyTributeModule = Object.freeze({
  id: 'diplomacy-tribute',
  ownedSlices: ['diplomacy'],

  operations: {
    SET_SEA_BAN_POLICY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(_state, op) {
        if (!['strict', 'licensed_trade'].includes(op.policy)) {
          return { ok: false, code: 'INVALID_SEA_POLICY', reason: '海禁方略仅支持 strict 或 licensed_trade' };
        }
        return {
          ok: true,
          summary: op.policy === 'licensed_trade' ? '准奏月港开海颁引通商' : '重申寸板不许下海禁令',
        };
      },
      apply(state, op) {
        const diplomacy = structuredClone(state.diplomacy);
        const before = diplomacy.seaBanPolicy;
        diplomacy.seaBanPolicy = op.policy;
        return {
          slicePatches: { diplomacy },
          summary: op.policy === 'licensed_trade' ? '市舶司开海纳银，番舶辐辏' : '严行海禁水师巡防',
          events: [
            {
              type: 'SEA_BAN_POLICY_CHANGED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { before, after: op.policy },
            },
          ],
        };
      },
    },

    SIGN_FRONTIER_TRUCE: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state) {
        const polities = Object.values(state.diplomacy.polities || {});
        if (!polities.length) return { ok: false, code: 'NO_POLITY', reason: '周边无外邦政权' };
        return { ok: true, summary: '许塞外开马市羁縻议款，暂息兵戈半年' };
      },
      apply(state, op, { balanceConfig }) {
        const diplomacy = structuredClone(state.diplomacy);
        const polities = Object.values(diplomacy.polities);
        const target =
          (op.polityId && diplomacy.polities[op.polityId]) ||
          polities.sort((a, b) => b.hostility - a.hostility)[0];
        const months = balanceConfig.diplomacy.peaceTalkTruceMonths || 6;

        target.truceMonths = Math.max(target.truceMonths || 0, months);
        target.hostility = clamp100(target.hostility - 8);

        return {
          slicePatches: { diplomacy },
          summary: `与 ${target.name} 定立关市盟约，休兵 ${months} 个月`,
          events: [
            {
              type: 'FRONTIER_TRUCE_SIGNED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: { polityId: target.id, polityName: target.name, truceMonths: months },
            },
          ],
        };
      },
    },

    SEND_WORLD_ENVOY: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op) {
        const node = WORLD_NODE_BY_ID[op.regionId];
        if (!node) {
          return { ok: false, code: 'UNKNOWN_WORLD_REGION', reason: `未载入坤舆节点：${String(op.regionId || '')}` };
        }
        if (!VALID_MISSION_KINDS.has(op.missionKind)) {
          return { ok: false, code: 'INVALID_MISSION_KIND', reason: '使团方略仅支持 explore / trade / ally / pressure' };
        }
        const activeCount = Array.isArray(state.diplomacy?.expeditions) ? state.diplomacy.expeditions.length : 0;
        if (activeCount >= MAX_EXPEDITIONS) {
          return {
            ok: false,
            code: 'EXPEDITION_LIMIT_REACHED',
            reason: `在途使团已满 ${MAX_EXPEDITIONS} 支，须待船队返航后再遣`,
          };
        }
        const meta = MISSION_META[op.missionKind];
        return {
          ok: true,
          summary: `遣使赴「${node.name}」执行${meta.label}（预计航程 ${node.distanceMonths || 1} 月）`,
        };
      },
      apply(state, op) {
        const diplomacy = ensureWorldState(structuredClone(state.diplomacy));
        const node = WORLD_NODE_BY_ID[op.regionId];
        const entry = diplomacy.worldNodes[op.regionId];
        const meta = MISSION_META[op.missionKind];
        const rawDelta = Number.isFinite(op.attitudeDelta) ? op.attitudeDelta : meta.defaultAttitude;
        const attitudeDelta = clampRange(Math.round(rawDelta), -25, 25);
        const immediateNudge = attitudeDelta >= 0 ? Math.ceil(attitudeDelta / 2) : Math.floor(attitudeDelta / 2);
        const rawCost = Number.isFinite(op.silverCost) ? op.silverCost : node.layer === 'china' ? 0 : meta.defaultCost;
        const silverCost = clampRange(Math.round(rawCost), 0, 500000);
        const totalMonths = clampRange(Math.round(Number(node.distanceMonths || 1)), 1, 6);
        const turn = Number(state.meta?.turn || 1);
        const expSeq = diplomacy.nextExpeditionSeq;
        diplomacy.nextExpeditionSeq = expSeq + 1;

        entry.attitude = clampRange(entry.attitude + immediateNudge, -100, 100);
        if (op.missionKind === 'explore' && entry.contactLevel === 'unknown') {
          entry.contactLevel = 'heard';
        } else if (op.missionKind === 'pressure' && entry.attitude <= -30) {
          entry.contactLevel = 'hostile';
        }

        const noteText = typeof op.note === 'string' && op.note.trim() ? op.note.trim().slice(0, 120) : '';
        const summary = noteText
          ? `已遣${meta.label}使团赴${node.name}：${noteText}`
          : `已遣${meta.label}使团赴${node.name}，在途预计 ${totalMonths} 月`;
        entry.lastActionSummary = summary;

        const projectedSilverProfit = computeExpeditionProfit(node, op.missionKind, diplomacy.seaBanPolicy);
        const expedition = {
          id: `exp_${turn}_${expSeq}`,
          regionId: node.id,
          regionName: node.name,
          missionKind: op.missionKind,
          monthsRemaining: totalMonths,
          totalMonths,
          note: noteText,
          attitudeDelta,
          silverCost,
          projectedSilverProfit,
          dispatchedTurn: turn,
        };
        diplomacy.expeditions.push(expedition);

        return {
          slicePatches: { diplomacy },
          summary,
          events: [
            {
              type: 'WORLD_ENVOY_SENT',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                expeditionId: expedition.id,
                regionId: node.id,
                regionName: node.name,
                missionKind: op.missionKind,
                totalMonths,
                silverCost,
                attitudeDelta,
                note: noteText,
              },
            },
          ],
        };
      },
    },

    UPDATE_WORLD_REGION: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(_state, op) {
        const node = WORLD_NODE_BY_ID[op.regionId];
        if (!node) {
          return { ok: false, code: 'UNKNOWN_WORLD_REGION', reason: `未载入坤舆节点：${String(op.regionId || '')}` };
        }
        if (op.contactLevel !== undefined && !VALID_CONTACT_LEVELS.has(op.contactLevel)) {
          return { ok: false, code: 'INVALID_CONTACT_LEVEL', reason: `无效的邦交层级：${String(op.contactLevel)}` };
        }
        if (op.attitudeDelta !== undefined && !Number.isFinite(op.attitudeDelta)) {
          return { ok: false, code: 'INVALID_ATTITUDE_DELTA', reason: '邦交态度变化须为有限数值' };
        }
        return {
          ok: true,
          summary: `更新「${node.name}」坤舆邦交态势`,
        };
      },
      apply(state, op) {
        const diplomacy = ensureWorldState(structuredClone(state.diplomacy));
        const node = WORLD_NODE_BY_ID[op.regionId];
        const entry = diplomacy.worldNodes[op.regionId];
        const before = { ...entry };
        const clampedDelta =
          op.attitudeDelta !== undefined ? clampRange(Math.round(op.attitudeDelta), -25, 25) : 0;

        entry.attitude = clampRange(entry.attitude + clampedDelta, -100, 100);
        if (op.contactLevel !== undefined) {
          entry.contactLevel = op.contactLevel;
        } else if (entry.attitude <= -35 && node.layer === 'world') {
          entry.contactLevel = 'hostile';
        }
        if (typeof op.tradeActive === 'boolean') {
          entry.tradeActive = op.tradeActive;
        }
        const summary =
          typeof op.summary === 'string' && op.summary.trim()
            ? op.summary.trim().slice(0, 160)
            : `${node.name}邦交态势微变（态度 ${entry.attitude}）`;
        entry.lastActionSummary = summary;

        return {
          slicePatches: { diplomacy },
          summary,
          events: [
            {
              type: 'WORLD_REGION_UPDATED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                regionId: node.id,
                regionName: node.name,
                before,
                after: { ...entry },
                attitudeDelta: clampedDelta,
                summary,
              },
            },
          ],
        };
      },
    },

    TOGGLE_MAP_VIEW_HINT: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate() {
        return { ok: true, summary: '切换舆图阅览视角' };
      },
      apply() {
        return {
          slicePatches: {},
          summary: '已切换舆图阅览视角',
          events: [],
        };
      },
    },
  },

  phases: {
    diplomacy_tick({ state, rng, balanceConfig }) {
      const diplomacy = ensureWorldState(structuredClone(state.diplomacy));
      const events = [];
      const dipCfg = balanceConfig.diplomacy;

      for (const p of Object.values(diplomacy.polities)) {
        if (p.truceMonths > 0) {
          p.truceMonths -= 1;
        } else if (p.hostility >= dipCfg.raidHostilityThreshold && rng.chance(dipCfg.monthlyRaidChance)) {
          p.hostility = clamp100(p.hostility + 2);
          events.push({
            type: 'FRONTIER_RAID_SIGNALED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: { polityId: p.id, polityName: p.name },
          });
        } else if (p.tributaryStatus === 'loyal' && state.calendar.month === 3 && rng.chance(0.5)) {
          events.push({
            type: 'TRIBUTE_ENVOY_ARRIVED',
            visibility: VISIBILITY_LEVELS.PUBLIC,
            payload: { polityId: p.id, polityName: p.name },
          });
        }
      }

      if (diplomacy.expeditions.length > 0) {
        const remaining = [];
        for (const exp of diplomacy.expeditions) {
          exp.monthsRemaining -= 1;
          if (exp.monthsRemaining > 0) {
            remaining.push(exp);
            continue;
          }

          const node = WORLD_NODE_BY_ID[exp.regionId];
          const entry = diplomacy.worldNodes[exp.regionId];
          if (!node || !entry) continue;

          const finishDelta = exp.attitudeDelta - (exp.attitudeDelta >= 0 ? Math.ceil(exp.attitudeDelta / 2) : Math.floor(exp.attitudeDelta / 2));
          entry.attitude = clampRange(entry.attitude + finishDelta, -100, 100);

          if (exp.missionKind === 'explore') {
            if (entry.contactLevel === 'unknown' || entry.contactLevel === 'heard') {
              entry.contactLevel = 'embassy';
            }
            entry.attitude = clampRange(entry.attitude + 3, -100, 100);
          } else if (exp.missionKind === 'trade') {
            entry.tradeActive = true;
            if (entry.contactLevel !== 'ally' && entry.contactLevel !== 'hostile') {
              entry.contactLevel = 'trade';
            }
            entry.attitude = clampRange(entry.attitude + 4, -100, 100);
          } else if (exp.missionKind === 'ally') {
            entry.contactLevel = 'ally';
            entry.tradeActive = true;
            entry.attitude = clampRange(entry.attitude + 6, -100, 100);
          } else if (exp.missionKind === 'pressure') {
            entry.attitude = clampRange(entry.attitude - 3, -100, 100);
            if (entry.attitude <= -25) {
              entry.contactLevel = 'hostile';
            }
          }

          const silverProfit = Number.isFinite(exp.projectedSilverProfit)
            ? exp.projectedSilverProfit
            : computeExpeditionProfit(node, exp.missionKind, diplomacy.seaBanPolicy);
          const meta = MISSION_META[exp.missionKind] || MISSION_META.explore;
          const profitWan = (silverProfit / 10000).toFixed(1);
          const arrivalSummary =
            exp.missionKind === 'trade'
              ? `${node.name}市舶开市告捷，商船携番银珍器返港（估算入银 ${profitWan} 万两）`
              : exp.missionKind === 'ally'
                ? `${node.name}遣使同盟定约，通商互保（携贡礼约 ${profitWan} 万两）`
                : exp.missionKind === 'pressure'
                  ? `耀武使团抵${node.name}宣示天威，诸商震慑纳贡（约 ${profitWan} 万两）`
                  : `${node.name}通使勘定返报，图册与风物详载（附携土仪约 ${profitWan} 万两）`;
          entry.lastActionSummary = arrivalSummary;

          events.push({
            type: 'WORLD_TRADE_PROFIT',
            visibility: VISIBILITY_LEVELS.PUBLIC,
            payload: {
              expeditionId: exp.id,
              regionId: node.id,
              regionName: node.name,
              missionKind: exp.missionKind,
              missionLabel: meta.label,
              silverProfit,
              tradeActive: entry.tradeActive,
              contactLevel: entry.contactLevel,
              attitude: entry.attitude,
              summary: arrivalSummary,
            },
          });
        }
        diplomacy.expeditions = remaining;
      }

      return { slicePatches: { diplomacy }, events };
    },
  },
});
