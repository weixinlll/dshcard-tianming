import { reignPort } from '../../data/scenarios/reign-language.mjs';
import { MISSION_META, computeExpeditionProfit } from '../../data/mission-terms.mjs';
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
const VALID_MISSION_KINDS = new Set(Object.keys(MISSION_META));
const VALID_SPHERES = new Set(['ming', 'spain', 'holland', 'ottoman', 'safavid', 'mughal', 'tokugawa', 'europe_north', 'independent']);
const VALID_SOVEREIGNTY = new Set(['ming_core', 'ming_vassal', 'ming_protectorate', 'independent', 'rival_colony']);
const VALID_WAR_STATES = new Set(['peace', 'at_war', 'truce']);
const VALID_FOG_LEVELS = new Set(['fogged', 'rumored', 'known']);
const MAX_EXPEDITIONS = 8;

const INITIAL_KNOWN_NODES = new Set(['joseon', 'ryukyu', 'japan', 'taiwan', 'annam', 'luzon']);
const INITIAL_RUMORED_NODES = new Set(['siam', 'malacca', 'java', 'india', 'samarkand', 'persia']);

function defaultFogLevelForNode(node) {
  if (node.layer === 'china' || INITIAL_KNOWN_NODES.has(node.id)) return 'known';
  if (INITIAL_RUMORED_NODES.has(node.id)) return 'rumored';
  return 'fogged';
}


const DEFAULT_NODE_GEOPOLITICS = Object.freeze({
  joseon: { sphere: 'ming', sovereignty: 'ming_vassal', defense: 48 },
  ryukyu: { sphere: 'ming', sovereignty: 'ming_vassal', defense: 26 },
  annam: { sphere: 'ming', sovereignty: 'ming_vassal', defense: 44 },
  taiwan: { sphere: 'holland', sovereignty: 'rival_colony', defense: 34 },
  siam: { sphere: 'mughal', sovereignty: 'independent', defense: 46 },
  japan: { sphere: 'tokugawa', sovereignty: 'independent', defense: 78 },
  luzon: { sphere: 'spain', sovereignty: 'rival_colony', defense: 52 },
  malacca: { sphere: 'holland', sovereignty: 'rival_colony', defense: 48 },
  java: { sphere: 'holland', sovereignty: 'rival_colony', defense: 62 },
  australia: { sphere: 'holland', sovereignty: 'independent', defense: 24 },
  india: { sphere: 'mughal', sovereignty: 'independent', defense: 74 },
  samarkand: { sphere: 'safavid', sovereignty: 'independent', defense: 50 },
  persia: { sphere: 'safavid', sovereignty: 'independent', defense: 72 },
  mecca: { sphere: 'ottoman', sovereignty: 'independent', defense: 54 },
  cairo: { sphere: 'ottoman', sovereignty: 'independent', defense: 64 },
  malindi: { sphere: 'ottoman', sovereignty: 'independent', defense: 36 },
  cape_good_hope: { sphere: 'holland', sovereignty: 'rival_colony', defense: 42 },
  moscow: { sphere: 'europe_north', sovereignty: 'independent', defense: 70 },
  ottoman: { sphere: 'ottoman', sovereignty: 'independent', defense: 86 },
  holland: { sphere: 'holland', sovereignty: 'independent', defense: 80 },
  england: { sphere: 'europe_north', sovereignty: 'independent', defense: 78 },
  papal_rome: { sphere: 'europe_north', sovereignty: 'independent', defense: 58 },
  europe_west: { sphere: 'spain', sovereignty: 'independent', defense: 88 },
  california: { sphere: 'spain', sovereignty: 'rival_colony', defense: 32 },
  mexico: { sphere: 'spain', sovereignty: 'rival_colony', defense: 58 },
  brazil: { sphere: 'spain', sovereignty: 'rival_colony', defense: 54 },
  americas: { sphere: 'spain', sovereignty: 'rival_colony', defense: 60 },
});

function defaultGeopoliticsForNode(node) {
  if (node.layer === 'china') {
    return { sphere: 'ming', sovereignty: 'ming_core', defense: 70 };
  }
  return DEFAULT_NODE_GEOPOLITICS[node.id] || { sphere: 'independent', sovereignty: 'independent', defense: 45 };
}

