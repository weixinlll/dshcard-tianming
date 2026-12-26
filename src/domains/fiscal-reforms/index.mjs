import { MISSION_META } from '../../data/mission-terms.mjs';
import { MING_FRAMEWORK } from '../../data/index.mjs';
import POLICY_TECH_TREE from '../../data/institutions/policy-tech-tree.json' with { type: 'json' };
import { ACTOR_ROLES, VISIBILITY_LEVELS } from '../../kernel/contracts.mjs';
import { clamp, clamp100 } from '../../kernel/invariants.mjs';

/**
 * Domain 2: fiscal-reforms (户部度支、明暗双账、内帑拨付、抄家充饷与 29+ 节点水墨梅树国策科技树)
 * Owned Slice: 'fiscal'
 *
 * Fully backward-compatible with legacy 5 reform IDs (single_whip, kaocheng, land_survey,
 * maritime_trade, red_barbarian_cannon) while powering the full 29-node branching policy tech tree
 * with mutual-exclusion forks and bounded AI-authored SPROUT_CUSTOM_REFORM child branches.
 */

const CUSTOM_REFORM_LIMIT = 12;
const ALLOWED_BRANCH_IDS = new Set(['fiscal', 'bureaucracy', 'commerce', 'military_tech']);

const LEGACY_TO_TREE = Object.freeze({
  kaocheng: 'kaocheng_law',
  maritime_trade: 'maritime_opening',
  red_barbarian_cannon: 'hongyi_cannon',
});

const TREE_TO_LEGACY = Object.freeze({
  kaocheng_law: 'kaocheng',
  maritime_opening: 'maritime_trade',
  hongyi_cannon: 'red_barbarian_cannon',
});

const LEGACY_CORE_IDS = new Set([
  'single_whip',
  'kaocheng',
  'kaocheng_law',
  'land_survey',
  'maritime_trade',
  'maritime_opening',
  'red_barbarian_cannon',
  'hongyi_cannon',
]);

const LEGACY_META_MAP = Object.fromEntries(MING_FRAMEWORK.reforms.map(r => [r.id, r]));
const POLICY_NODE_MAP = Object.fromEntries((POLICY_TECH_TREE.nodes || []).map(n => [n.id, n]));

function normalizeCanonicalId(rawId) {
  const id = String(rawId || '').trim();
  return LEGACY_TO_TREE[id] || id;
}

function getCustomNodesArray(fiscal) {
  const raw = fiscal?.customReformNodes;
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === 'object') return Object.values(raw);
  return [];
}

function resolveReformNode(state, rawId) {
  const id = String(rawId || '').trim();
  if (!id) return null;
  const canonicalId = normalizeCanonicalId(id);
  if (POLICY_NODE_MAP[canonicalId]) {
    return POLICY_NODE_MAP[canonicalId];
  }
  const customNode = getCustomNodesArray(state?.fiscal).find(n => n && n.id === id);
  if (customNode) return customNode;
  const legacyMeta = LEGACY_META_MAP[id];
  if (legacyMeta) {
    return {
      id: legacyMeta.id,
      name: legacyMeta.name,
      shortName: legacyMeta.name,
      branch: 'fiscal',
      tier: 1,
      parentIds: [...(legacyMeta.prereqs || [])].map(normalizeCanonicalId),
      exclusiveWith: [],
      costSilver: null,
      durationMonths: 2,
      effectSummary: '',
      poeticLine: '',
      monthlySilverDelta: 0,
      taxEfficiencyDelta: 0,
      corruptionDelta: 0,
      execRateDelta: 0,
      militaryBoost: 0,
      treeX: 500,
      treeY: 310,
      isCustom: false,
    };
  }
  return null;
}

function getReformStatus(reforms, rawId) {
  const canonicalId = normalizeCanonicalId(rawId);
  const legacyId = TREE_TO_LEGACY[canonicalId];
  const direct = reforms?.[canonicalId];
  const alias = legacyId ? reforms?.[legacyId] : undefined;
  const rawAlias = reforms?.[rawId];
  const candidate = direct || alias || rawAlias;
  if (!candidate) return { unlocked: false, progress: 0 };
  return {
    unlocked: Boolean(candidate.unlocked || direct?.unlocked || alias?.unlocked),
    progress: Math.max(
      Number(direct?.progress) || 0,
      Number(alias?.progress) || 0,
      Number(candidate.progress) || 0
    ),
  };
}

