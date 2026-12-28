import { MING_FRAMEWORK } from '../data/index.mjs';
import { reignReform } from '../data/scenarios/reign-reforms.mjs';
import POLICY_TECH_TREE from '../data/institutions/policy-tech-tree.json' with { type: 'json' };
import { clamp } from './invariants.mjs';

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

export function getReformStatus(reforms, rawId) {
  const canonicalId = normalizeCanonicalId(rawId);
  const direct = reforms?.[canonicalId];
  const alias = reforms?.[TREE_TO_LEGACY[canonicalId]];
  return {
    unlocked: Boolean(direct?.unlocked || alias?.unlocked),
    progress: Math.max(Number(direct?.progress) || 0, Number(alias?.progress) || 0),
  };
}

function resolveReformNode(state, rawId) {
  const id = String(rawId || '').trim();
  if (!id) return null;
  const canonicalId = normalizeCanonicalId(id);
  if (POLICY_NODE_MAP[canonicalId]) {
    return reignReform(state?.meta?.scenarioId, POLICY_NODE_MAP[canonicalId]);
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

function computeLaunchCost(node, balanceConfig) {
  if (node?.isCustom) {
    return clamp(Math.round(Number(node.costSilver) || 160000), 60000, 320000);
  }
  if (typeof node?.costSilver === 'number' && node.costSilver > 0) {
    return node.costSilver;
  }
  return balanceConfig.fiscal.reformLaunchSilverCost;
}

export function reformPrices(state, balanceConfig) {
  const prices = {};
  for (const node of [...POLICY_TECH_TREE.nodes, ...getCustomNodesArray(state.fiscal)]) {
    prices[node.id] = computeLaunchCost(node, balanceConfig);
    if (TREE_TO_LEGACY[node.id]) prices[TREE_TO_LEGACY[node.id]] = prices[node.id];
  }
  return prices;
}

export { POLICY_TECH_TREE, TREE_TO_LEGACY, LEGACY_CORE_IDS, POLICY_NODE_MAP, normalizeCanonicalId, getCustomNodesArray, resolveReformNode, computeLaunchCost };