function computeAnnualTributeSilver(node, sovereignty) {
  const pot = Math.max(40000, Number(node.tradeSilverPotential || 120000));
  if (sovereignty === 'ming_vassal') return Math.round(pot * 0.28);
  if (sovereignty === 'ming_protectorate') return Math.round(pot * 0.52);
  return 0;
}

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
    const geo = defaultGeopoliticsForNode(node);
    nodes[node.id] = {
      attitude: clampRange(Math.round(Number(node.defaultAttitude ?? 0)), -100, 100),
      contactLevel: defaultContactForNode(node),
      tradeActive: defaultTradeActiveForNode(node, seaBanPolicy),
      sphere: geo.sphere,
      sovereignty: geo.sovereignty,
      defenseStrength: geo.defense,
      warState: 'peace',
      campaignProgress: 0,
      fogLevel: defaultFogLevelForNode(node),
      tributeSilver: computeAnnualTributeSilver(node, geo.sovereignty),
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
      const geo = defaultGeopoliticsForNode(node);
      const existing = diplomacy.worldNodes[node.id];
      if (!existing || typeof existing !== 'object') {
        diplomacy.worldNodes[node.id] = {
          attitude: clampRange(Math.round(Number(node.defaultAttitude ?? 0)), -100, 100),
          contactLevel: defaultContactForNode(node),
          tradeActive: defaultTradeActiveForNode(node, diplomacy.seaBanPolicy),
          sphere: geo.sphere,
          sovereignty: geo.sovereignty,
          defenseStrength: geo.defense,
          warState: 'peace',
          campaignProgress: 0,
          fogLevel: defaultFogLevelForNode(node),
          tributeSilver: computeAnnualTributeSilver(node, geo.sovereignty),
          lastActionSummary: defaultSummaryForNode(node),
        };
      } else {
        existing.attitude = clampRange(Math.round(Number(existing.attitude ?? node.defaultAttitude ?? 0)), -100, 100);
        if (!VALID_CONTACT_LEVELS.has(existing.contactLevel)) {
          existing.contactLevel = defaultContactForNode(node);
        }
        existing.tradeActive = Boolean(existing.tradeActive);
        if (!VALID_SPHERES.has(existing.sphere)) existing.sphere = geo.sphere;
        if (!VALID_SOVEREIGNTY.has(existing.sovereignty)) existing.sovereignty = geo.sovereignty;
        if (!Number.isFinite(existing.defenseStrength)) existing.defenseStrength = geo.defense;
        existing.defenseStrength = clampRange(Math.round(existing.defenseStrength), 5, 100);
        if (!VALID_WAR_STATES.has(existing.warState)) existing.warState = 'peace';
        existing.campaignProgress = clampRange(Math.round(Number(existing.campaignProgress || 0)), 0, 100);
        if (!VALID_FOG_LEVELS.has(existing.fogLevel)) existing.fogLevel = defaultFogLevelForNode(node);
        existing.tributeSilver = computeAnnualTributeSilver(node, existing.sovereignty);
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
      validate(state, op) {
        const polities = Object.values(state.diplomacy.polities || {});
        if (op.polityId && !Object.hasOwn(state.diplomacy.polities, op.polityId)) return { ok: false, reason: '查无议和对象' };
        const target = op.polityId ? state.diplomacy.polities[op.polityId] : polities.sort((a,b) => b.hostility - a.hostility)[0];
        if (target?.truceMonths > 0) return { ok: false, reason: target.name + '尚在休兵期内' };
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
        const node = reignPort(state.meta.scenarioId, WORLD_NODE_BY_ID[op.regionId]);
        if (!node) {
          return { ok: false, code: 'UNKNOWN_WORLD_REGION', reason: `未载入坤舆节点：${String(op.regionId || '')}` };
        }
        if (node.layer !== 'world') return { ok: false, reason: '境内请从九边或省政调度' };
        if (state.diplomacy.expeditions?.some(exp => exp.regionId === node.id)) {
          return { ok: false, reason: node.name + '已有使团在途，待回报再议' };
        }
        const entry = state.diplomacy.worldNodes?.[node.id];
        if (entry?.warState === 'at_war' && op.missionKind === 'trade') {
          return { ok: false, reason: '战时商路已断，请先结盟停战' };
        }
        if (!VALID_MISSION_KINDS.has(op.missionKind)) {
          return { ok: false, code: 'INVALID_MISSION_KIND', reason: '使团方略无效' };
        }
        const requiredRegion = MISSION_META[op.missionKind].regionId;
        if (requiredRegion && requiredRegion !== node.id) return { ok: false, reason: '此约只供东路盟国协防' };
        if (op.missionKind === 'urgent_aid' && entry?.warState === 'at_war') return { ok: false, reason: '交战中须先议和' };
        if (op.missionKind === 'urgent_aid' && entry?.pactMonths > 0) return { ok: false, reason: '已有盟军协防，期满后再议急援' };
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
          summary: `遣使赴「${node.name}」执行${meta.label}（预计航程 ${meta.distanceMonths || node.distanceMonths || 1} 月）`,
        };
      },
      apply(state, op) {
        const diplomacy = ensureWorldState(structuredClone(state.diplomacy));
        const node = reignPort(state.meta.scenarioId, WORLD_NODE_BY_ID[op.regionId]);
        const entry = diplomacy.worldNodes[op.regionId];
        const meta = MISSION_META[op.missionKind];
        const attitudeDelta = meta.defaultAttitude;
        const immediateNudge = Math.sign(attitudeDelta) * Math.ceil(Math.abs(attitudeDelta) / 2);
        const silverCost = meta.defaultCost;
        const totalMonths = clampRange(Math.round(Number(meta.distanceMonths || node.distanceMonths || 1)), 1, 6);
        const turn = Number(state.meta?.turn || 1);
        const expSeq = diplomacy.nextExpeditionSeq;
        diplomacy.nextExpeditionSeq = expSeq + 1;

        entry.attitude = clampRange(entry.attitude + immediateNudge, -100, 100);
        if (op.missionKind === 'explore' && entry.contactLevel === 'unknown') {
          entry.contactLevel = 'heard';
        } else if (op.missionKind === 'pressure' && entry.attitude <= -30) {
          entry.contactLevel = 'hostile';
        }

        const noteText = typeof op.note === 'string' && op.note.trim() ? op.note.trim().slice(0, 220) : '';
        const summary = noteText
          ? `已遣${meta.label}使团赴${node.name}：${noteText}`
          : `已遣${meta.label}使团赴${node.name}，在途预计 ${totalMonths} 月`;
        entry.lastActionSummary = summary;
        entry.lastLetter = noteText;

        const projectedSilverProfit = computeExpeditionProfit(node, op.missionKind, diplomacy.seaBanPolicy);
        const expedition = {
          id: `exp_${turn}_${expSeq}`,
          regionId: node.id,
          regionName: node.name,
          missionKind: op.missionKind,
          monthsRemaining: totalMonths,
          totalMonths,
          note: noteText,
          arrivalOnly: true,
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
      validate(state, op) {
        const node = reignPort(state.meta.scenarioId, WORLD_NODE_BY_ID[op.regionId]);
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
        const node = reignPort(state.meta.scenarioId, WORLD_NODE_BY_ID[op.regionId]);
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
        if (op.sphere !== undefined && VALID_SPHERES.has(op.sphere)) {
          entry.sphere = op.sphere;
        }
        if (op.sovereignty !== undefined && VALID_SOVEREIGNTY.has(op.sovereignty)) {
          entry.sovereignty = op.sovereignty;
          if (op.sovereignty === 'ming_vassal' || op.sovereignty === 'ming_protectorate') {
            entry.sphere = 'ming';
            entry.warState = 'peace';
            entry.tradeActive = true;
            if (op.sovereignty === 'ming_vassal' && entry.contactLevel !== 'ally') {
              entry.contactLevel = 'ally';
            }
          }
        }
        if (op.warState !== undefined && VALID_WAR_STATES.has(op.warState)) {
          entry.warState = op.warState;
        }
        if (Number.isFinite(op.campaignProgress)) {
          entry.campaignProgress = clampRange(Math.round(op.campaignProgress), 0, 100);
        } else if (Number.isFinite(op.campaignProgressDelta)) {
          entry.campaignProgress = clampRange(Math.round((entry.campaignProgress || 0) + op.campaignProgressDelta), 0, 100);
        }
        if (Number.isFinite(op.defenseStrength)) {
          entry.defenseStrength = clampRange(Math.round(op.defenseStrength), 5, 100);
        } else if (Number.isFinite(op.defenseDelta)) {
          entry.defenseStrength = clampRange(Math.round((entry.defenseStrength ?? 45) + op.defenseDelta), 5, 100);
        }
        if (op.fogLevel !== undefined && VALID_FOG_LEVELS.has(op.fogLevel)) {
          entry.fogLevel = op.fogLevel;
          if (op.fogLevel === 'known' && Array.isArray(node.connectedIds)) {
            // Scouting a port naturally unveils rumors of its immediate sea/silk neighbors!
            for (const nbrId of node.connectedIds) {
              const nbr = diplomacy.worldNodes[nbrId];
              if (nbr && nbr.fogLevel === 'fogged') {
                nbr.fogLevel = 'rumored';
              }
            }
          }
        }
        entry.tributeSilver = computeAnnualTributeSilver(node, entry.sovereignty);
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
      // Reset last turn's arrived expedition profit bucket before accumulating this turn's arrivals
      if (diplomacy.pendingExpeditionSilver > 0) {
        for (const entry of Object.values(diplomacy.worldNodes)) {
          const arrival = entry.lastReturn;
          if (!arrival?.summary?.endsWith('下期入账')) continue;
          const settled = arrival.summary.replace(/下期入账$/, '已入账');
          if (entry.lastActionSummary === arrival.summary) entry.lastActionSummary = settled;
          arrival.summary = settled;
        }
      }
      diplomacy.pendingExpeditionSilver = 0;
      const joseon = diplomacy.worldNodes.joseon;
      if (joseon?.pactMonths > 0) joseon.pactMonths -= 1;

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

          const node = reignPort(state.meta.scenarioId, WORLD_NODE_BY_ID[exp.regionId]);
          const entry = diplomacy.worldNodes[exp.regionId];
          if (!node || !entry) continue;

          const finishDelta = exp.attitudeDelta - (exp.attitudeDelta >= 0 ? Math.ceil(exp.attitudeDelta / 2) : Math.floor(exp.attitudeDelta / 2));
          entry.attitude = clampRange(entry.attitude + finishDelta, -100, 100);

          // Older program-card expeditions already applied their campaign effects on dispatch.
          const settledCampaign = !exp.arrivalOnly && exp.silverCost === 0 && exp.attitudeDelta === 0 &&
            ['invade', 'vassalize', 'annex', 'subvert'].includes(exp.missionKind);
          if (settledCampaign) {
            entry.lastActionSummary = node.name + '旧使团归国，沿用启程时的战果。';
            continue;
          }
          if (exp.missionKind === 'explore') {
            entry.fogLevel = 'known';
            if (Array.isArray(node.connectedIds)) {
              for (const nbrId of node.connectedIds) {
                const nbr = diplomacy.worldNodes[nbrId];
                if (nbr && nbr.fogLevel === 'fogged') nbr.fogLevel = 'rumored';
              }
            }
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
          } else if (exp.missionKind === 'urgent_aid') {
            entry.pactMonths = Math.max(entry.pactMonths || 0, MISSION_META.urgent_aid.pactMonths);
          } else if (exp.missionKind === 'ally') {
            if (node.id === 'joseon') entry.pactMonths = 6;
            entry.warState = 'peace';
            entry.contactLevel = 'ally';
            entry.tradeActive = true;
            entry.attitude = clampRange(entry.attitude + 6, -100, 100);
          } else if (exp.missionKind === 'invade') {
            const gain = clampRange(Math.round(48 - (entry.defenseStrength || 45) * 0.25), 18, 45);
            entry.tradeActive = false;
            entry.pactMonths = 0;
            entry.campaignProgress = clampRange((entry.campaignProgress || 0) + gain, 0, 100);
            entry.defenseStrength = clampRange((entry.defenseStrength || 45) - 14, 5, 100);
            if (entry.campaignProgress >= 100) {
              entry.sovereignty = 'ming_vassal';
              entry.sphere = 'ming';
              entry.warState = 'peace';
              entry.contactLevel = 'ally';
              entry.tradeActive = true;
              entry.tributeSilver = computeAnnualTributeSilver(node, entry.sovereignty);
            } else {
              entry.warState = 'at_war';
              entry.contactLevel = 'hostile';
            }
          } else if (exp.missionKind === 'vassalize') {
            if (entry.attitude >= 45 || entry.campaignProgress >= 75 || (entry.defenseStrength || 50) <= 32) {
              entry.sovereignty = 'ming_vassal';
              entry.sphere = 'ming';
              entry.warState = 'peace';
              entry.contactLevel = 'ally';
              entry.tradeActive = true;
              entry.tributeSilver = computeAnnualTributeSilver(node, entry.sovereignty);
            }
          } else if (exp.missionKind === 'annex') {
            if (entry.campaignProgress >= 75 || entry.sovereignty === 'ming_vassal') {
              entry.sovereignty = 'ming_protectorate';
              entry.sphere = 'ming';
              entry.warState = 'peace';
              entry.tradeActive = true;
              entry.tributeSilver = computeAnnualTributeSilver(node, entry.sovereignty);
            }
          } else if (exp.missionKind === 'subvert') {
            entry.defenseStrength = clampRange((entry.defenseStrength || 45) - 16, 5, 100);
            entry.attitude = clampRange(entry.attitude - 6, -100, 100);
          } else if (exp.missionKind === 'pressure') {
            entry.attitude = clampRange(entry.attitude - 3, -100, 100);
            if (entry.attitude <= -25) {
              entry.contactLevel = 'hostile';
            }
          }

          const silverProfit = Number.isFinite(exp.projectedSilverProfit)
            ? exp.projectedSilverProfit
            : computeExpeditionProfit(node, exp.missionKind, diplomacy.seaBanPolicy);
          if (silverProfit > 0) {
            diplomacy.pendingExpeditionSilver =
              (Number(diplomacy.pendingExpeditionSilver) || 0) + Math.round(silverProfit);
          }
          const meta = MISSION_META[exp.missionKind] || MISSION_META.explore;
          const aid = state.meta.scenarioId === 'song_1140' ? '高丽牵制金军，京西' :
            state.meta.scenarioId === 'ming_1582' ? '朝鲜盟援，蓟镇' :
            state.meta.scenarioId === 'ming_1542_jiajing' ? '朝鲜海哨传警，浙江海防' : '朝鲜协防，辽东';
          const outcome = {
            explore: '舆图已补，邻邦传闻可查',
            trade: '商路开通',
            urgent_aid: '急援抵达，协防尚余' + entry.pactMonths + '个月，' + aid + '每月敌压减五',
            ally: node.id === 'joseon' ? aid + '每月敌压减五，为期六个月' : '双方缔约，开市互保',
            pressure: '已递交照会，对方戒备加深',
            subvert: '细作归报，守备降至' + entry.defenseStrength,
            invade: entry.warState === 'peace' ? '攻克，受降纳贡' : '战线推进至' + entry.campaignProgress + '%',
            vassalize: entry.sovereignty === 'ming_vassal' ? '受封称臣' : '拒绝受封',
            annex: entry.sovereignty === 'ming_protectorate' ? '都护府已设' : '未能接管',
          }[exp.missionKind];
          const arrivalSummary = node.name + ' · ' + outcome +
            (silverProfit > 0 ? '，回银' + silverProfit + '两，下期入账' : '');
          entry.lastActionSummary = arrivalSummary;
          entry.lastReturn = { summary: arrivalSummary, turn: state.meta.turn, missionKind: exp.missionKind };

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

      // Monthly Overseas Vassal & Protectorate Tribute Income (scales automatically as Ming expands its global sphere!)
      let totalAnnualTribute = 0;
      let vassalCount = 0;
      let protectorateCount = 0;
      for (const node of KUNYU_WORLD_MAP.nodes || []) {
        if (node.layer !== 'world' || !reignPort(state.meta.scenarioId, node)) continue;
        const entry = diplomacy.worldNodes[node.id];
        if (!entry) continue;
        if (entry.sovereignty === 'ming_vassal') {
          vassalCount += 1;
          totalAnnualTribute += computeAnnualTributeSilver(node, 'ming_vassal');
        } else if (entry.sovereignty === 'ming_protectorate') {
          protectorateCount += 1;
          totalAnnualTribute += computeAnnualTributeSilver(node, 'ming_protectorate');
        }
      }
      const monthlyTribute = Math.round(totalAnnualTribute / 12);
      diplomacy.overseasTributeMonthly = monthlyTribute;
      diplomacy.vassalCount = vassalCount;
      diplomacy.protectorateCount = protectorateCount;
      if (monthlyTribute > 0 && state.calendar.month % 3 === 0) {
        const seasonalTribute = monthlyTribute * 3;
        events.push({
          type: 'WORLD_TRADE_PROFIT',
          visibility: VISIBILITY_LEVELS.PUBLIC,
          payload: {
            regionId: 'ming_empire',
            regionName: '四海藩属岁贡',
            missionKind: 'vassalize',
            missionLabel: '藩属岁贡',
            silverProfit: seasonalTribute,
            summary: `${state.calendar.dynastyName}海外 ${vassalCount} 藩属、${protectorateCount} 都护府纳季贡番银 ${(seasonalTribute / 10000).toFixed(1)} 万两`,
          },
        });
      }

      return { slicePatches: { diplomacy }, events };
    },
  },
});