function setReformStatus(reforms, canonicalId, status) {
  const normalized = { unlocked: Boolean(status.unlocked), progress: clamp100(Math.round(status.progress || 0)) };
  reforms[canonicalId] = normalized;
  const legacyId = TREE_TO_LEGACY[canonicalId];
  if (legacyId) {
    reforms[legacyId] = { ...normalized };
  }
}

function findMutualExclusionConflict(state, node) {
  const list = Array.isArray(node?.exclusiveWith) ? node.exclusiveWith : [];
  for (const exclId of list) {
    const st = getReformStatus(state.fiscal?.reforms || {}, exclId);
    if (st.unlocked || st.progress > 0) {
      const other = resolveReformNode(state, exclId);
      return { conflicted: true, withId: exclId, withName: other?.name || exclId };
    }
  }
  return { conflicted: false };
}

function computeLaunchCost(node, balanceConfig) {
  if (node?.isCustom) {
    return clamp(Math.round(Number(node.costSilver) || 160000), 60000, 320000);
  }
  if (typeof node?.costSilver === 'number' && node.costSilver > 0) {
    return node.costSilver;
  }
  return balanceConfig.fiscal.reformLaunchSilverCost;
}

function computeInitialProgress(node, balanceConfig) {
  if (LEGACY_CORE_IDS.has(node.id) || LEGACY_CORE_IDS.has(node.legacyAlias)) {
    return balanceConfig.fiscal.reformInitialProgress;
  }
  const dur = clamp(Math.round(Number(node.durationMonths) || 2), 1, 4);
  return clamp(Math.round(100 / (dur + 1)), 20, 50);
}

function computeMonthlyStep(node, balanceConfig) {
  if (!node || LEGACY_CORE_IDS.has(node.id) || LEGACY_CORE_IDS.has(node.legacyAlias)) {
    return balanceConfig.fiscal.reformMonthlyProgressStep;
  }
  const dur = clamp(Math.round(Number(node.durationMonths) || 2), 1, 4);
  const initial = clamp(Math.round(100 / (dur + 1)), 20, 50);
  return clamp(Math.ceil((100 - initial) / dur), 20, 55);
}

/** Deterministic string hash (FNV-1a 32-bit) for stable custom reform IDs. */
function deterministicHash(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).slice(0, 6);
}

function sanitizeShortText(value, maxLen, fallback = '') {
  const cleaned = String(value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function computeChildCoords(parentNode, siblingCount) {
  const baseX = Number(parentNode?.treeX) || 300;
  const baseY = Number(parentNode?.treeY) || 310;
  const offsets = [0, -56, 56, -108, 108, -28, 28];
  const dy = offsets[siblingCount % offsets.length] + Math.floor(siblingCount / offsets.length) * 18;
  const dx = 112 + (siblingCount % 2) * 26;
  return {
    treeX: clamp(Math.round(baseX + dx), 78, 956),
    treeY: clamp(Math.round(baseY + dy), 52, 586),
  };
}

function isCustomUnlocked(fiscal, id) {
  return Boolean(fiscal.reforms?.[id]?.unlocked);
}

function orderCharge(reason, cost, grainCost = () => 0) {
  const silverCost = op => typeof cost === 'function' ? cost(op) : cost;
  return {
    validate(state, op, { balanceConfig }) {
      const silver = silverCost(op);
      const grain = grainCost(balanceConfig);
      if (state.fiscal.treasuryTrue < silver) {
        return { ok: false, code: 'INSUFFICIENT_TREASURY', reason: `${reason}需太仓银 ${silver / 10000} 万两，现银不足` };
      }
      if (state.fiscal.granaryTrue < grain) {
        return { ok: false, code: 'INSUFFICIENT_GRANARY', reason: `${reason}需京仓粮 ${grain / 10000} 万石，存粮不足` };
      }
      return { ok: true };
    },
    apply(state, op, { balanceConfig }) {
      return FiscalReformsModule.operations.APPLY_FISCAL_OUTCOME.apply(state, {
        reason,
        treasuryDelta: -silverCost(op),
        granaryDelta: -grainCost(balanceConfig),
      });
    },
  };
}

export const FiscalReformsModule = Object.freeze({
  id: 'fiscal-reforms',
  ownedSlices: ['fiscal'],

  // The command bus validates the military order and its payment against the same draft.
  charges: {
    SEND_WORLD_ENVOY: orderCharge('使团盘缠', op => MISSION_META[op.missionKind]?.defaultCost ?? 0),
    ALLOCATE_EMERGENCY_SUPPLY: orderCharge('紧急运粮', 0, cfg => cfg.military.emergencySupplyGrainBatch),
    RECRUIT_GARRISON_TROOPS: orderCharge('招兵扩军', 60000, () => 50000),
    TRAIN_EQUIP_GARRISON: orderCharge('练兵列装', 80000, () => 0),
  },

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
        fiscal.lastRelief = { turn: state.meta.turn, amount, debtPaid, remaining: fiscal.arrearsSilver };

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

    APPLY_FISCAL_OUTCOME: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        if (op.requireFunds && (state.fiscal.innerTreasury < -Number(op.innerTreasuryDelta || 0) ||
            state.fiscal.treasuryTrue < -Number(op.treasuryDelta || 0))) {
          return { ok: false, code: 'INSUFFICIENT_FUNDS', reason: '库银不足，请暂缓或补足经费' };
        }
        const keys = ['treasuryDelta', 'innerTreasuryDelta', 'granaryDelta', 'arrearsDelta', 'corruptionDelta'];
        const hasAny = keys.some(k => typeof op[k] === 'number' && Number.isFinite(op[k]));
        if (!hasAny) {
          return { ok: false, code: 'EMPTY_FISCAL_OUTCOME', reason: '度支变局未包含有效数值变动' };
        }
        return { ok: true, summary: op.reason ? String(op.reason).slice(0, 80) : '户部度支应急核算' };
      },
      apply(state, op) {
        const fiscal = structuredClone(state.fiscal);
        const treasuryDelta = clamp(Math.round(Number(op.treasuryDelta) || 0), -250000, 250000);
        const innerDelta = clamp(Math.round(Number(op.innerTreasuryDelta) || 0), -180000, 180000);
        const granaryDelta = clamp(Math.round(Number(op.granaryDelta) || 0), -400000, 400000);
        const arrearsDelta = clamp(Math.round(Number(op.arrearsDelta) || 0), -200000, 200000);
        const corrDelta = clamp(Math.round(Number(op.corruptionDelta) || 0), -12, 12);

        if (treasuryDelta > 0) {
          if (op.payArrearsFirst && fiscal.arrearsSilver > 0) {
            const paid = Math.min(fiscal.arrearsSilver, treasuryDelta);
            fiscal.arrearsSilver -= paid;
            fiscal.treasuryTrue += treasuryDelta - paid;
          } else {
            fiscal.treasuryTrue += treasuryDelta;
          }
        } else if (treasuryDelta < 0) {
          const spend = -treasuryDelta;
          if (fiscal.treasuryTrue >= spend) {
            fiscal.treasuryTrue -= spend;
          } else {
            const shortfall = spend - fiscal.treasuryTrue;
            fiscal.treasuryTrue = 0;
            fiscal.arrearsSilver += shortfall;
          }
        }

        fiscal.innerTreasury = Math.max(0, fiscal.innerTreasury + innerDelta);
        fiscal.granaryTrue = Math.max(0, fiscal.granaryTrue + granaryDelta);
        fiscal.arrearsSilver = Math.max(0, fiscal.arrearsSilver + arrearsDelta);
        fiscal.corruptionIndex = clamp100(fiscal.corruptionIndex + corrDelta);

        const parts = [];
        if (treasuryDelta) parts.push(`太仓银 ${treasuryDelta > 0 ? '+' : ''}${(treasuryDelta / 10000).toFixed(1)}万两`);
        if (innerDelta) parts.push(`内帑 ${innerDelta > 0 ? '+' : ''}${(innerDelta / 10000).toFixed(1)}万两`);
        if (granaryDelta) parts.push(`仓粮 ${granaryDelta > 0 ? '+' : ''}${(granaryDelta / 10000).toFixed(1)}万石`);
        if (arrearsDelta) parts.push(`积欠 ${arrearsDelta > 0 ? '+' : ''}${(arrearsDelta / 10000).toFixed(1)}万两`);
        if (corrDelta) parts.push(`贪腐 ${corrDelta > 0 ? '+' : ''}${corrDelta}`);
        const reason = op.reason ? String(op.reason).trim().slice(0, 80) : '突发度支结转';
        const summary = `${reason}（${parts.join('，') || '账目微调'}）`;

        return {
          slicePatches: { fiscal },
          summary,
          previewImpact: { treasuryDelta, innerDelta, granaryDelta, arrearsDelta, corrDelta },
          events: [
            {
              type: 'FISCAL_OUTCOME_APPLIED',
              visibility: VISIBILITY_LEVELS.COURT,
              payload: { reason, treasuryDelta, innerDelta, granaryDelta, arrearsDelta, corrDelta, summary },
            },
          ],
        };
      },
    },

    START_REFORM: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO],
      validate(state, op, { balanceConfig }) {
        const meta = resolveReformNode(state, op.reformId);
        if (!meta) return { ok: false, code: 'UNKNOWN_REFORM', reason: '未知变法国策节点' };

        const current = getReformStatus(state.fiscal.reforms, meta.id);
        if (current.unlocked) {
          return { ok: false, code: 'ALREADY_UNLOCKED', reason: `《${meta.name}》已施行完成` };
        }
        if (current.progress > 0) {
          return { ok: false, code: 'ALREADY_IN_PROGRESS', reason: `《${meta.name}》已在推行中` };
        }

        const conflict = findMutualExclusionConflict(state, meta);
        if (conflict.conflicted) {
          return {
            ok: false,
            code: 'MUTUALLY_EXCLUSIVE_REFORM',
            reason: `已择互斥国策《${conflict.withName}》，此枝已舍弃`,
          };
        }

        const parentList = Array.isArray(meta.parentIds) ? meta.parentIds : [];
        for (const reqId of parentList) {
          const reqStatus = getReformStatus(state.fiscal.reforms, reqId);
          if (!reqStatus.unlocked) {
            const reqNode = resolveReformNode(state, reqId);
            return { ok: false, code: 'MISSING_PREREQ', reason: `需先完成前置国策《${reqNode?.name || reqId}》` };
          }
        }

        const cost = computeLaunchCost(meta, balanceConfig);
        if (state.fiscal.treasuryTrue < cost) {
          return { ok: false, code: 'INSUFFICIENT_TREASURY', reason: `太仓实银不足以开局变法（需 ${cost} 两）` };
        }
        return { ok: true, summary: `耗太仓银 ${cost} 两开启《${meta.name}》变法` };
      },
      apply(state, op, { balanceConfig }) {
        const fiscal = structuredClone(state.fiscal);
        const meta = resolveReformNode(state, op.reformId);
        const cost = computeLaunchCost(meta, balanceConfig);
        const initialProgress = computeInitialProgress(meta, balanceConfig);

        fiscal.treasuryTrue -= cost;
        setReformStatus(fiscal.reforms, meta.id, {
          unlocked: false,
          progress: initialProgress,
        });

        return {
          slicePatches: { fiscal },
          summary: `红梅生蕊：颁诏开启《${meta.name}》新政`,
          previewImpact: { treasuryCost: cost, reformId: meta.id, branch: meta.branch, progress: initialProgress },
          events: [
            {
              type: 'REFORM_STARTED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                reformId: op.reformId,
                canonicalId: meta.id,
                reformName: meta.name,
                branch: meta.branch,
                cost,
                isCustom: Boolean(meta.isCustom),
              },
            },
          ],
        };
      },
    },

    SPROUT_CUSTOM_REFORM: {
      allowedRoles: [ACTOR_ROLES.PLAYER, ACTOR_ROLES.SCENARIO, ACTOR_ROLES.SYSTEM],
      validate(state, op) {
        const existing = getCustomNodesArray(state.fiscal);
        if (existing.length >= CUSTOM_REFORM_LIMIT) {
          return {
            ok: false,
            code: 'CUSTOM_REFORM_LIMIT_REACHED',
            reason: `御笔续枝已达上限（至多 ${CUSTOM_REFORM_LIMIT} 枚新策）`,
          };
        }
        const parent = resolveReformNode(state, op.parentId);
        if (!parent) {
          return { ok: false, code: 'INVALID_PARENT_REFORM', reason: '未寻得欲续枝之母国策' };
        }
        const name = sanitizeShortText(op.name, 14, '');
        if (!name) {
          return { ok: false, code: 'INVALID_REFORM_NAME', reason: '御笔新策名称不可为空' };
        }
        if (existing.some(n => n && n.name === name)) {
          return { ok: false, code: 'DUPLICATE_REFORM_NAME', reason: `梅谱中已有一枝《${name}》` };
        }
        return { ok: true, summary: `御笔续枝：于《${parent.name}》下衍生《${name}》` };
      },
      apply(state, op, { balanceConfig }) {
        const fiscal = structuredClone(state.fiscal);
        const existing = getCustomNodesArray(fiscal).slice();
        const parent = resolveReformNode(state, op.parentId);
        const name = sanitizeShortText(op.name, 14, '钦定新策');
        const shortName = sanitizeShortText(op.shortName || name, 6, name.slice(0, 6));
        const branch = ALLOWED_BRANCH_IDS.has(op.branch) ? op.branch : parent.branch || 'fiscal';

        const safeIdBase = String(op.id || '')
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, '')
          .slice(0, 28);
        const generatedId =
          safeIdBase && !POLICY_NODE_MAP[safeIdBase] && !existing.some(n => n?.id === safeIdBase)
            ? safeIdBase
            : `custom_${state.calendar.year}_${state.calendar.month}_${existing.length + 1}_${deterministicHash(
                `${parent.id}:${name}:${existing.length}`
              )}`;

        const siblingCount = existing.filter(n => n?.parentIds?.includes(parent.id)).length;
        const autoCoords = computeChildCoords(parent, siblingCount);

        const costSilver = clamp(Math.round(Number(op.costSilver) || 160000), 60000, 320000);
        const durationMonths = clamp(Math.round(Number(op.durationMonths) || 2), 1, 4);
        const monthlySilverDelta = clamp(Math.round(Number(op.monthlySilverDelta) || 16000), -30000, 60000);
        const taxEfficiencyDelta = Number(
          clamp(Number.isFinite(Number(op.taxEfficiencyDelta)) ? Number(op.taxEfficiencyDelta) : 0.02, -0.04, 0.08).toFixed(3)
        );
        const corruptionDelta = clamp(Math.round(Number(op.corruptionDelta) || -1), -4, 3);
        const execRateDelta = Number(
          clamp(Number.isFinite(Number(op.execRateDelta)) ? Number(op.execRateDelta) : 0.01, -0.03, 0.06).toFixed(3)
        );
        const militaryBoost = clamp(Math.round(Number(op.militaryBoost) || 0), 0, 8);

        const newNode = {
          id: generatedId,
          name,
          shortName,
          branch,
          tier: Math.min(5, (parent.tier ?? 1) + 1),
          parentIds: [parent.id],
          exclusiveWith: [],
          costSilver,
          durationMonths,
          effectSummary: sanitizeShortText(
            op.effectSummary,
            80,
            `钦定续枝新策：自《${parent.name}》抽芽而生，逐月施行以收奇效`
          ),
          poeticLine: sanitizeShortText(op.poeticLine, 36, '御笔生春添新枝，孤梅万里吐芳华。'),
          factionSupport: Array.isArray(op.factionSupport) ? op.factionSupport.slice(0, 3) : ['imperial_loyalist'],
          factionOppose: Array.isArray(op.factionOppose) ? op.factionOppose.slice(0, 3) : [],
          monthlySilverDelta,
          taxEfficiencyDelta,
          corruptionDelta,
          execRateDelta,
          militaryBoost,
          strataEffects: op.strataEffects && typeof op.strataEffects === 'object' ? { ...op.strataEffects } : {},
          treeX: Number.isFinite(Number(op.treeX)) ? clamp(Math.round(Number(op.treeX)), 78, 956) : autoCoords.treeX,
          treeY: Number.isFinite(Number(op.treeY)) ? clamp(Math.round(Number(op.treeY)), 52, 586) : autoCoords.treeY,
          isCustom: true,
          createdEra: `${state.calendar.eraName}${state.calendar.eraYear}年${state.calendar.month}月`,
        };

        existing.push(newNode);
        fiscal.customReformNodes = existing;

        let launched = false;
        const canAutoStart =
          Boolean(op.autoStart) &&
          getReformStatus(fiscal.reforms, parent.id).unlocked &&
          fiscal.treasuryTrue >= costSilver;

        if (canAutoStart) {
          fiscal.treasuryTrue -= costSilver;
          fiscal.reforms[generatedId] = {
            unlocked: false,
            progress: computeInitialProgress(newNode, balanceConfig),
          };
          launched = true;
        } else {
          fiscal.reforms[generatedId] = { unlocked: false, progress: 0 };
        }

        return {
          slicePatches: { fiscal },
          summary: launched
            ? `御笔续枝：《${newNode.name}》挂于《${parent.name}》并已开局推行！`
            : `御笔续枝：《${newNode.name}》已生于《${parent.name}》枝头，静待颁行`,
          previewImpact: { reformId: generatedId, parentId: parent.id, branch, launched, costSilver },
          events: [
            {
              type: 'CUSTOM_REFORM_SPROUTED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                reformId: generatedId,
                reformName: newNode.name,
                parentId: parent.id,
                parentName: parent.name,
                branch,
                launched,
                poeticLine: newNode.poeticLine,
              },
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
      const surveyBonus = getReformStatus(fiscal.reforms, 'land_survey').unlocked
        ? cfg.landSurveyLeakageReduction || 0
        : 0;

      // Accumulate bounded sustained bonuses from unlocked non-legacy tree nodes & custom nodes
      let extraMonthlySilver = 0;
      let extraTaxEfficiency = 0;
      const customNodes = getCustomNodesArray(fiscal);
      const allNonLegacy = [
        ...(POLICY_TECH_TREE.nodes || []).filter(n => !LEGACY_CORE_IDS.has(n.id)),
        ...customNodes,
      ];
      for (const node of allNonLegacy) {
        if (!node) continue;
        const st = node.isCustom ? isCustomUnlocked(fiscal, node.id) : getReformStatus(fiscal.reforms, node.id).unlocked;
        if (st) {
          extraMonthlySilver += Number(node.monthlySilverDelta) || 0;
          extraTaxEfficiency += Number(node.taxEfficiencyDelta) || 0;
        }
      }
      extraMonthlySilver = clamp(extraMonthlySilver, -60000, 240000);
      extraTaxEfficiency = clamp(extraTaxEfficiency, -0.05, 0.22);

      const corruptionLeak = Math.max(
        0.02,
        (fiscal.corruptionIndex / 100) * cfg.gentryExemptionLeakageFactor - surveyBonus - extraTaxEfficiency
      );

      const grossSilver = yeomanPop * cfg.baseSilverPerPeasantUnit * 20 * taxFactor;
      const maritimeUnlocked = getReformStatus(fiscal.reforms, 'maritime_opening').unlocked;
      const maritimeBonus =
        (state.diplomacy.seaBanPolicy === 'licensed_trade'
          ? balanceConfig.diplomacy.licensedTradeMonthlySilver
          : 0) +
        (maritimeUnlocked ? balanceConfig.diplomacy.maritimeReformExtraSilver || 0 : 0);
      const overseasTributeBonus = Math.max(0, Math.round(Number(state.diplomacy?.overseasTributeMonthly) || 0));
      const expeditionProfitBonus = Math.max(0, Math.round(Number(state.diplomacy?.pendingExpeditionSilver) || 0));

      const netSilver = Math.max(
        0,
        Math.round(
          grossSilver * (1 - corruptionLeak) +
            maritimeBonus +
            overseasTributeBonus +
            expeditionProfitBonus +
            extraMonthlySilver
        )
      );
      fiscal.treasuryTrue += netSilver;

      return {
        slicePatches: { fiscal },
        events: [
          {
            type: 'MONTHLY_REVENUE_COLLECTED',
            visibility: VISIBILITY_LEVELS.COURT,
            payload: {
              netSilver,
              maritimeBonus,
              overseasTributeBonus,
              expeditionProfitBonus,
              extraMonthlySilver,
              corruptionLeak: Number(corruptionLeak.toFixed(3)),
            },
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
      const events = [];
      const visitedCanonical = new Set();

      for (const rawId of Object.keys(fiscal.reforms || {})) {
        const canonicalId = normalizeCanonicalId(rawId);
        if (visitedCanonical.has(canonicalId)) continue;
        visitedCanonical.add(canonicalId);

        const node = resolveReformNode({ fiscal }, canonicalId);
        const st = getReformStatus(fiscal.reforms, canonicalId);
        if (!st.unlocked && st.progress > 0) {
          const step = computeMonthlyStep(node, balanceConfig);
          const nextProgress = clamp(st.progress + step, 0, 100);
          const nowUnlocked = nextProgress >= 100;
          setReformStatus(fiscal.reforms, canonicalId, {
            unlocked: nowUnlocked,
            progress: nextProgress,
          });

          if (nowUnlocked) {
            events.push({
              type: 'REFORM_COMPLETED',
              visibility: VISIBILITY_LEVELS.PUBLIC,
              payload: {
                reformId: TREE_TO_LEGACY[canonicalId] || canonicalId,
                canonicalId,
                reformName: node?.name || canonicalId,
                branch: node?.branch || 'fiscal',
                poeticLine: node?.poeticLine || '孤梅破雪开满树，江山自此焕新颜。',
                militaryBoost: Number(node?.militaryBoost) || 0,
                execRateDelta: Number(node?.execRateDelta) || 0,
                isCustom: Boolean(node?.isCustom),
              },
            });
          }
        }
      }

      const kaochengUnlocked = getReformStatus(fiscal.reforms, 'kaocheng_law').unlocked;
      const floor = balanceConfig.fiscal.minStructuralCorruption ?? 10;
      if (kaochengUnlocked) {
        fiscal.corruptionIndex = Math.max(
          floor,
          clamp100(fiscal.corruptionIndex - balanceConfig.fiscal.kaochengCorruptionDrop)
        );
      } else if (state.calendar.month % 3 === 0) {
        fiscal.corruptionIndex = clamp100(
          fiscal.corruptionIndex + (balanceConfig.fiscal.naturalCorruptionCreep ?? 1)
        );
      }

      // Quarterly gentle corruption shift from extra unlocked deep tree / custom nodes
      if (state.calendar.month % 3 === 0) {
        let extraCorr = 0;
        const customNodes = getCustomNodesArray(fiscal);
        const nonLegacy = [
          ...(POLICY_TECH_TREE.nodes || []).filter(n => !LEGACY_CORE_IDS.has(n.id)),
          ...customNodes,
        ];
        for (const node of nonLegacy) {
          if (!node) continue;
          if (getReformStatus(fiscal.reforms, node.id).unlocked && node.corruptionDelta) {
            extraCorr += Number(node.corruptionDelta) || 0;
          }
        }
        const boundedShift = clamp(Math.round(extraCorr * 0.35), -3, 2);
        if (boundedShift !== 0) {
          fiscal.corruptionIndex = Math.max(floor, clamp100(fiscal.corruptionIndex + boundedShift));
        }
      }

      return { slicePatches: { fiscal }, events };
    },
  },
});

export { POLICY_TECH_TREE };
